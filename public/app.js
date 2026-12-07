const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const els = {
  roster: $('#rosterList'),
  rosterState: $('#rosterState'),
  orbit: $('#orbit'),
  core: $('#core'),
  coreGlyph: $('#coreGlyph'),
  coreStage: $('#coreStage'),
  corePct: $('#corePct'),
  stageName: $('#stageName'),
  stageSub: $('#stageSub'),
  missionTag: $('#missionTag'),
  progressBar: $('#progressBar'),
  telFiles: $('#telFiles'),
  telLines: $('#telLines'),
  telChecks: $('#telChecks'),
  telElapsed: $('#telElapsed'),
  pipeline: $('#pipeline'),
  briefPanel: $('#briefPanel'),
  briefInput: $('#briefInput'),
  examples: $('#examples'),
  tempo: $('#tempo'),
  initiate: $('#initiate'),
  missionBar: $('#missionBar'),
  missionKind: $('#missionKind'),
  missionTitle: $('#missionTitle'),
  missionBrief: $('#missionBrief'),
  newMission: $('#newMission'),
  console: $('#console'),
  consoleState: $('#consoleState'),
  fileList: $('#fileList'),
  fileCount: $('#fileCount'),
  folderName: $('#folderName'),
  viewer: $('#viewer'),
  viewerPath: $('#viewerPath'),
  viewerBody: $('#viewerBody'),
  viewerBack: $('#viewerBack'),
  viewerCopy: $('#viewerCopy'),
  verify: $('#verify'),
  delivery: $('#delivery'),
  archive: $('#archiveList'),
  tabs: $('#tabs'),
  paneFiles: $('#paneFiles'),
  paneArchive: $('#paneArchive'),
  chipAgents: $('#chipAgents'),
  chipMissions: $('#chipMissions'),
  clock: $('#clock'),
  linkState: $('#linkState'),
  install: $('#installApp'),
  update: $('#updateChip'),
  briefChoices: $('#briefChoices'),
};

const state = {
  agents: [],
  stages: [],
  agentNodes: new Map(),
  stageNodes: new Map(),
  mission: null,
  files: [],
  stream: null,
  timer: null,
  startedAt: 0,
  speed: 1,
  running: false,
  viewing: null,
  archive: [],
  update: null,
};

const STATUS_LABEL = { standby: 'STANDBY', active: 'ACTIVE', done: 'COMPLETE', idle: 'STANDBY' };

function api(path, options) {
  return fetch(path, options).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Request failed: ' + response.status);
    return data;
  });
}

function agentMeta(id) {
  return state.agents.find((agent) => agent.id === id) || { name: id, accent: '#d0aa55', glyph: '◈' };
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  return (bytes / 1024).toFixed(1) + ' kB';
}

function timeAgo(timestamp) {
  const seconds = Math.max(1, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 60) return seconds + 's ago';
  if (seconds < 3600) return Math.round(seconds / 60) + 'm ago';
  if (seconds < 86400) return Math.round(seconds / 3600) + 'h ago';
  return Math.round(seconds / 86400) + 'd ago';
}

/* ------------------------------------------------------------------ roster */

function buildRoster() {
  els.roster.textContent = '';
  for (const agent of state.agents) {
    const row = document.createElement('div');
    row.className = 'agent';
    row.dataset.agent = agent.id;
    row.style.setProperty('--accent', agent.accent);

    const glyph = document.createElement('span');
    glyph.className = 'agent-glyph';
    glyph.textContent = agent.glyph;

    const body = document.createElement('div');

    const top = document.createElement('div');
    top.className = 'agent-top';
    const name = document.createElement('span');
    name.className = 'agent-name';
    name.textContent = agent.name;
    const status = document.createElement('span');
    status.className = 'agent-state';
    status.textContent = 'STANDBY';
    top.append(name, status);

    const role = document.createElement('div');
    role.className = 'agent-role';
    role.textContent = agent.role;

    const task = document.createElement('div');
    task.className = 'agent-task';
    task.textContent = agent.tagline;

    const bar = document.createElement('div');
    bar.className = 'agent-bar';
    bar.append(document.createElement('i'));

    body.append(top, role, task, bar);
    row.append(glyph, body);
    els.roster.append(row);

    state.agentNodes.set(agent.id, { row, status, task });
  }
  els.chipAgents.textContent = String(state.agents.length).padStart(2, '0');
}

