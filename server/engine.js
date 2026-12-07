import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { AGENTS, STAGES } from './company.js';
import { detectProduct, buildScaffold, readmeDoc } from './scaffolds.js';

const run = promisify(execFile);
const ROOT = path.join(process.cwd(), 'missions');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Live missions by id. */
export const missions = new Map();

function safeRelative(base, relative) {
  const from = path.resolve(base);
  const full = path.resolve(from, String(relative || '').replace(/^[/\\]+/, ''));
  const rel = path.relative(from, full);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return full;
}

async function readInside(dir, relative) {
  const full = safeRelative(dir, relative);
  if (!full) return null;
  try {
    const body = await readFile(full, 'utf8');
    return body.length > 400_000 ? body.slice(0, 400_000) + '\n\n… truncated by NEXUS//WORKS' : body;
  } catch {
    return null;
  }
}

export class Mission {
  constructor(brief, speed = 1, kind) {
    this.brief = String(brief || '').trim().slice(0, 2000);
    this.speed = Math.min(3, Math.max(0.25, Number(speed) || 1));
    this.product = detectProduct(this.brief, kind);
    this.id = this.product.slug;
    this.dir = path.join(ROOT, this.id);
    this.status = 'planning';
    this.createdAt = Date.now();
    this.finishedAt = null;
    this.aborted = false;
    this.events = [];
    this.listeners = new Set();
    this.files = [];
    this.stats = { files: 0, lines: 0, bytes: 0 };
    this.verification = null;
    this.delivery = null;
    this.stages = Object.fromEntries(
      STAGES.map((stage) => [stage.id, { status: 'pending', progress: 0 }]),
    );
    this.agents = Object.fromEntries(
      AGENTS.map((agent) => [agent.id, { status: 'standby', task: 'Awaiting orders' }]),
    );
  }

  static async create(brief, speed, kind) {
    const mission = new Mission(brief, speed, kind);
    await mission.prepare();
    missions.set(mission.id, mission);
    return mission;
  }

  async prepare() {
    await mkdir(ROOT, { recursive: true });
    let candidate = this.product.slug;
    let suffix = 2;
    while (true) {
      const dir = path.join(ROOT, candidate);
      try {
        await mkdir(dir, { recursive: false });
        this.id = candidate;
        this.dir = dir;
        return;
      } catch {
        candidate = `${this.product.slug}-${suffix++}`;
      }
    }
  }

  /* ---------------------------------------------------------------- emit */

  emit(event) {
    const payload = { seq: this.events.length, ts: Date.now(), ...event };
    this.events.push(payload);
    for (const listener of this.listeners) {
      try {
        listener(payload);
      } catch {
        /* dropped client */
      }
    }
    return payload;
  }

  log(agent, text, level = 'info') {
    this.emit({ type: 'log', agent, text, level });
  }

  setAgent(id, status, task) {
    this.agents[id] = { status, task };
    this.emit({ type: 'agent', agent: id, status, task });
  }

  setStage(id, status, progress = this.stages[id].progress) {
    this.stages[id] = { status, progress };
    this.emit({ type: 'stage', stage: id, status, progress });
  }

  bumpStage(id, progress, agent) {
    this.setStage(id, 'active', progress);
    if (agent) this.emit({ type: 'agent', agent, status: 'active', task: this.agents[agent].task });
  }

  async pause(ms) {
    if (this.aborted) throw new Error('Mission aborted by director');
    await sleep(Math.round(ms * this.speed));
    if (this.aborted) throw new Error('Mission aborted by director');
  }

  /* --------------------------------------------------------------- write */

