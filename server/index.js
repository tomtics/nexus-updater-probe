import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mission, missions, listMissions, loadArchived } from './engine.js';
import { AGENTS, STAGES } from './company.js';
import { detectProduct } from './scaffolds.js';
import { updateStatus, applyUpdate, saveToken, clearToken, remoteHead, whoami } from './updater.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(HERE, '..', 'public');
const MISSIONS_DIR = path.join(HERE, '..', 'missions');

// Offered when a directive names nothing the division can build. Picking one
// starts the build with that shape instead of guessing and shipping a lookalike.
const BUILD_SHAPES = [
  { kind: 'shop', label: 'Storefront', hint: 'products, cart, checkout' },
  { kind: 'task', label: 'Tracker', hint: 'lists, to-dos, habits' },
  { kind: 'api', label: 'JSON service', hint: 'endpoints and records' },
  { kind: 'landing', label: 'Marketing page', hint: 'one page, one offer' },
];
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function json(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function text(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

async function readJsonBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 500_000) break;
  }
  try {
    return JSON.parse(raw || '{}');
  } catch {
    return {};
  }
}

function streamMission(req, res, mission, fromSeq) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  let nextSeq = Number.isFinite(fromSeq) ? fromSeq : 0;
  const flush = (event) => {
    if (event.seq < nextSeq) return;
    nextSeq = event.seq + 1;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  res.write(': nexus stream open\n\n');
  for (const event of mission.events) flush(event);

  mission.listeners.add(flush);
  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      /* client gone */
    }
  }, 20_000);

  req.on('close', () => {
    clearInterval(ping);
    mission.listeners.delete(flush);
  });
}

// Serves a finished build straight out of missions/<slug>/, so a delivered
// project opens in a tab instead of needing its own terminal and port.
async function serveMission(res, slug, rest) {
  const safeSlug = String(slug || '');
  if (!/^[a-z0-9-]+$/i.test(safeSlug)) return text(res, 404, 'Build not found');

  const rootDir = path.join(MISSIONS_DIR, safeSlug);
  const relative = rest ? decodeURIComponent(rest) : 'index.html';
  const filePath = path.resolve(rootDir, relative);
  if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
    return text(res, 403, 'Forbidden');
  }

  try {
    const body = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(body);
    return;
  } catch {
    // Extension-less or directory request: fall back to the build's index.html.
    if (!path.extname(relative)) {
      try {
        const body = await readFile(path.join(rootDir, 'index.html'));
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
        res.end(body);
        return;
      } catch {
        /* fall through */
      }
    }
    return text(res, 404, 'Build not found');
  }
}

async function serveStatic(req, res, pathname) {
  const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relative);
  if (!filePath.startsWith(PUBLIC_DIR)) return text(res, 403, 'Forbidden');

  try {
    const body = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(body);
  } catch {
    // SPA-style fallback for extension-less paths.
    if (!path.extname(relative)) {
      try {
        const shell = await readFile(path.join(PUBLIC_DIR, 'index.html'));
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
        res.end(shell);
        return;
      } catch {
        /* fall through */
      }
    }
    text(res, 404, 'Not found');
  }
}