function buildOrbit() {
  els.orbit.textContent = '';
  const total = state.agents.length;
  state.agents.forEach((agent, index) => {
    const angle = (-90 + (360 / total) * index) * (Math.PI / 180);
    const node = document.createElement('div');
    node.className = 'orbit-node';
    node.style.setProperty('--accent', agent.accent);
    node.style.left = 50 + Math.cos(angle) * 44 + '%';
    node.style.top = 50 + Math.sin(angle) * 44 + '%';
    node.textContent = agent.glyph;
    node.title = agent.name + ' · ' + agent.role;
    els.orbit.append(node);
    const record = state.agentNodes.get(agent.id);
    if (record) record.node = node;
  });
}

function updateAgent(id, status, task) {
  const node = state.agentNodes.get(id);
  if (!node) return;
  node.row.classList.remove('active', 'done');
  if (status === 'active') node.row.classList.add('active');
  if (status === 'done') node.row.classList.add('done');
  node.status.textContent = STATUS_LABEL[status] || String(status).toUpperCase();
  if (task) node.task.textContent = task;
  if (node.node) {
    node.node.classList.remove('active', 'done');
    if (status === 'active') node.node.classList.add('active');
    if (status === 'done') node.node.classList.add('done');
  }
  const active = state.agents.some((agent) => state.agentNodes.get(agent.id)?.row.classList.contains('active'));
  els.rosterState.textContent = state.running ? (active ? 'DEPLOYED' : 'STANDBY') : 'STANDBY';
  els.rosterState.className = 'tag' + (state.running ? ' on' : '');
}

/* ---------------------------------------------------------------- pipeline */

function buildPipeline() {
  els.pipeline.textContent = '';
  state.stages.forEach((stage, index) => {
    const cell = document.createElement('div');
    cell.className = 'pstep';
    cell.dataset.stage = stage.id;

    const num = document.createElement('div');
    num.className = 'pstep-num';
    num.textContent = '0' + (index + 1);
    const name = document.createElement('div');
    name.className = 'pstep-name';
    name.textContent = stage.name;
    const bar = document.createElement('i');
    bar.className = 'pstep-bar';

    cell.append(num, name, bar);
    els.pipeline.append(cell);
    state.stageNodes.set(stage.id, { cell, bar, name: stage.name });
  });
}

function updateStage(id, status, progress) {
  const node = state.stageNodes.get(id);
  if (node) {
    node.cell.classList.remove('active', 'done', 'failed');
    if (status === 'active') node.cell.classList.add('active');
    if (status === 'done') node.cell.classList.add('done');
    if (status === 'failed') node.cell.classList.add('failed');
    if (status === 'active') node.bar.style.width = Math.max(2, progress || 0) + '%';
  }
  paintOverall();
}

function paintOverall() {
  let total = 0;
  let activeStage = null;
  for (const stage of state.stages) {
    const current = state.mission?.stages?.[stage.id] || { status: 'pending', progress: 0 };
    if (current.status === 'done') total += 100;
    else if (current.status === 'active') {
      total += current.progress || 0;
      activeStage = stage;
    }
  }
  const overall = state.stages.length ? Math.round(total / state.stages.length) : 0;
  els.progressBar.style.width = overall + '%';
  els.core.style.setProperty('--p', overall + '%');
  els.corePct.textContent = overall + '%';

  if (state.mission?.status === 'complete') {
    els.coreStage.textContent = 'DELIVERED';
    els.coreGlyph.textContent = '✦';
  } else if (activeStage) {
    els.coreStage.textContent = activeStage.name;
    els.coreGlyph.textContent = agentMeta(activeStage.agent).glyph;
  } else if (state.mission?.status === 'failed') {
    els.coreStage.textContent = 'HALTED';
    els.coreGlyph.textContent = '⊘';
  } else {
    els.coreStage.textContent = state.mission ? 'IDLE' : 'IDLE';
    els.coreGlyph.textContent = '◈';
  }
}

/* ----------------------------------------------------------------- console */

function clearConsole() {
  els.console.textContent = '';
}

function appendLine(event) {
  if (els.console.querySelector('.console-idle')) els.console.textContent = '';

  const meta = event.agent ? agentMeta(event.agent) : null;
  const line = document.createElement('div');
  line.className = 'line ' + (event.level || 'info');

  const time = document.createElement('span');
  time.className = 't';
  time.textContent = new Date(event.ts || Date.now()).toLocaleTimeString('en-GB', { hour12: false });

  const who = document.createElement('span');
  who.className = 'who';
  who.textContent = meta ? meta.name : 'SYSTEM';
  who.style.setProperty('--accent', meta ? meta.accent : '#d0aa55');

  const msg = document.createElement('span');
  msg.className = 'msg';
  msg.textContent = event.text;

  line.append(time, who, msg);
  els.console.append(line);

  while (els.console.children.length > 700) els.console.firstElementChild.remove();
  els.console.scrollTop = els.console.scrollHeight;
}

