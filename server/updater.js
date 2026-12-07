// Self-update for NEXUS//WORKS.
//
// A copy installed from a zip has no .git and no remote, so it cannot `git pull`.
// Instead this module asks GitHub for the head commit, downloads the repo tarball,
// unpacks it in memory and copies only the application files over the install.
// Generated projects in missions/ are never read, written or deleted.
//
// Zero dependencies: node:zlib does the gunzip, the tar reader below is ours.

import { chmod, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const TOKEN_FILE = path.join(ROOT, '.update-token');
const VERSION_FILE = path.join(ROOT, '.version');

const OWNER = 'tomtics';
const REPO = 'nexus-works';
const BRANCH = 'main';
const COMMITS_URL = `https://api.github.com/repos/${OWNER}/${REPO}/commits/${BRANCH}`;
const TARBALL_URL = `https://codeload.github.com/${OWNER}/${REPO}/tar.gz/refs/heads/${BRANCH}`;

// Only these paths are ever copied out of the archive, and only these directories
// are ever swept for files that no longer exist upstream.
export const ALLOWED_PATHS = [
  'server/',
  'public/',
  'scripts/',
  'package.json',
  'README.md',
  'Start NEXUS.command',
  '.gitignore',
];

const BLOCKED_SEGMENTS = new Set(['missions', 'node_modules', '.git', '.logs']);

/* ------------------------------------------------------------------- token */

export async function readToken() {
  try {
    const raw = await readFile(TOKEN_FILE, 'utf8');
    const token = raw.trim();
    return token || null;
  } catch {
    return null;
  }
}

export async function saveToken(token) {
  const value = String(token || '').trim();
  if (value.length < 20) return false;
  try {
    await writeFile(TOKEN_FILE, value + '\n', { mode: 0o600 });
    await chmod(TOKEN_FILE, 0o600);
    return true;
  } catch {
    return false;
  }
}

export async function clearToken() {
  try {
    await rm(TOKEN_FILE, { force: true });
    return true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------- versioning */

export async function localVersion() {
  try {
    const data = JSON.parse(await readFile(VERSION_FILE, 'utf8'));
    return { sha: typeof data.sha === 'string' ? data.sha : null, appliedAt: data.appliedAt || null };
  } catch {
    return { sha: null };
  }
}

async function writeVersion(sha) {
  const payload = { sha, appliedAt: Date.now(), source: 'github' };
  await writeFile(VERSION_FILE, JSON.stringify(payload, null, 2) + '\n', { mode: 0o644 });
}

/* ------------------------------------------------------------------ github */

function headers(token) {
  const base = {
    accept: 'application/vnd.github+json',
    'user-agent': 'nexus-works-updater',
    'x-github-api-version': '2022-11-28',
  };
  if (token) base.authorization = 'Bearer ' + token;
  return base;
}

/**
 * Head commit of origin/main.
 * `token` undefined reads the stored token; `null` forces an unauthenticated call
 * (used to detect a repo that has been made public).
 */
export async function remoteHead(token) {
  const use = token === undefined ? await readToken() : token;
  let response;
  try {
    response = await fetch(COMMITS_URL, { headers: headers(use), signal: AbortSignal.timeout(20_000) });
  } catch (error) {
    return { ok: false, status: 0, reason: 'Could not reach GitHub: ' + (error && error.message ? error.message : String(error)) };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      status: response.status,
      reason: 'Token rejected by GitHub. It needs read access to ' + OWNER + '/' + REPO + '.',
    };
  }
  if (response.status === 404) {
    return { ok: false, status: 404, reason: 'Repo not found for this token.' };
  }
  if (!response.ok) {
    return { ok: false, status: response.status, reason: 'GitHub returned HTTP ' + response.status + '.' };
  }

  const data = await response.json().catch(() => null);
  if (!data || !data.sha) return { ok: false, status: response.status, reason: 'GitHub returned no commit.' };

  return {
    ok: true,
    sha: data.sha,
    shortSha: data.sha.slice(0, 7),
    date: (data.commit && data.commit.committer && data.commit.committer.date) || null,
    message: String((data.commit && data.commit.message) || '').split('\n')[0],
  };
}

/**
 * Which account does this token belong to? Used only to explain a failure:
 * GitHub answers 404 for a repo the token cannot see, which is useless on its own.
 */
export async function whoami(token) {
  const use = token === undefined ? await readToken() : token;
  try {
    const response = await fetch('https://api.github.com/user', {
      headers: headers(use),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return { ok: false, status: response.status };
    const data = await response.json().catch(() => null);
    return { ok: true, login: (data && data.login) || null };
  } catch (error) {
    return { ok: false, status: 0, reason: error && error.message ? error.message : String(error) };
  }
}

/* ------------------------------------------------------------- tar reading */

function readString(buffer, offset, length) {
  let end = offset;
  const max = Math.min(offset + length, buffer.length);
  while (end < max && buffer[end] !== 0) end += 1;
  return buffer.toString('utf8', offset, end);
}

function readOctal(buffer, offset, length) {
  const raw = buffer.toString('utf8', offset, offset + length).replace(/\0[\s\S]*$/, '').trim();
  if (!raw) return 0;
  const value = Number.parseInt(raw, 8);
  return Number.isFinite(value) ? value : 0;
}

function readPaxPath(text) {
  const match = /\d+ path=([^\n]+)\n?/.exec(text);
  return match ? match[1] : null;
}

function normaliseAllowlist(allowedPaths) {
  return allowedPaths.slice();
}

function isAllowed(relative, allowlist) {
  return allowlist.some((entry) => (entry.endsWith('/') ? relative.startsWith(entry) : relative === entry));
}

function safeRelative(name) {
  const segments = String(name).split('/').filter((part) => part && part !== '.');
  if (!segments.length) return null;
  if (segments.some((part) => part === '..')) return null;
  const [first, ...rest] = segments;
  // GitHub tarballs wrap everything in one `owner-repo-sha/` directory.
  if (!rest.length || BLOCKED_SEGMENTS.has(first)) return null;
  return rest.join('/');
}

async function walkFiles(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const found = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await walkFiles(full)));
    } else if (entry.isFile()) {
      found.push(full);
    }
  }
  return found;
}