// ------------------------------------------------------------------ updates
// The updater pulls the repo tarball itself, so a folder installed from a zip can
// still update. A private repo needs a token once; a public one needs nothing.

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const segments = url.pathname.split('/').filter(Boolean);

  try {
    if (req.method === 'GET' && url.pathname === '/api/company') {
      return json(res, 200, { agents: AGENTS, stages: STAGES });
    }

    if (segments[0] === 'api' && segments[1] === 'update') {
      if (segments.length === 2 && req.method === 'GET') {
        return json(res, 200, await updateStatus());
      }

      if (segments.length === 2 && req.method === 'POST') {
        const result = await applyUpdate();
        if (result.ok) return json(res, 200, { ...result, state: 'restart' });
        return json(res, 400, { ...result, error: result.reason || 'Update failed.' });
      }

      // POST /api/update/token — store a GitHub token, after proving it works.
      if (segments[2] === 'token' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const token = String(body.token || '').trim();
        if (!saveToken(token)) {
          return json(res, 400, { ok: false, reason: 'That does not look like a GitHub token.' });
        }
        const head = await remoteHead();
        if (!head.ok) {
          // A 404 means GitHub accepted the token but it cannot see the repo, so
          // name the account it belongs to instead of leaving the user guessing.
          const who = head.status === 404 ? await whoami() : { ok: false };
          const reason =
            head.status === 404
              ? 'GitHub accepted this token' +
                (who.ok && who.login ? ' as "' + who.login + '"' : '') +
                ', but that account cannot see ' +
                'tomtics/nexus-works' +
                (who.ok && who.login && who.login !== 'tomtics'
                  ? '. The token belongs to "' + who.login + '", not "tomtics" — it needs a token created by the account that owns the repo.'
                  : '. Recheck the token\'s Resource owner and Repository access.')
              : head.reason;
          clearToken();
          return json(res, 400, { ok: false, reason, error: reason, status: head.status, login: who.ok ? who.login : null });
        }
        return json(res, 200, { ok: true, sha: head.shortSha || head.sha, date: head.date });
      }

      if (segments[2] === 'token' && req.method === 'DELETE') {
        clearToken();
        return json(res, 200, { ok: true });
      }

      return json(res, 405, { error: 'Method not allowed.' });
    }

    if (segments[0] === 'api' && segments[1] === 'missions') {
      // GET /api/missions
      if (segments.length === 2 && req.method === 'GET') {
        return json(res, 200, { missions: await listMissions() });
      }

      // POST /api/missions
      if (segments.length === 2 && req.method === 'POST') {
        const body = await readJsonBody(req);
        const brief = String(body.brief || '').trim();
        if (brief.length < 8) {
          return json(res, 400, { error: 'A directive needs at least 8 characters.' });
        }
        const kind = String(body.kind || '').trim();
        if (!kind && !detectProduct(brief).matched) {
          return json(res, 200, {
            needsClarification: true,
            brief,
            options: BUILD_SHAPES,
            message: 'That directive does not name anything the division can build yet.',
          });
        }

        const mission = await Mission.create(brief, body.speed, kind);
        mission.start();
        return json(res, 202, { id: mission.id, mission: mission.snapshot() });
      }

      const id = segments[2];
      const mission = missions.get(id) || (await loadArchived(id));

      if (!mission) return json(res, 404, { error: 'Unknown mission.' });

      // GET /api/missions/:id
      if (segments.length === 3 && req.method === 'GET') {
        return json(res, 200, {
          mission: mission.snapshot(),
          events: mission.events,
        });
      }

      if (segments[3] === 'stream' && req.method === 'GET') {
        const from = Number(url.searchParams.get('from'));
        return streamMission(req, res, mission, from);
      }

      if (segments[3] === 'files' && req.method === 'GET') {
        return json(res, 200, {
          id: mission.id,
          files: mission.files,
          stats: mission.stats,
          verification: mission.verification,
          delivery: mission.delivery,
          status: mission.status,
        });
      }

      if (segments[3] === 'file' && req.method === 'GET') {
        const relative = url.searchParams.get('path') || '';
        const content = await mission.readFile(relative);
        if (content === null) return json(res, 404, { error: 'Unknown file.' });
        return json(res, 200, { path: relative, content });
      }

      if (segments[3] === 'abort' && req.method === 'POST') {
        mission.abort();
        return json(res, 200, { ok: true, status: mission.status });
      }
    }

    // GET /missions/<slug>/<file> — a delivered build, served by NEXUS itself.
    if (req.method === 'GET' && segments[0] === 'missions' && segments[1]) {
      return serveMission(res, segments[1], segments.slice(2).join('/'));
    }

    if (req.method === 'GET') return serveStatic(req, res, url.pathname);
    return json(res, 405, { error: 'Method not allowed.' });
  } catch (error) {
    console.error('[nexus] request failed:', error);
    return json(res, 500, { error: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`NEXUS//WORKS online :: http://${HOST}:${PORT}`);
  console.log('Autonomous division ready. All agents on standby.');
});