/* ------------------------------------------------------------------- files */

function renderFiles() {
  els.fileList.textContent = '';
  els.fileCount.textContent = String(state.files.length);
  if (!state.files.length) {
    const row = document.createElement('li');
    row.className = 'empty-row';
    row.textContent = 'No artifacts yet.';
    els.fileList.append(row);
    return;
  }

  const sorted = state.files.slice().sort((a, b) => a.path.localeCompare(b.path));
  let currentDir = null;

  for (const file of sorted) {
    const parts = file.path.split('/');
    const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '';
    if (dir !== currentDir) {
      currentDir = dir;
      const header = document.createElement('li');
      header.className = 'dir';
      header.innerHTML = '<span>' + (dir ? dir + '/' : 'root') + '</span>';
      els.fileList.append(header);
    }

    const row = document.createElement('li');
    row.dataset.path = file.path;
    const icon = document.createElement('span');
    icon.className = 'fi';
    icon.textContent = '◇';
    const name = document.createElement('span');
    name.textContent = parts[parts.length - 1];
    const size = document.createElement('span');
    size.className = 'fs';
    size.textContent = formatBytes(file.bytes);
    row.append(icon, name, size);
    row.addEventListener('click', () => openFile(file.path));
    els.fileList.append(row);
  }
}

async function openFile(path) {
  if (!state.mission) return;
  els.viewerPath.textContent = path;
  els.viewerBody.textContent = 'loading…';
  els.viewer.classList.remove('hidden');
  els.fileList.classList.add('hidden');
  state.viewing = path;
  try {
    const data = await api('/api/missions/' + state.mission.id + '/file?path=' + encodeURIComponent(path));
    els.viewerBody.textContent = data.content || '(empty file)';
  } catch (error) {
    els.viewerBody.textContent = 'Could not read file: ' + error.message;
  }
}

function closeViewer() {
  state.viewing = null;
  els.viewer.classList.add('hidden');
  els.fileList.classList.remove('hidden');
}

/* -------------------------------------------------------------- veri/deliv */

function renderVerification(verification) {
  if (!verification) {
    els.verify.classList.add('hidden');
    return;
  }
  els.verify.classList.remove('hidden');
  els.verify.className = 'verify ' + (verification.passed ? 'pass' : 'fail');
  els.verify.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'verify-head';
  const title = document.createElement('span');
  title.className = 'verify-title';
  title.textContent = 'QUALITY GATE';
  const badge = document.createElement('span');
  badge.className = 'tag ' + (verification.passed ? 'ok' : 'bad');
  badge.textContent = verification.passed ? 'PASSED' : 'FAILED';
  head.append(title, badge);

  const note = document.createElement('div');
  note.className = 'verify-note';
  note.textContent = verification.tests + ' check' + (verification.tests === 1 ? '' : 's') + ' · ' + (verification.command || 'syntax only');

  els.verify.append(head, note);
  if (verification.syntaxFailures && verification.syntaxFailures.length) {
    const warn = document.createElement('div');
    warn.className = 'verify-note';
    warn.textContent = 'Syntax failures: ' + verification.syntaxFailures.join(', ');
    els.verify.append(warn);
  }
}

function renderDelivery(delivery) {
  if (!delivery) {
    els.delivery.classList.add('hidden');
    return;
  }
  els.delivery.classList.remove('hidden');
  els.delivery.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'verify-head';
  const title = document.createElement('span');
  title.className = 'delivery-title';
  title.textContent = 'HANDOFF PACKAGE';
  const badge = document.createElement('span');
  badge.className = 'tag ' + (delivery.verified ? 'ok' : 'bad');
  badge.textContent = delivery.verified ? 'VERIFIED' : 'UNVERIFIED';
  head.append(title, badge);

  const stats = document.createElement('div');
  stats.className = 'kv';
  stats.innerHTML =
    '<span>build</span><b>' + escapeHtml(delivery.title) + '</b>' +
    '<span>type</span><b>' + escapeHtml(delivery.kind) + '</b>' +
    '<span>files</span><b>' + delivery.files + ' · ' + delivery.lines + ' lines</b>';

  els.delivery.append(head, stats);

  // A build with a page can be opened right here: NEXUS serves missions/<slug>/
  // itself, so there is nothing to copy into a terminal.
  if (state.files.some((file) => file.path === 'index.html')) {
    const open = document.createElement('a');
    open.className = 'open-build';
    open.href = '/missions/' + encodeURIComponent(state.mission.id) + '/';
    open.target = '_blank';
    open.rel = 'noopener';
    open.textContent = 'OPEN BUILD';
    els.delivery.append(open);
  } else {
    const note = document.createElement('div');
    note.className = 'delivery-note';
    note.textContent = 'No page in this build — it exposes an API. The files are below.';
    els.delivery.append(note);
  }

  els.delivery.append(copyRow('missions/' + state.mission.id + '/', 'folder'));
}