  async write(relative, content) {
    const full = safeRelative(this.dir, relative);
    if (!full) throw new Error('Refusing to write outside the mission folder: ' + relative);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, content, 'utf8');
    const lines = content.split('\n').length;
    const bytes = Buffer.byteLength(content, 'utf8');
    this.files.push({ path: relative, bytes, lines });
    this.stats.files += 1;
    this.stats.lines += lines;
    this.stats.bytes += bytes;
    this.emit({ type: 'file', path: relative, lines, bytes, total: this.files.length });
    this.emit({ type: 'stats', stats: { ...this.stats } });
  }

  readFile(relative) {
    return readInside(this.dir, relative);
  }

  abort() {
    this.aborted = true;
    return this.status;
  }

  snapshot() {
    return {
      id: this.id,
      brief: this.brief,
      status: this.status,
      createdAt: this.createdAt,
      finishedAt: this.finishedAt,
      product: this.product,
      agents: this.agents,
      stages: this.stages,
      files: this.files,
      stats: this.stats,
      verification: this.verification,
      delivery: this.delivery,
    };
  }

  /* ----------------------------------------------------------------- run */

  start() {
    this.run().catch(async (error) => {
      this.status = 'failed';
      this.log('jarvis', 'MISSION HALTED :: ' + error.message, 'warn');
      this.emit({ type: 'mission', status: 'failed', error: error.message });
      await this.persistMeta().catch(() => {});
    });
    return this;
  }

  async run() {
    this.status = 'running';
    this.emit({ type: 'mission', status: 'running', id: this.id });
    this.log('jarvis', `NEXUS//WORKS division engaged :: mission ${this.id}`, 'ok');
    this.log('jarvis', 'Directive logged :: "' + this.brief.replace(/\s+/g, ' ').slice(0, 160) + '"');

    await this.stageIntake();
    await this.stageProduct();
    await this.stageArchitecture();
    const scaffold = await this.stageEngineering();
    const verification = await this.stageQuality();
    await this.stageDelivery(verification);

    this.status = 'complete';
    this.finishedAt = Date.now();
    for (const agent of AGENTS) {
      this.setAgent(agent.id, 'standby', agent.id === 'jarvis' ? 'Monitoring' : 'Awaiting orders');
    }
    this.log('jarvis', `Mission ${this.id} complete. ${this.stats.files} files, ${this.stats.lines} lines, verification ${verification.passed ? 'PASSED' : 'FAILED'}.`, verification.passed ? 'ok' : 'warn');
    this.emit({ type: 'mission', status: 'complete', delivery: this.delivery, stats: this.stats });
    await this.persistMeta();
  }

  async stageIntake() {
    this.setAgent('jarvis', 'active', 'Parsing directive');
    this.setStage('intake', 'active', 12);
    this.log('jarvis', 'Parsing directive :: intent extraction pass running');
    await this.pause(520);

    this.setStage('intake', 'active', 48);
    this.log('jarvis', `Classification :: ${this.product.kind.toUpperCase()} :: confidence ${(this.product.confidence * 100).toFixed(0)}%`, 'ok');
    await this.pause(460);

    this.log('jarvis', `Codename assigned :: ${this.product.title}`);
    this.setStage('intake', 'active', 76);
    await this.pause(420);

    this.log('jarvis', `Capability match :: ${this.product.stack.join(' + ')}`);
    this.log('jarvis', 'Roster engaged. Handing the directive to product.', 'ok');
    this.emit({ type: 'plan', product: this.product });
    await this.pause(300);

    this.setStage('intake', 'done', 100);
    this.setAgent('jarvis', 'active', 'Orchestrating mission');
  }

  async stageProduct() {
    this.setStage('product', 'active', 8);
    this.setAgent('nova', 'active', 'Scoping the product');
    this.log('nova', 'Reading the directive. Isolating the one problem worth solving.');
    await this.pause(480);

    this.setAgent('nova', 'active', 'Drafting requirements');
    this.log('nova', `Scope locked :: ${this.product.features.length} core capabilities, ${this.product.stack.length}-layer stack.`);
    this.setStage('product', 'active', 40);
    await this.pause(420);

    this.log('nova', 'Non-goals written down. Scope creep denied at the door.');
    this.setStage('product', 'active', 66);
    await this.pause(400);

    this.log('nova', 'COMPANY LAW :: write_file SPEC.md', 'ok');
    await this.write('SPEC.md', this.product.spec);
    this.emit({ type: 'agent', agent: 'nova', status: 'active', task: 'SPEC.md delivered' });
    this.setStage('product', 'active', 92);
    await this.pause(300);

    this.setStage('product', 'done', 100);
    this.setAgent('nova', 'done', 'Scope locked');
  }

  async stageArchitecture() {
    this.setStage('architecture', 'active', 10);
    this.setAgent('vector', 'active', 'Designing the system');
    this.log('vector', 'Mapping modules and contracts. Nothing ships without a boundary.');
    await this.pause(500);

    this.setStage('architecture', 'active', 38);
    this.log('vector', `Topology :: ${this.product.moduleCount} modules, zero runtime dependencies.`);
    await this.pause(420);

    this.log('vector', `Test surface :: ${this.product.testCount} unit checks targeted at pure logic.`);
    this.setStage('architecture', 'active', 64);
    await this.pause(400);

    this.log('vector', 'COMPANY LAW :: write_file ARCHITECTURE.md', 'ok');
    await this.write('ARCHITECTURE.md', this.product.architecture);
    this.emit({ type: 'agent', agent: 'vector', status: 'active', task: 'ARCHITECTURE.md delivered' });
    this.setStage('architecture', 'active', 90);
    await this.pause(280);

    this.setStage('architecture', 'done', 100);
    this.setAgent('vector', 'done', 'Topology approved');
  }

  async stageEngineering() {
    const scaffold = buildScaffold(this.product);
    this.setStage('engineering', 'active', 4);
    this.setAgent('forge', 'active', 'Writing implementation');
    this.log('forge', `Engineering begins. ${scaffold.files.length} files to write.`);

    let index = 0;
    for (const file of scaffold.files) {
      if (this.aborted) throw new Error('Mission aborted by director');
      index += 1;
      this.log('forge', `write_file ${file.path}`, 'ok');
      await this.write(file.path, file.content);
      const pct = Math.round((index / scaffold.files.length) * 100);
      this.setStage('engineering', 'active', Math.min(99, pct));
      this.setAgent('forge', 'active', `Writing ${file.path}`);
      await this.pause(110 + (index % 3) * 45);
    }

    this.log('forge', `${this.stats.files} files on disk. ${this.stats.lines} lines authored.`, 'ok');
    this.setStage('engineering', 'done', 100);
    this.setAgent('forge', 'done', 'Implementation complete');
    return scaffold;
  }

  async stageQuality() {
    this.setStage('quality', 'active', 6);
    this.setAgent('sentry', 'active', 'Running verification');
    this.log('sentry', 'I do not accept claims. I accept exit codes.');

    const jsFiles = this.files.filter((file) => file.path.endsWith('.js')).map((file) => file.path);
    const syntaxFailures = [];

    for (const file of jsFiles) {
      if (this.aborted) throw new Error('Mission aborted by director');
      try {
        await run(process.execPath, ['--check', file], { cwd: this.dir, timeout: 20_000 });
        this.log('sentry', `syntax ok :: ${file}`, 'ok');
      } catch (error) {
        syntaxFailures.push(file);
        const detail = String(error.stderr || error.message).split('\n').slice(0, 2).join(' ');
        this.log('sentry', `SYNTAX FAILURE :: ${file} :: ${detail}`, 'warn');
      }
      this.setStage('quality', 'active', Math.min(55, 10 + Math.round((jsFiles.indexOf(file) / Math.max(1, jsFiles.length)) * 45)));
      await this.pause(110);
    }

    let output = '';
    let passed = syntaxFailures.length === 0;
    let count = 0;
    const testFiles = this.files
      .filter((file) => file.path.startsWith('tests/') && file.path.endsWith('.js'))
      .map((file) => file.path);
    const hasTests = testFiles.length > 0;
    const testCommand = 'node --test ' + testFiles.join(' ');

    if (hasTests) {
      this.log('sentry', 'TERMINAL :: ' + testCommand, 'info');
      this.emit({ type: 'terminal', command: 'node --test tests/', status: 'running' });
      this.setStage('quality', 'active', 66);
      try {
        const result = await run(
          process.execPath,
          ['--test', '--test-reporter=tap', ...testFiles],
          { cwd: this.dir, timeout: 60_000 },
        );
        output = `${result.stdout}${result.stderr}`;
      } catch (error) {
        output = `${error.stdout || ''}${error.stderr || ''}`;
        passed = false;
      }
      const passMatch = output.match(/# pass (\d+)/);
      const failMatch = output.match(/# fail (\d+)/);
      count = passMatch ? Number(passMatch[1]) : 0;
      if (failMatch && Number(failMatch[1]) > 0) passed = false;
      if (!passMatch) passed = false;

      const tail = output.trim().split('\n').slice(-18);
      for (const line of tail) {
        this.log('sentry', line.replace(/^ok \d+ - /, 'PASS :: ').replace(/^not ok \d+ - /, 'FAIL :: '), line.startsWith('not ok') ? 'warn' : 'dim');
      }
      this.emit({ type: 'terminal', command: 'node --test tests/', status: passed ? 'passed' : 'failed', output: tail.join('\n') });
      this.log('sentry', `${passed ? 'VERIFIED' : 'REJECTED'} :: ${count} check${count === 1 ? '' : 's'} executed, ${failMatch ? failMatch[1] : 0} failed.`, passed ? 'ok' : 'warn');
    } else {
      this.log('sentry', 'No executable checks found. Marking UNVERIFIED.', 'warn');
      passed = false;
    }

    this.verification = {
      passed,
      tests: count,
      syntaxFailures,
      command: hasTests ? 'npm test' : null,
      output: output.slice(0, 6000),
    };
    this.setStage('quality', 'active', 88);
    await this.pause(280);

    this.log('sentry', 'write_file TEST_REPORT.md', 'ok');
    await this.write('TEST_REPORT.md', this.reportDoc());
    this.emit({ type: 'verification', verification: this.verification });
    this.setStage('quality', 'done', 100);
    this.setAgent('sentry', passed ? 'done' : 'done', passed ? 'All checks green' : 'Checks failed');
    return this.verification;
  }

  reportDoc() {
    const verification = this.verification || { passed: false, tests: 0, output: '' };
    const lines = [
      '# Test Report — ' + this.product.title,
      '',
      'Generated by SENTRY, Quality Sentinel, NEXUS//WORKS.',
      '',
      '- Command: `' + (verification.command || 'syntax checks only') + '`',
      '- Checks executed: ' + verification.tests,
      '- Syntax failures: ' + verification.syntaxFailures.length,
      '- Verdict: **' + (verification.passed ? 'PASSED' : 'FAILED') + '**',
      '',
      '## Raw output',
      '',
      '```',
      (verification.output || '(no output)').trim().slice(0, 4000),
      '```',
      '',
    ];
    return lines.join('\n');
  }

  async stageDelivery() {
    this.setStage('delivery', 'active', 10);
    this.setAgent('atlas', 'active', 'Packaging the handoff');
    this.log('atlas', 'Packaging deliverables. Writing the handoff a human can actually follow.');
    await this.pause(420);

    this.log('atlas', 'write_file README.md', 'ok');
    await this.write('README.md', readmeDoc(this.product, this.verification));
    this.setStage('delivery', 'active', 55);
    await this.pause(340);

    this.delivery = {
      folder: 'missions/' + this.id,
      runCommand: this.product.runCommand,
      title: this.product.title,
      kind: this.product.kind,
      verified: Boolean(this.verification && this.verification.passed),
      tests: this.verification ? this.verification.tests : 0,
      files: this.stats.files,
      lines: this.stats.lines,
    };

    this.emit({ type: 'delivery', delivery: this.delivery });
    this.setStage('delivery', 'active', 84);
    this.log('atlas', `Handoff ready :: ${this.delivery.folder} :: ${this.delivery.runCommand}`, 'ok');
    await this.pause(300);

    this.setStage('delivery', 'done', 100);
    this.setAgent('atlas', 'done', 'Build delivered');
  }

  async persistMeta() {
    const meta = {
      version: 1,
      mission: this.snapshot(),
      log: this.events.filter((event) => event.type === 'log').slice(-120),
    };
    await writeFile(path.join(this.dir, '_mission.json'), JSON.stringify(meta, null, 2), 'utf8');
  }
}

/* ------------------------------------------------------------------ archive */

export async function listMissions() {
  await mkdir(ROOT, { recursive: true });
  const entries = await readdir(ROOT, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const data = JSON.parse(await readFile(path.join(ROOT, entry.name, '_mission.json'), 'utf8'));
      const mission = data.mission;
      results.push({
        id: entry.name,
        brief: mission.brief,
        title: mission.product.title,
        kind: mission.product.kind,
        status: mission.status,
        createdAt: mission.createdAt,
        finishedAt: mission.finishedAt,
        stats: mission.stats,
        verified: Boolean(mission.verification && mission.verification.passed),
        hasPage: Array.isArray(mission.files) && mission.files.some((file) => file.path === 'index.html'),
      });
    } catch {
      /* mission still running, or no metadata yet */
    }
  }
  return results.sort((a, b) => b.createdAt - a.createdAt).slice(0, 30);
}

export async function loadArchived(id) {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(String(id))) return null;
  const dir = path.join(ROOT, id);
  let data;
  try {
    data = JSON.parse(await readFile(path.join(dir, '_mission.json'), 'utf8'));
  } catch {
    return null;
  }
  const meta = data.mission;
  const mission = {
    id,
    dir,
    events: [],
    listeners: new Set(),
    status: meta.status,
    brief: meta.brief,
    product: meta.product,
    createdAt: meta.createdAt,
    finishedAt: meta.finishedAt,
    agents: meta.agents,
    stages: meta.stages,
    files: meta.files,
    stats: meta.stats,
    verification: meta.verification,
    delivery: meta.delivery,
    snapshot() {
      return {
        id,
        brief: meta.brief,
        status: meta.status,
        createdAt: meta.createdAt,
        finishedAt: meta.finishedAt,
        product: meta.product,
        agents: meta.agents,
        stages: meta.stages,
        files: meta.files,
        stats: meta.stats,
        verification: meta.verification,
        delivery: meta.delivery,
      };
    },
    readFile: (relative) => readInside(dir, relative),
    abort() {
      return meta.status;
    },
  };
  return mission;
}