/**
 * Unpack a gzipped tarball into `destDir`, writing only allowlisted paths.
 * Returns `{ files, removed, written }`; never touches anything else on disk.
 */
export async function extractTarball(buffer, destDir, allowedPaths = ALLOWED_PATHS) {
  const allowlist = normaliseAllowlist(allowedPaths);
  const root = path.resolve(destDir);
  const tar = gunzipSync(buffer);

  const written = new Set();
  let removed = 0;
  let offset = 0;
  let paxPath = null;

  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;

    const size = readOctal(header, 124, 12);
    const type = String.fromCharCode(header[156] || 48);
    const prefix = readString(header, 345, 155);
    const dataStart = offset + 512;
    const dataEnd = Math.min(dataStart + size, tar.length);
    const padded = dataStart + Math.ceil(size / 512) * 512;

    let name = readString(header, 0, 100);
    if (prefix) name = prefix + '/' + name;

    if (type === 'x' || type === 'g') {
      const override = readPaxPath(tar.toString('utf8', dataStart, dataEnd));
      if (override) paxPath = override;
      offset = padded;
      continue;
    }

    if (paxPath) {
      name = paxPath;
      paxPath = null;
    }

    if (type === '0' || type === '5') {
      const relative = safeRelative(name);
      if (relative && isAllowed(relative, allowlist)) {
        const target = path.join(root, relative);
        const guarded = target === root || target.startsWith(root + path.sep);
        if (!guarded) {
          offset = padded;
          continue;
        }
        if (type === '5') {
          await mkdir(target, { recursive: true });
        } else {
          const mode = readOctal(header, 100, 8);
          await mkdir(path.dirname(target), { recursive: true });
          await writeFile(target, tar.subarray(dataStart, dataEnd), {
            mode: mode & 0o111 ? 0o755 : 0o644,
          });
          await chmod(target, mode & 0o111 ? 0o755 : 0o644);
          written.add(target);
        }
      }
    }

    offset = padded;
  }

  // Sweep allowed directories so modules deleted upstream do not linger.
  for (const entry of allowlist) {
    if (!entry.endsWith('/')) continue;
    const dir = path.join(root, entry);
    const existing = await walkFiles(dir);
    for (const file of existing) {
      if (written.has(file)) continue;
      const relative = path.relative(root, file);
      if (path.basename(file) === '.version' || path.basename(file) === '.update-token') continue;
      if (!isAllowed(relative.split(path.sep).join('/'), allowlist)) continue;
      await rm(file, { force: true });
      removed += 1;
    }
  }

  return { files: written.size, removed, written: [...written] };
}

/* ------------------------------------------------------------------ update */

export async function applyUpdate(token) {
  const use = token === undefined ? await readToken() : token;
  const head = await remoteHead(use);
  if (!head.ok) return { ok: false, reason: head.reason };

  let response;
  try {
    response = await fetch(TARBALL_URL, { headers: headers(use), signal: AbortSignal.timeout(60_000) });
  } catch (error) {
    return { ok: false, reason: 'Could not reach codeload.github.com: ' + (error && error.message ? error.message : String(error)) };
  }
  if (!response.ok) {
    return { ok: false, reason: 'Download failed (HTTP ' + response.status + ').' };
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  let result;
  try {
    result = await extractTarball(buffer, ROOT, ALLOWED_PATHS);
  } catch (error) {
    return { ok: false, reason: 'Could not unpack the update: ' + (error && error.message ? error.message : String(error)) };
  }

  await writeVersion(head.sha);
  return { ok: true, sha: head.sha, shortSha: head.shortSha, files: result.files, removed: result.removed };
}

export async function updateStatus() {
  const stored = await readToken();
  const attempts = stored ? [stored] : [null];
  let last = null;

  for (const candidate of attempts) {
    const head = await remoteHead(candidate);
    if (!head.ok) {
      last = head;
      continue;
    }
    const local = await localVersion();
    const linked = candidate ? 'token' : 'public';
    if (local.sha && local.sha === head.sha) {
      return { ...head, state: 'current', linked, local, message: 'Up to date at ' + head.shortSha + '.' };
    }
    return {
      ...head,
      state: 'behind',
      linked,
      local,
      message: local.sha
        ? 'Update available: ' + local.sha.slice(0, 7) + ' → ' + head.shortSha + '.'
        : 'Latest is ' + head.shortSha + '; this copy has no recorded version.',
    };
  }

  return {
    state: 'unlinked',
    linked: null,
    reason: last ? last.reason : 'No token stored.',
    message: 'Not linked to GitHub yet. Connect a read-only token once and this copy updates itself.',
  };
}