function copyRow(value, label) {
  const row = document.createElement('div');
  row.className = 'copy-row';
  const code = document.createElement('code');
  code.textContent = value;
  const button = document.createElement('button');
  button.className = 'ghost-btn';
  button.type = 'button';
  button.textContent = 'COPY';
  button.setAttribute('aria-label', 'Copy ' + label);
  button.addEventListener('click', () => copyText(value, button));
  row.append(code, button);
  return row;
}

async function copyText(value, button) {
  const original = button.textContent;
  try {
    await navigator.clipboard.writeText(value);
    button.textContent = 'COPIED';
  } catch {
    button.textContent = 'BLOCKED';
  }
  setTimeout(() => {
    button.textContent = original;
  }, 1400);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}

/* ----------------------------------------------------------------- mission */

function setRunning(running) {
  state.running = running;
  els.initiate.disabled = running;
  els.consoleState.textContent = running ? 'TRANSMITTING' : 'IDLE';
  els.consoleState.className = 'mono' + (running ? ' live' : '');
  els.rosterState.textContent = running ? 'DEPLOYED' : 'STANDBY';
  els.rosterState.className = 'tag' + (running ? ' on' : '');
  els.linkState.innerHTML = '<span class="dot' + (running ? ' live' : '') + '"></span>' + (running ? 'STREAMING' : 'CHANNEL READY');
}

function startClock() {
  const tick = () => {
    els.clock.textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
    if (state.running && state.startedAt) {
      const elapsed = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
      els.telElapsed.textContent = String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0');
    }
  };
  tick();
  setInterval(tick, 1000);
}

function resetStageState() {
  state.mission = null;
  state.files = [];
  state.startedAt = 0;
  els.telFiles.textContent = '0';
  els.telLines.textContent = '0';
  els.telChecks.textContent = '—';
  els.telElapsed.textContent = '00:00';
  els.stageName.textContent = 'AWAITING DIRECTIVE';
  els.stageSub.textContent = 'The division is idle. Issue a directive and six agents will take it from brief to verified local build.';
  els.missionTag.textContent = 'NO MISSION';
  els.missionTag.className = 'tag';
  els.core.style.setProperty('--p', '0%');
  els.corePct.textContent = '0%';
  els.coreStage.textContent = 'IDLE';
  els.coreGlyph.textContent = '◈';
  els.progressBar.style.width = '0%';
  els.folderName.textContent = 'missions/';
  els.verify.classList.add('hidden');
  els.delivery.classList.add('hidden');
  closeViewer();
  renderFiles();
  for (const stage of state.stages) {
    const node = state.stageNodes.get(stage.id);
    if (node) {
      node.cell.classList.remove('active', 'done', 'failed');
      node.bar.style.width = '0%';
    }
  }
  for (const agent of state.agents) updateAgent(agent.id, 'standby', agent.tagline);
}

function applyMission(mission) {
  state.mission = mission;
  state.files = Array.isArray(mission.files) ? mission.files.slice() : [];
  state.startedAt = mission.createdAt || Date.now();

  const product = mission.product || {};
  els.missionKind.textContent = String(product.kind || 'build').toUpperCase();
  els.missionTitle.textContent = product.title || 'Untitled build';
  els.missionBrief.textContent = mission.brief || '';
  els.folderName.textContent = 'missions/' + mission.id + '/';
  els.missionTag.textContent = String(mission.status || 'running').toUpperCase();
  els.missionTag.className = 'tag ' + (mission.status === 'complete' ? 'ok' : mission.status === 'failed' ? 'bad' : 'on');

  els.stageName.textContent = 'MISSION ' + String(mission.id).toUpperCase();
  els.stageSub.textContent = product.tagline || 'Mission in progress.';

  for (const stage of state.stages) {
    const current = mission.stages?.[stage.id];
    if (current) updateStage(stage.id, current.status, current.progress);
    else updateStage(stage.id, 'pending', 0);
  }

  for (const agent of state.agents) {
    const current = mission.agents?.[agent.id];
    if (current) updateAgent(agent.id, current.status, current.task);
  }

  const stats = mission.stats || { files: 0, lines: 0 };
  els.telFiles.textContent = String(stats.files || 0);
  els.telLines.textContent = String(stats.lines || 0);
  if (mission.verification) {
    els.telChecks.textContent = String(mission.verification.tests || 0);
    renderVerification(mission.verification);
  }
  if (mission.delivery) renderDelivery(mission.delivery);

  renderFiles();
  paintOverall();
}

function connect(id) {
  if (state.stream) state.stream.close();
  const stream = new EventSource('/api/missions/' + id + '/stream');
  state.stream = stream;
  stream.onmessage = (message) => {
    try {
      handleEvent(JSON.parse(message.data));
    } catch {
      /* ignore malformed frame */
    }
  };
  stream.onerror = () => {
    if (!state.running) stream.close();
  };
}

function handleEvent(event) {
  switch (event.type) {
    case 'log':
      appendLine(event);
      break;
    case 'agent':
      updateAgent(event.agent, event.status, event.task);
      break;
    case 'stage': {
      if (state.mission) {
        state.mission.stages = state.mission.stages || {};
        state.mission.stages[event.stage] = { status: event.status, progress: event.progress };
      }
      updateStage(event.stage, event.status, event.progress);
      if (event.status === 'active') {
        const stageMeta = state.stages.find((stage) => stage.id === event.stage);
        if (stageMeta) els.stageSub.textContent = stageMeta.blurb + ' — ' + agentMeta(stageMeta.agent).name;
      }
      break;
    }
    case 'plan': {
      if (state.mission) state.mission.product = event.product;
      els.missionKind.textContent = String(event.product.kind).toUpperCase();
      els.missionTitle.textContent = event.product.title;
      els.stageSub.textContent = event.product.tagline;
      break;
    }
    case 'file': {
      state.files.push({ path: event.path, bytes: event.bytes, lines: event.lines });
      renderFiles();
      break;
    }
    case 'stats':
      els.telFiles.textContent = String(event.stats.files);
      els.telLines.textContent = String(event.stats.lines);
      break;
    case 'terminal':
      appendLine({ ts: event.ts, agent: 'sentry', level: 'term', text: '⟩ ' + event.command + ' :: ' + event.status });
      break;
    case 'verification':
      els.telChecks.textContent = String(event.verification.tests || 0);
      renderVerification(event.verification);
      break;
    case 'delivery':
      renderDelivery(event.delivery);
      break;
    case 'mission': {
      if (event.status === 'running') {
        setRunning(true);
        if (state.mission) state.mission.status = 'running';
      }
      if (event.status === 'complete') {
        setRunning(false);
        els.missionTag.textContent = 'DELIVERED';
        els.missionTag.className = 'tag ok';
        els.stageName.textContent = 'BUILD DELIVERED';
        els.stageSub.textContent = 'All agents stood down. The build is on local disk and verified.';
        if (state.mission) state.mission.status = 'complete';
        if (event.delivery) renderDelivery(event.delivery);
        paintOverall();
        if (state.stream) {
          state.stream.close();
          state.stream = null;
        }
        loadArchive();
      }
      if (event.status === 'failed') {
        setRunning(false);
        els.missionTag.textContent = 'HALTED';
        els.missionTag.className = 'tag bad';
        if (state.mission) state.mission.status = 'failed';
        paintOverall();
        if (state.stream) {
          state.stream.close();
          state.stream = null;
        }
      }
      break;
    }
    default:
      break;
  }
}

function renderChoices(options) {
  els.briefChoices.textContent = '';
  if (!options || !options.length) {
    els.briefChoices.classList.add('hidden');
    return;
  }
  for (const option of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.kind = option.kind;
    button.textContent = option.label;
    button.title = option.hint;
    els.briefChoices.append(button);
  }
  els.briefChoices.classList.remove('hidden');
}

async function initiate(kind) {
  const brief = els.briefInput.value.trim();
  if (brief.length < 8) {
    els.initiate.classList.add('shake');
    setTimeout(() => els.initiate.classList.remove('shake'), 400);
    els.briefInput.focus();
    return;
  }

  els.initiate.disabled = true;
  renderChoices(null);
  resetStageState();
  clearConsole();
  appendLine({ ts: Date.now(), level: 'head', agent: 'jarvis', text: 'Directive received. Spinning up the division.' });
  setRunning(true);
  els.briefPanel.classList.add('hidden');
  els.missionBar.classList.remove('hidden');
  els.missionTitle.textContent = 'Analysing directive…';
  els.missionBrief.textContent = brief;
  els.missionKind.textContent = 'INTAKE';

  try {
    const payload = { brief, speed: state.speed };
    if (kind) payload.kind = kind;
    const data = await api('/api/missions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    // The division will not guess: an unrecognised directive stops here and asks.
    if (data.needsClarification) {
      setRunning(false);
      els.initiate.disabled = false;
      els.briefPanel.classList.remove('hidden');
      els.missionBar.classList.add('hidden');
      appendLine({ ts: Date.now(), level: 'warn', agent: 'jarvis', text: 'Directive too vague to build. Pick a shape — the same words are reused.' });
      renderChoices(data.options);
      return;
    }

    applyMission(data.mission);
    applyMission({ ...data.mission, status: 'running' });
    setRunning(true);
    connect(data.id);
    loadArchive();
  } catch (error) {
    setRunning(false);
    appendLine({ ts: Date.now(), level: 'warn', agent: 'jarvis', text: 'UPLINK FAILURE :: ' + error.message });
    els.briefPanel.classList.remove('hidden');
  }
}

async function loadArchive() {
  try {
    const { missions } = await api('/api/missions');
    state.archive = missions;
    els.chipMissions.textContent = String(missions.length).padStart(2, '0');
    els.archive.textContent = '';
    if (!missions.length) {
      const row = document.createElement('li');
      row.className = 'empty-row';
      row.textContent = 'No missions archived.';
      els.archive.append(row);
      return;
    }
    for (const mission of missions) {
      const row = document.createElement('li');
      const top = document.createElement('div');
      top.className = 'arch-top';
      const title = document.createElement('span');
      title.className = 'arch-title';
      title.textContent = mission.title || mission.id;
      const badge = document.createElement('span');
      badge.className = 'arch-status ' + (mission.verified ? 'ok' : 'bad');
      badge.textContent = mission.verified ? 'VERIFIED' : 'UNVERIFIED';
      top.append(title, badge);

      if (mission.hasPage) {
        // Open the build straight from the archive — no need to load the mission first.
        const open = document.createElement('a');
        open.className = 'arch-open';
        open.href = '/missions/' + encodeURIComponent(mission.id) + '/';
        open.target = '_blank';
        open.rel = 'noopener';
        open.textContent = 'OPEN';
        open.setAttribute('aria-label', 'Open ' + (mission.title || mission.id));
        open.addEventListener('click', (event) => event.stopPropagation());
        top.append(open);
      }

      const meta = document.createElement('div');
      meta.className = 'arch-meta';
      meta.textContent = [mission.kind, (mission.stats?.files || 0) + ' files', timeAgo(mission.createdAt), mission.id].join(' · ');

      row.append(top, meta);
      row.addEventListener('click', () => openArchive(mission.id));
      els.archive.append(row);
    }
  } catch {
    /* archive is optional */
  }
}

async function openArchive(id) {
  if (state.stream) {
    state.stream.close();
    state.stream = null;
  }
  setRunning(false);
  try {
    const data = await api('/api/missions/' + id);
    closeViewer();
    clearConsole();
    applyMission(data.mission);
    els.missionBar.classList.remove('hidden');
    els.briefPanel.classList.add('hidden');
    els.missionTag.textContent = 'ARCHIVED';
    els.missionTag.className = 'tag';
    els.console.classList.add('flush');
    (data.events || []).forEach((event) => {
      if (event.type === 'log') appendLine(event);
      if (event.type === 'terminal') appendLine({ ts: event.ts, agent: 'sentry', level: 'term', text: '⟩ ' + event.command + ' :: ' + event.status });
    });
    if (!(data.events || []).length) {
      appendLine({ ts: Date.now(), level: 'dim', agent: 'jarvis', text: 'Archived mission. Replay log unavailable, artifacts intact.' });
    }
    setTimeout(() => els.console.classList.remove('flush'), 60);
    els.console.scrollTop = els.console.scrollHeight;
  } catch (error) {
    els.console.textContent = '';
    appendLine({ ts: Date.now(), level: 'warn', agent: 'jarvis', text: 'Could not load archive: ' + error.message });
  }
}

/* -------------------------------------------------------------------- wiring */

function newDirective() {
  if (state.stream) {
    state.stream.close();
    state.stream = null;
  }
  setRunning(false);
  resetStageState();
  clearConsole();
  els.console.innerHTML = '<div class="console-idle"><span class="crosshair">⌖</span>No active transmission. Issue a directive to open the channel.</div>';
  els.missionBar.classList.add('hidden');
  els.briefPanel.classList.remove('hidden');
  els.briefInput.value = '';
  els.briefInput.focus();
  els.missionTag.textContent = 'NO MISSION';
  els.missionTag.className = 'tag';
}

function switchTab(tab) {
  $$('.tab', els.tabs).forEach((button) => button.classList.toggle('active', button.dataset.tab === tab));
  els.paneFiles.classList.toggle('hidden', tab !== 'files');
  els.paneArchive.classList.toggle('hidden', tab !== 'archive');
}

let installPrompt = null;

function registerAppShell() {
  if (!('serviceWorker' in navigator)) return;
  const secure =
    location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!secure) return;
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
    /* installability is optional; the app runs fine without it */
  });
}

function setupInstall() {
  const button = els.install;
  const installed =
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  if (installed) {
    document.body.classList.add('standalone');
    if (button) button.remove();
    return;
  }
  if (!button) return;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    button.classList.remove('hidden');
  });

  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try {
      await installPrompt.userChoice;
    } catch {
      /* the browser may dismiss the sheet */
    }
    installPrompt = null;
    button.classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    button.classList.add('hidden');
  });
}

function paintUpdateChip(label, tone, title) {
  if (!els.update) return;
  els.update.textContent = label;
  els.update.className = 'chip update-chip' + (tone ? ' ' + tone : '');
  if (title) els.update.title = title;
}

async function checkForUpdates() {
  if (!els.update || els.update.dataset.busy === '1') return;

  // Second click installs the update the first click found.
  if (els.update.dataset.mode === 'apply') {
    els.update.dataset.busy = '1';
    paintUpdateChip('INSTALLING…', '', 'Downloading the latest build');
    try {
      const result = await api('/api/update', { method: 'POST' });
      paintUpdateChip(
        'RESTART TO APPLY',
        'on',
        'Updated to ' + (result.shortSha || result.sha) + ' — ' + result.files + ' files written. Restart with Start NEXUS.command.',
      );
      els.update.dataset.mode = '';
    } catch (error) {
      paintUpdateChip('UPDATE FAILED', 'on', error.message);
    } finally {
      els.update.dataset.busy = '';
    }
    return;
  }

  els.update.dataset.busy = '1';
  paintUpdateChip('CHECKING…', '', 'Contacting GitHub');
  try {
    const status = await api('/api/update');
    state.update = status;
    if (status.state === 'unlinked') {
      paintUpdateChip('CONNECT GITHUB', 'on', status.message);
      openUpdatePanel(status.message);
    } else if (status.state === 'behind') {
      paintUpdateChip('UPDATE READY', 'on', status.message + ' Click to install.');
      els.update.dataset.mode = 'apply';
    } else if (status.state === 'current') {
      paintUpdateChip('UP TO DATE', '', status.message || 'Running the latest commit.');
    } else {
      paintUpdateChip('CHECK FAILED', '', status.message || 'Could not check for updates.');
    }
  } catch (error) {
    paintUpdateChip('CHECK FAILED', '', error.message);
  } finally {
    els.update.dataset.busy = '';
  }
}

function openUpdatePanel(message) {
  if (!els.updatePanel) return;
  els.updatePanel.classList.remove('hidden');
  if (message) els.updateMsg.textContent = message;
  els.updateToken.focus();
}

function closeUpdatePanel() {
  if (!els.updatePanel) return;
  els.updatePanel.classList.add('hidden');
}

async function connectUpdateToken() {
  const token = els.updateToken.value.trim();
  if (!token) {
    els.updateMsg.textContent = 'Paste a token first.';
    els.updateToken.focus();
    return;
  }
  els.updateConnect.disabled = true;
  els.updateMsg.textContent = 'Checking the token with GitHub…';
  try {
    const result = await api('/api/update/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    els.updateToken.value = '';
    els.updateMsg.textContent = 'Connected · latest ' + result.sha;
    closeUpdatePanel();
    await checkForUpdates();
  } catch (error) {
    els.updateMsg.textContent = error.message;
  } finally {
    els.updateConnect.disabled = false;
  }
}

function buildUpdatePanel() {
  if (els.updatePanel) return;
  const panel = document.createElement('div');
  panel.className = 'update-panel hidden';
  panel.id = 'updatePanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Connect GitHub');

  const head = document.createElement('div');
  head.className = 'update-panel-head';
  const title = document.createElement('span');
  title.textContent = 'CONNECT GITHUB';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'update-panel-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', closeUpdatePanel);
  head.append(title, close);

  const note = document.createElement('p');
  note.className = 'update-panel-note';
  note.append(
    document.createTextNode('A fine-grained token with read access to '),
  );
  const repoName = document.createElement('b');
  repoName.textContent = 'tomtics/nexus-works';
  note.append(repoName, document.createTextNode('. It is stored on this machine only, never in the repo.'));

  const input = document.createElement('input');
  input.type = 'password';
  input.id = 'updateToken';
  input.className = 'update-panel-input';
  input.placeholder = 'github_pat_…';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      connectUpdateToken();
    }
  });

  const row = document.createElement('div');
  row.className = 'update-panel-row';
  const connect = document.createElement('button');
  connect.type = 'button';
  connect.className = 'cta';
  connect.textContent = 'CONNECT';
  connect.addEventListener('click', connectUpdateToken);
  const msg = document.createElement('span');
  msg.className = 'update-panel-msg';
  msg.id = 'updateMsg';
  row.append(connect, msg);

  const help = document.createElement('a');
  help.className = 'update-panel-help';
  help.href = 'https://github.com/settings/personal-access-tokens/new';
  help.target = '_blank';
  help.rel = 'noopener';
  help.textContent = 'Create a read-only token →';

  panel.append(head, note, input, row, help);
  document.body.append(panel);

  els.updatePanel = panel;
  els.updateToken = input;
  els.updateConnect = connect;
  els.updateMsg = msg;
}

function setupUpdate() {
  if (!els.update) return;
  buildUpdatePanel();
  els.update.addEventListener('click', checkForUpdates);
}

function bootScreen() {
  const dismiss = () => document.body.classList.remove('booting');
  document.addEventListener('click', dismiss, { once: true });
  document.addEventListener('keydown', dismiss, { once: true });
  setTimeout(dismiss, 3200);
}

async function init() {
  startClock();
  bootScreen();
  registerAppShell();
  setupInstall();
  setupUpdate();

  try {
    const company = await api('/api/company');
    state.agents = company.agents;
    state.stages = company.stages;
    buildRoster();
    buildOrbit();
    buildPipeline();
    for (const agent of state.agents) updateAgent(agent.id, 'standby', agent.tagline);
    els.chipAgents.textContent = String(state.agents.length).padStart(2, '0');
    els.coreGlyph.textContent = '◈';
  } catch (error) {
    els.stageSub.textContent = 'Could not reach the agent runtime: ' + error.message;
  }

  renderFiles();
  loadArchive();

  els.initiate.addEventListener('click', () => initiate());

  els.briefChoices.addEventListener('click', (event) => {
    const button = event.target.closest('[data-kind]');
    if (button) initiate(button.dataset.kind);
  });
  els.newMission.addEventListener('click', newDirective);
  els.viewerBack.addEventListener('click', closeViewer);
  els.viewerCopy.addEventListener('click', () => {
    if (state.viewing) copyText(els.viewerBody.textContent, els.viewerCopy);
  });

  els.examples.addEventListener('click', (event) => {
    const button = event.target.closest('[data-example]');
    if (!button) return;
    els.briefInput.value = button.dataset.example;
    els.briefInput.focus();
  });

  els.tempo.addEventListener('click', (event) => {
    const button = event.target.closest('[data-speed]');
    if (!button) return;
    state.speed = Number(button.dataset.speed);
    $$('button', els.tempo).forEach((other) => other.classList.toggle('active', other === button));
  });

  els.tabs.addEventListener('click', (event) => {
    const button = event.target.closest('.tab');
    if (button) switchTab(button.dataset.tab);
  });

  els.briefInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) initiate();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement !== els.briefInput) {
      event.preventDefault();
      els.briefInput.focus();
    }
  });

  // Launched from the app shortcut ("New directive"): jump straight to the brief.
  if (new URLSearchParams(location.search).has('directive')) {
    requestAnimationFrame(() => {
      els.briefInput.scrollIntoView({ block: 'center' });
      els.briefInput.focus();
    });
  }
}

init();
