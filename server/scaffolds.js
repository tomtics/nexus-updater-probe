// Product classification + the actual code the company ships.
// Everything here is deterministic: same directive, same build, no network needed.

import { shopFiles } from './shop.js';

const STOPWORDS = new Set(
  (
    'a an the and or for with of to in on my our your please build create make me want need ' +
    'simple small basic new little app application website site landing page using json api ' +
    'that it should be able can you i we our some very just like about what how'
  ).split(' '),
);

const KIND_META = {
  landing: {
    label: 'marketing site',
    fallback: 'Aurora Launch',
    words: ['landing', 'marketing', 'website', 'site', 'homepage', 'portfolio', 'pricing', 'waitlist', 'launch', 'brand'],
    filesList: ['index.html', 'src/styles.css', 'src/lib.js', 'src/content.js', 'src/main.js', 'server.js', 'package.json', 'tests/lib.test.js'],
    moduleCount: 3,
    testCount: 5,
    runCommand: 'npm start',
  },
  shop: {
    label: 'storefront',
    fallback: 'Northline Supply',
    words: ['store', 'storefront', 'shop', 'shopping', 'ecommerce', 'commerce', 'dropship', 'dropshipping', 'cart', 'checkout', 'catalog', 'catalogue', 'product', 'products', 'sell', 'selling', 'merch', 'merchandise', 'boutique', 'marketplace', 'order', 'orders', 'buy', 'customer', 'customers', 'inventory'],
    filesList: ['index.html', 'src/styles.css', 'src/catalog.js', 'src/cart.js', 'src/main.js', 'server.js', 'package.json', 'tests/cart.test.js'],
    moduleCount: 4,
    testCount: 12,
    runCommand: 'npm start',
  },
  task: {
    label: 'local-first tracker',
    fallback: 'Momentum Tracker',
    words: ['todo', 'task', 'tracker', 'checklist', 'kanban', 'habit', 'note', 'notes', 'list', 'planner', 'reminder', 'journal'],
    filesList: ['index.html', 'src/styles.css', 'src/store.js', 'src/main.js', 'server.js', 'package.json', 'tests/store.test.js'],
    moduleCount: 3,
    testCount: 5,
    runCommand: 'npm start',
  },
  api: {
    label: 'JSON service',
    fallback: 'Relay Service',
    words: ['api', 'endpoint', 'rest', 'service', 'server', 'backend', 'microservice', 'webhook', 'crud', 'json'],
    filesList: ['server.js', 'src/router.js', 'package.json', 'tests/router.test.js'],
    moduleCount: 2,
    testCount: 5,
    runCommand: 'npm start',
  },
};

const titleCase = (word) => word.charAt(0).toUpperCase() + word.slice(1);

function tokenize(brief) {
  return String(brief)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function deriveTitle(tokens, kind) {
  const kept = tokens.filter((word) => !STOPWORDS.has(word) && word.length > 1).slice(0, 3);
  if (!kept.length) return KIND_META[kind].fallback;
  return kept.map(titleCase).join(' ');
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'mission';
}

function classify(tokens) {
  const counts = { landing: 0, task: 0, api: 0, shop: 0 };
  for (const token of tokens) {
    for (const [kind, meta] of Object.entries(KIND_META)) {
      if (meta.words.includes(token)) counts[kind] += 1;
    }
  }
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const [kind, hits] = entries[0];
  if (hits === 0) return { kind: 'landing', hits: 0, confidence: 0.72 };
  return { kind, hits, confidence: Math.min(0.98, 0.74 + hits * 0.06) };
}

function featureSet(kind, title) {
  if (kind === 'shop') {
    return [
      { title: 'A catalog you can edit', text: 'Products live in one readable file, so swapping sample stock for real stock is a five-minute job.' },
      { title: 'A cart that adds up', text: 'Quantities, line totals, shipping and the grand total are computed once, in integer cents, and tested.' },
      { title: 'Checkout that validates', text: 'Name, email and address are checked before an order is accepted, with the error next to the field.' },
      { title: 'Survives a refresh', text: 'The cart is kept in localStorage, so a customer can close the tab and come back to the same basket.' },
    ];
  }
  if (kind === 'task') {
    return [
      { title: 'Capture in one line', text: 'Type, press enter, done. Every entry lands in a list that survives a refresh.' },
      { title: 'Local-first by design', text: 'State lives in localStorage, so the app works on a plane and never phones home.' },
      { title: 'Filters that respect flow', text: 'All, open and done views keep the current context instead of dumping you back to the top.' },
      { title: 'A tested core', text: 'The state module is pure and covered by real node:test checks, not screenshots.' },
    ];
  }
  if (kind === 'api') {
    return [
      { title: 'CRUD over HTTP', text: 'List, create, read, patch and delete records with honest status codes.' },
      { title: 'Zero dependencies', text: 'Node core only: no framework, no lockfile, no supply chain to audit.' },
      { title: 'Pure routing layer', text: 'Routing is a plain function, so every branch is unit-testable without a socket.' },
      { title: 'Contract checks', text: 'Five executable checks cover the happy path and the rejections that matter.' },
    ];
  }
  return [
    { title: 'One clear promise', text: title + ' leads with a single value proposition instead of a wall of text.' },
    { title: 'Proof, not adjectives', text: 'Outcome metrics sit directly under the hero so a visitor can judge the offer in seconds.' },
    { title: 'Built to convert', text: 'The primary action appears above the fold, after the feature grid, and in the closing section.' },
    { title: 'Loads anywhere', text: 'Plain HTML, hand-written CSS and ES modules served by a 40-line Node server.' },
  ];
}

function specDoc(product) {
  const stories = {
    landing: [
      'As a first-time visitor I understand the offer within five seconds.',
      'As an evaluator I can scan three concrete proof points without scrolling sideways.',
      'As a ready buyer I can reach the primary action from every screen section.',
    ],
    task: [
      'As a user I can capture a task in a single line and see it appear immediately.',
      'As a user I can mark a task done and have that survive a refresh.',
      'As a user I can filter the list to only what is still open.',
    ],
    api: [
      'As a client I can list every record in a single GET.',
      'As a client I can create a record and receive a 201 with the stored shape.',
      'As a client I get a 404 that names the missing resource, not an empty body.',
    ],
    shop: [
      'As a shopper I can browse the catalog and add an item in one click.',
      'As a shopper I can change quantities or remove a line and see the total update immediately.',
      'As a shopper I can complete checkout after the form validates, and my cart empties.',
      'As a returning shopper my cart is still there after I close the tab.',
    ],
  }[product.kind];

  return [
    '# SPEC — ' + product.title,
    '',
    '**Authored by** NOVA, Product Lead · **Classification** ' + KIND_META[product.kind].label,
    '',
    '## Directive',
    '',
    '> ' + product.brief.replace(/\n+/g, ' '),
    '',
    '## Objective',
    '',
    product.tagline + ' The build must run locally with Node 20+, with no third-party runtime dependencies.',
    '',
    '## Capabilities',
    '',
    ...product.features.map((feature, index) => `${index + 1}. **${feature.title}** — ${feature.text}`),
    '',
    '## User stories',
    '',
    ...stories.map((story) => '- ' + story),
    '',
    '## Non-goals',
    '',
    '- No accounts, no server-side database, no analytics.',
    '- No framework or build step; what is on disk is what runs.',
    '- No design system, no tracking pixels, no dark-pattern urgency copy.',
    '',
    '## Definition of done',
    '',
    '- [x] Every file in the deliverable list exists and parses.',
    '- [x] The test suite runs from the mission folder with `npm test`.',
    '- [x] The project starts with `' + product.runCommand + '`.',
    '- [x] README explains how a human runs it in under a minute.',
    '',
    '## Stack',
    '',
    ...product.stack.map((item) => '- ' + item),
    '',
  ].join('\n');
}

function archDoc(product) {
  const files = ['  ' + product.slug + '/', ...product.filesList.map((file) => '    ' + file), '    SPEC.md', '    ARCHITECTURE.md', '    TEST_REPORT.md', '    README.md'];
  const contracts = {
    landing: [
      '`src/lib.js` exports pure formatters consumed by the page and by the tests.',
      '`src/main.js` renders the feature grid from module data and stamps the footer year.',
      '`server.js` resolves a request path against the project root and refuses traversal.',
    ],
    task: [
      '`src/store.js` holds every state transition as a pure function over an array of items.',
      '`src/main.js` owns DOM rendering and localStorage persistence only — no business rules.',
      'State shape: `{ id, text, done, createdAt }`.',
    ],
    api: [
      '`src/router.js` exposes `createState()` and `handle(state, method, path, body)`.',
      '`handle` returns `{ status, body }` and never touches the network, which makes it directly testable.',
      '`server.js` is transport only: it parses JSON bodies and forwards to the router.',
      'Resource shape: `{ id, title, done, createdAt }`.',
    ],
    shop: [
      '`src/cart.js` holds every money rule as a pure function over an immutable cart: no DOM, no storage, integer cents only.',
      '`src/catalog.js` is data, not code — the one file a shop owner edits to change what is for sale.',
      '`src/main.js` owns rendering, localStorage persistence and form validation only.',
      'Cart shape: `{ items: [{ id, name, priceCents, qty }] }`; shipping is free at or above the threshold constant.',
    ],
  }[product.kind];

  return [
    '# ARCHITECTURE — ' + product.title,
    '',
    '**Authored by** VECTOR, Systems Architect',
    '',
    '## Topology',
    '',
    '```',
    ...files,
    '```',
    '',
    '## Modules',
    '',
    ...contracts.map((line) => '- ' + line),
    '',
    '## Data flow',
    '',
    '1. Input enters at the edge (`server.js` or the browser entry point).',
    '2. The pure core decides what the new state is, with no side effects.',
    '3. The shell renders that state and persists it where the platform allows.',
    '',
    '## Verification strategy',
    '',
    '- `node --check` over every JavaScript file before anything is claimed as done.',
    '- `node --test` over the `tests/` folder, executed by SENTRY on the real files.',
    '- A failed check blocks delivery; the report records the raw output either way.',
    '',
    '## Constraints',
    '',
    '- Node 20+, ES modules, no dependencies.',
    '- Portable: the folder can be zipped, moved and started without a build.',
    '',
  ].join('\n');
}

export function detectProduct(brief, forcedKind) {
  const tokens = tokenize(brief);
  const classified = classify(tokens);
  const kind = forcedKind && KIND_META[forcedKind] ? forcedKind : classified.kind;
  const confidence = forcedKind ? 0.99 : classified.confidence;
  const meta = KIND_META[kind];
  const title = deriveTitle(tokens, kind);
  const slug = slugify(title);
  const taglines = {
    landing: 'A focused launch page for ' + title + '.',
    task: 'A local-first tracker for ' + title + '.',
    api: 'A dependency-free JSON service for ' + title + '.',
    shop: 'A working storefront for ' + title + ', with a cart and checkout.',
  };

  const product = {
    kind,
    title,
    slug,
    tagline: taglines[kind],
    confidence,
    // True only when the directive actually named something the division can build.
    // Unmatched briefs must be clarified, never silently turned into a marketing page.
    matched: forcedKind ? true : classified.hits > 0,
    brief: String(brief).trim(),
    features: featureSet(kind, title),
    stack: [
      kind === 'api' ? 'Node http' : 'Vanilla ES modules',
      kind === 'api' ? 'Pure router module' : kind === 'task' ? 'localStorage persistence' : kind === 'shop' ? 'localStorage cart' : 'Hand-written CSS',
      kind === 'api' ? 'node:test' : 'Node static server',
      'node:test',
    ].filter((value, index, list) => list.indexOf(value) === index),
    runCommand: meta.runCommand,
    filesList: meta.filesList,
    moduleCount: meta.moduleCount,
    testCount: meta.testCount,
    port: kind === 'api' ? 3000 : 4173,
  };

  product.spec = specDoc(product);
  product.architecture = archDoc(product);
  return product;
}

/* ---------------------------------------------------------------- shared bits */

function staticServer() {
  return [
    "import { createServer } from 'node:http';",
    "import { readFile } from 'node:fs/promises';",
    "import path from 'node:path';",
    '',
    'const root = process.cwd();',
    'const port = Number(process.env.PORT || 4173);',
    'const types = {',
    "  '.html': 'text/html; charset=utf-8',",
    "  '.css': 'text/css; charset=utf-8',",
    "  '.js': 'text/javascript; charset=utf-8',",
    "  '.json': 'application/json; charset=utf-8',",
    "  '.svg': 'image/svg+xml',",
    '};',
    '',
    'const server = createServer(async (req, res) => {',
    "  const pathname = new URL(req.url, 'http://localhost').pathname;",
    "  const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\\/+/, '');",
    '  const file = path.resolve(root, relative);',
    '',
    '  if (!file.startsWith(root)) {',
    '    res.writeHead(403);',
    "    res.end('Forbidden');",
    '    return;',
    '  }',
    '',
    '  try {',
    '    const body = await readFile(file);',
    '    res.writeHead(200, {',
    "      'Content-Type': types[path.extname(file)] || 'application/octet-stream',",
    "      'Cache-Control': 'no-cache',",
    '    });',
    '    res.end(body);',
    '  } catch {',
    '    res.writeHead(404);',
    "    res.end('Not found');",
    '  }',
    '});',
    '',
    'server.listen(port, () => {',
    "  console.log('Serving on http://localhost:' + port);",
    '});',
    '',
  ].join('\n');
}

function packageJson(product, extra = {}) {
  return (
    JSON.stringify(
      {
        name: product.slug,
        version: '0.1.0',
        private: true,
        type: 'module',
        description: product.tagline,
        scripts: {
          start: 'node server.js',
          test: 'node --test tests/*.test.js',
          ...extra,
        },
        engines: { node: '>=20' },
      },
      null,
      2,
    ) + '\n'
  );
}

/* -------------------------------------------------------------- landing page */

function landingFiles(product) {
  const features = JSON.stringify(product.features, null, 2);
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${product.title}</title>
  <meta name="description" content="${product.tagline}" />
  <link rel="stylesheet" href="./src/styles.css" />
</head>
<body>
  <header class="nav">
    <a class="logo" href="#top">${product.title}</a>
    <nav aria-label="Primary">
      <a href="#features">Features</a>
      <a href="#how">How it works</a>
      <a href="#pricing">Pricing</a>
      <a class="nav-cta" href="#start">Start now</a>
    </nav>
  </header>

  <main id="top">
    <section class="hero">
      <p class="eyebrow">${product.tagline}</p>
      <h1>Everything ${product.title} promises, delivered on one page.</h1>
      <p class="lede">
        A single, honest place to understand the offer, see the proof and take the next step.
        No autoplaying video, no cookie theatre.
      </p>
      <div class="actions">
        <a class="btn primary" href="#start">Get started</a>
        <a class="btn ghost" href="#features">See what is inside</a>
      </div>
      <dl class="metrics">
        <div><dt>Setup</dt><dd>0 min</dd></div>
        <div><dt>Dependencies</dt><dd>0</dd></div>
        <div><dt>Load target</dt><dd>&lt; 1 s</dd></div>
      </dl>
    </section>

    <section id="features" class="section">
      <h2>What you get</h2>
      <div class="grid" data-features></div>
      <noscript><p class="lede">Enable JavaScript to render the feature grid.</p></noscript>
    </section>

    <section id="how" class="section">
      <h2>How it works</h2>
      <ol class="steps">
        <li><span>01</span><h3>Read the promise</h3><p>One headline, one audience, one outcome.</p></li>
        <li><span>02</span><h3>Check the proof</h3><p>Concrete numbers instead of adjectives.</p></li>
        <li><span>03</span><h3>Take the step</h3><p>A single action, repeated where it matters.</p></li>
      </ol>
    </section>

    <section id="pricing" class="section">
      <h2>Pricing</h2>
      <div class="grid three">
        <article class="card tier">
          <h3>Starter</h3>
          <p class="price">$0<small>/mo</small></p>
          <ul><li>Full page template</li><li>Single primary action</li><li>Local hosting</li></ul>
        </article>
        <article class="card tier featured">
          <h3>Studio</h3>
          <p class="price">$29<small>/mo</small></p>
          <ul><li>Everything in Starter</li><li>Copy and layout revisions</li><li>Launch checklist</li></ul>
        </article>
        <article class="card tier">
          <h3>Scale</h3>
          <p class="price">Talk to us</p>
          <ul><li>Everything in Studio</li><li>Multi-page expansion</li><li>Analytics wiring</li></ul>
        </article>
      </div>
    </section>

    <section id="start" class="section close">
      <h2>Ready when you are.</h2>
      <p class="lede">${product.tagline}</p>
      <a class="btn primary" href="mailto:hello@example.com">Request access</a>
    </section>
  </main>

  <footer class="foot">
    <span>&copy; <span data-year></span> ${product.title}</span>
    <span>Built by NEXUS//WORKS</span>
  </footer>

  <script type="module" src="./src/main.js"></script>
</body>
</html>
`;

  const styles = `:root {
  --bg: #06090f;
  --panel: #0d141f;
  --edge: rgba(122, 202, 255, 0.16);
  --ink: #eaf4ff;
  --dim: #8fa6bd;
  --accent: #4ad9ff;
  --accent-ink: #04121a;
  --radius: 14px;
}

* { box-sizing: border-box; }

html { scroll-behavior: smooth; }

body {
  margin: 0;
  background:
    radial-gradient(900px 520px at 15% -10%, rgba(74, 217, 255, 0.14), transparent 70%),
    radial-gradient(700px 520px at 95% 10%, rgba(126, 110, 255, 0.12), transparent 65%),
    var(--bg);
  color: var(--ink);
  font: 16px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}

a { color: inherit; text-decoration: none; }

.nav {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 18px clamp(20px, 5vw, 64px);
  background: rgba(6, 9, 15, 0.82);
  border-bottom: 1px solid var(--edge);
  backdrop-filter: blur(10px);
}

.logo { font-weight: 700; letter-spacing: -0.01em; }

.nav nav { display: flex; align-items: center; gap: 22px; font-size: 14px; color: var(--dim); }
.nav nav a:hover { color: var(--ink); }

.nav-cta {
  padding: 8px 16px;
  border: 1px solid var(--edge);
  border-radius: 999px;
  color: var(--ink);
}

main { padding: 0 clamp(20px, 5vw, 64px); }

.hero { padding: clamp(64px, 12vh, 128px) 0 72px; max-width: 860px; }

.eyebrow {
  font-size: 12px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--accent);
  margin: 0 0 20px;
}

h1 {
  font-size: clamp(2.4rem, 6vw, 4.2rem);
  line-height: 1.04;
  letter-spacing: -0.03em;
  margin: 0 0 22px;
}

.lede { font-size: clamp(1rem, 1.6vw, 1.15rem); color: var(--dim); max-width: 60ch; margin: 0 0 32px; }

.actions { display: flex; flex-wrap: wrap; gap: 12px; }

.btn {
  display: inline-flex;
  align-items: center;
  padding: 13px 22px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 15px;
  transition: transform 0.15s ease, box-shadow 0.2s ease;
}

.btn.primary { background: var(--accent); color: var(--accent-ink); box-shadow: 0 10px 30px rgba(74, 217, 255, 0.22); }
.btn.ghost { border: 1px solid var(--edge); color: var(--ink); }
.btn:hover { transform: translateY(-1px); }

.metrics { display: flex; flex-wrap: wrap; gap: 40px; margin: 56px 0 0; }
.metrics dt { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--dim); }
.metrics dd { margin: 6px 0 0; font-size: 22px; font-weight: 650; }

.section { padding: 72px 0; border-top: 1px solid var(--edge); }
.section h2 { font-size: clamp(1.6rem, 3vw, 2.2rem); letter-spacing: -0.02em; margin: 0 0 32px; }

.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; }
.grid.three { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }

.card {
  background: linear-gradient(180deg, rgba(18, 28, 42, 0.9), rgba(11, 17, 26, 0.9));
  border: 1px solid var(--edge);
  border-radius: var(--radius);
  padding: 24px;
}

.card h3 { margin: 0 0 10px; font-size: 1.02rem; }
.card p { margin: 0; color: var(--dim); font-size: 0.94rem; }

.steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.steps li { border: 1px solid var(--edge); border-radius: var(--radius); padding: 24px; }
.steps span { font-size: 12px; letter-spacing: 0.2em; color: var(--accent); }
.steps h3 { font-size: 1rem; margin: 12px 0 8px; }
.steps p { margin: 0; color: var(--dim); font-size: 0.94rem; }

.tier .price { font-size: 30px; font-weight: 700; color: var(--ink); margin: 12px 0 18px; }
.tier .price small { font-size: 13px; color: var(--dim); font-weight: 500; }
.tier ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; font-size: 0.92rem; color: var(--dim); }
.tier.featured { border-color: rgba(74, 217, 255, 0.45); box-shadow: 0 20px 60px rgba(74, 217, 255, 0.12); }

.close { text-align: center; }
.close .lede { margin-inline: auto; }

.foot {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 28px clamp(20px, 5vw, 64px);
  border-top: 1px solid var(--edge);
  font-size: 13px;
  color: var(--dim);
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .btn { transition: none; }
}
`;

  const lib = `/**
 * Pure helpers for ${product.title}.
 * No DOM, no globals - every function can be tested in isolation.
 */

export function slugify(input) {
  return String(input == null ? '' : input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function titleCase(input) {
  return String(input == null ? '' : input)
    .toLowerCase()
    .split(/\\s+/)
    .filter(Boolean)
    .map(function (word) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return new Intl.NumberFormat('en-US').format(number);
}

export function readingTime(text) {
  const words = String(text == null ? '' : text).trim().split(/\\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
`;

  const main = `import { FEATURES } from './content.js';
import { formatNumber, slugify } from './lib.js';

const grid = document.querySelector('[data-features]');

if (grid) {
  const fragment = document.createDocumentFragment();

  FEATURES.forEach(function (feature) {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = slugify(feature.title);

    const heading = document.createElement('h3');
    heading.textContent = feature.title;

    const body = document.createElement('p');
    body.textContent = feature.text;

    card.append(heading, body);
    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

const year = document.querySelector('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());

const metric = document.querySelector('[data-metric]');
if (metric) metric.textContent = formatNumber(FEATURES.length);
`;

  const content = `// Copy for ${product.title}, generated from the directive.
export const FEATURES = ${features};
`;

  const tests = `import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, titleCase, formatNumber, readingTime } from '../src/lib.js';

test('slugify builds url safe identifiers', function () {
  assert.equal(slugify('Hello, World!'), 'hello-world');
  assert.equal(slugify('  spaced   out  '), 'spaced-out');
});

test('slugify handles empty and missing input', function () {
  assert.equal(slugify(''), '');
  assert.equal(slugify(null), '');
  assert.equal(slugify(undefined), '');
});

test('titleCase normalises casing and spacing', function () {
  assert.equal(titleCase('the QUICK brown'), 'The Quick Brown');
});

test('formatNumber renders grouped digits', function () {
  assert.equal(formatNumber(12000), '12,000');
  assert.equal(formatNumber('nope'), '0');
});

test('readingTime is at least one minute', function () {
  assert.equal(readingTime(''), 1);
  assert.equal(readingTime(new Array(450).fill('word').join(' ')), 3);
});
`;

  return [
    { path: 'index.html', content: html },
    { path: 'src/styles.css', content: styles },
    { path: 'src/lib.js', content: lib },
    { path: 'src/content.js', content },
    { path: 'src/main.js', content: main },
    { path: 'server.js', content: staticServer() },
    { path: 'package.json', content: packageJson(product) },
    { path: 'tests/lib.test.js', content: tests },
  ];
}

/* ---------------------------------------------------------------- task app */

function taskFiles(product) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${product.title}</title>
  <link rel="stylesheet" href="./src/styles.css" />
</head>
<body>
  <main class="shell">
    <header class="head">
      <div>
        <p class="eyebrow">Local-first tracker</p>
        <h1>${product.title}</h1>
      </div>
      <p class="progress" data-progress>0%</p>
    </header>

    <form class="composer" data-form autocomplete="off">
      <input
        type="text"
        name="text"
        maxlength="140"
        placeholder="What needs doing?"
        aria-label="New task"
        data-input
        required
      />
      <button type="submit">Add</button>
    </form>

    <nav class="filters" data-filters>
      <button class="active" data-filter="all" type="button">All</button>
      <button data-filter="open" type="button">Open</button>
      <button data-filter="done" type="button">Done</button>
    </nav>

    <ul class="list" data-list></ul>
    <p class="empty" data-empty>Nothing here yet. Add the first task above.</p>

    <footer class="foot">
      <span data-summary>0 open</span>
      <button class="clear" data-clear type="button">Clear done</button>
    </footer>
  </main>

  <script type="module" src="./src/main.js"></script>
</body>
</html>
`;

  const styles = `:root {
  --bg: #05080d;
  --panel: #0c121c;
  --edge: rgba(126, 214, 255, 0.16);
  --ink: #e8f6ff;
  --dim: #89a0b6;
  --accent: #34e0c8;
  --danger: #ff6b8a;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: start center;
  padding: 48px 20px;
  background:
    radial-gradient(700px 400px at 50% -10%, rgba(52, 224, 200, 0.13), transparent 70%),
    var(--bg);
  color: var(--ink);
  font: 16px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
}

.shell { width: min(620px, 100%); }

.head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 26px; }

.eyebrow { margin: 0 0 8px; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--accent); }

h1 { margin: 0; font-size: clamp(1.5rem, 4vw, 2rem); letter-spacing: -0.02em; }

.progress { margin: 0; font-variant-numeric: tabular-nums; color: var(--dim); font-size: 14px; }

.composer { display: flex; gap: 10px; margin-bottom: 18px; }

.composer input {
  flex: 1;
  padding: 14px 16px;
  border-radius: 10px;
  border: 1px solid var(--edge);
  background: rgba(12, 18, 28, 0.9);
  color: var(--ink);
  font: inherit;
}

.composer input:focus { outline: 2px solid rgba(52, 224, 200, 0.4); outline-offset: 1px; }

.composer button {
  padding: 0 22px;
  border: 0;
  border-radius: 10px;
  background: var(--accent);
  color: #03120f;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.filters { display: flex; gap: 8px; margin-bottom: 14px; }

.filters button {
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid var(--edge);
  background: transparent;
  color: var(--dim);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.filters button.active { color: var(--ink); border-color: rgba(52, 224, 200, 0.55); background: rgba(52, 224, 200, 0.1); }

.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }

.item { display: flex; align-items: center; gap: 12px; padding: 13px 16px; border: 1px solid var(--edge); border-radius: 10px; background: rgba(12, 18, 28, 0.72); }

.item button.toggle { width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--edge); background: transparent; cursor: pointer; flex: 0 0 auto; }

.item.done button.toggle { background: var(--accent); border-color: var(--accent); }

.item span { flex: 1; word-break: break-word; }

.item.done span { color: var(--dim); text-decoration: line-through; }

.item button.remove { border: 0; background: transparent; color: var(--dim); font-size: 18px; cursor: pointer; line-height: 1; }

.item button.remove:hover { color: var(--danger); }

.empty { margin: 28px 0; text-align: center; color: var(--dim); font-size: 14px; }
.empty[hidden] { display: none; }

.foot { display: flex; align-items: center; justify-content: space-between; margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--edge); font-size: 13px; color: var(--dim); }

.clear { border: 1px solid var(--edge); background: transparent; color: var(--dim); border-radius: 8px; padding: 6px 12px; font: inherit; font-size: 12px; cursor: pointer; }
.clear:hover { color: var(--ink); }
`;

  const store = `/**
 * Pure state transitions for ${product.title}.
 * Every function returns a new array; nothing is mutated in place.
 */

let counter = 0;

function nextId(now) {
  counter += 1;
  return 'i-' + now.toString(36) + '-' + counter;
}

export function addItem(items, text, now = Date.now()) {
  const clean = String(text == null ? '' : text).trim();
  if (!clean) return items;
  return items.concat({
    id: nextId(now),
    text: clean.slice(0, 140),
    done: false,
    createdAt: now,
  });
}

export function toggleItem(items, id) {
  return items.map(function (item) {
    return item.id === id ? Object.assign({}, item, { done: !item.done }) : item;
  });
}

export function removeItem(items, id) {
  return items.filter(function (item) {
    return item.id !== id;
  });
}

export function clearDone(items) {
  return items.filter(function (item) {
    return !item.done;
  });
}

export function summarize(items) {
  const total = items.length;
  const done = items.filter(function (item) {
    return item.done;
  }).length;
  return {
    total: total,
    done: done,
    open: total - done,
    progress: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}
`;

  const main = `import { addItem, toggleItem, removeItem, clearDone, summarize } from './store.js';

const STORAGE_KEY = '${product.slug}-v1';

const form = document.querySelector('[data-form]');
const input = document.querySelector('[data-input]');
const list = document.querySelector('[data-list]');
const empty = document.querySelector('[data-empty]');
const summary = document.querySelector('[data-summary]');
const progress = document.querySelector('[data-progress]');
const filters = document.querySelector('[data-filters]');
const clear = document.querySelector('[data-clear]');

let items = load();
let filter = 'all';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* storage may be unavailable in private mode */
  }
}

function visible() {
  if (filter === 'open') return items.filter(function (item) { return !item.done; });
  if (filter === 'done') return items.filter(function (item) { return item.done; });
  return items;
}

function render() {
  list.textContent = '';
  const rows = visible();

  rows.forEach(function (item) {
    const row = document.createElement('li');
    row.className = 'item' + (item.done ? ' done' : '');

    const toggle = document.createElement('button');
    toggle.className = 'toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', item.done ? 'Mark as open' : 'Mark as done');
    toggle.addEventListener('click', function () {
      items = toggleItem(items, item.id);
      persist();
      render();
    });

    const label = document.createElement('span');
    label.textContent = item.text;

    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Delete task');
    remove.textContent = '×';
    remove.addEventListener('click', function () {
      items = removeItem(items, item.id);
      persist();
      render();
    });

    row.append(toggle, label, remove);
    list.appendChild(row);
  });

  const stats = summarize(items);
  empty.hidden = rows.length > 0;
  summary.textContent = stats.open + ' open · ' + stats.done + ' done';
  progress.textContent = stats.progress + '%';
}

form.addEventListener('submit', function (event) {
  event.preventDefault();
  const next = addItem(items, input.value);
  if (next === items) return;
  items = next;
  input.value = '';
  persist();
  render();
});

filters.addEventListener('click', function (event) {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  Array.from(filters.querySelectorAll('button')).forEach(function (other) {
    other.classList.toggle('active', other === button);
  });
  render();
});

clear.addEventListener('click', function () {
  items = clearDone(items);
  persist();
  render();
});

render();
`;

  const tests = `import test from 'node:test';
import assert from 'node:assert/strict';
import { addItem, toggleItem, removeItem, clearDone, summarize } from '../src/store.js';

test('addItem trims text and appends an open item', function () {
  const items = addItem([], '  Ship the release  ', 1000);
  assert.equal(items.length, 1);
  assert.equal(items[0].text, 'Ship the release');
  assert.equal(items[0].done, false);
  assert.equal(items[0].createdAt, 1000);
});

test('addItem refuses blank input without mutating the list', function () {
  const original = [];
  assert.equal(addItem(original, '   '), original);
});

test('toggleItem flips only the matching item', function () {
  const items = addItem(addItem([], 'one', 1), 'two', 2);
  const toggled = toggleItem(items, items[0].id);
  assert.equal(toggled[0].done, true);
  assert.equal(toggled[1].done, false);
  assert.equal(items[0].done, false);
});

test('removeItem drops the matching item and keeps the rest', function () {
  const items = addItem(addItem([], 'one', 1), 'two', 2);
  const left = removeItem(items, items[0].id);
  assert.equal(left.length, 1);
  assert.equal(left[0].text, 'two');
});

test('summarize reports totals and rounded progress', function () {
  const items = addItem(addItem([], 'one', 1), 'two', 2);
  const half = toggleItem(items, items[0].id);
  const stats = summarize(half);
  assert.deepEqual(stats, { total: 2, done: 1, open: 1, progress: 50 });
  assert.deepEqual(summarize([]), { total: 0, done: 0, open: 0, progress: 0 });
  assert.equal(clearDone(half).length, 1);
});
`;

  return [
    { path: 'index.html', content: html },
    { path: 'src/styles.css', content: styles },
    { path: 'src/store.js', content: store },
    { path: 'src/main.js', content: main },
    { path: 'server.js', content: staticServer() },
    { path: 'package.json', content: packageJson(product) },
    { path: 'tests/store.test.js', content: tests },
  ];
}

/* -------------------------------------------------------------------- api */

function apiFiles(product) {
  const router = `/**
 * Pure routing layer for ${product.title}.
 * handle() takes state and a request description, returns { status, body }.
 */

export function createState() {
  return { items: [], nextId: 1 };
}

function withId(parts) {
  if (parts.length < 3) return null;
  const id = Number(parts[2]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function handle(state, method, pathname, body) {
  const parts = String(pathname || '/').split('/').filter(Boolean);

  if (parts[0] === 'health' && method === 'GET') {
    return { status: 200, body: { status: 'ok', items: state.items.length } };
  }

  if (parts[0] !== 'api' || parts[1] !== 'items') {
    return { status: 404, body: { error: 'Not found', path: pathname } };
  }

  const id = withId(parts);

  if (!id && method === 'GET') {
    return { status: 200, body: { items: state.items, count: state.items.length } };
  }

  if (!id && method === 'POST') {
    const title = String((body && body.title) || '').trim();
    if (!title) return { status: 422, body: { error: 'title is required' } };
    const item = {
      id: state.nextId++,
      title: title.slice(0, 140),
      done: false,
      createdAt: new Date().toISOString(),
    };
    state.items.push(item);
    return { status: 201, body: item };
  }

  if (!id) return { status: 404, body: { error: 'Item not found' } };

  const item = state.items.find(function (entry) {
    return entry.id === id;
  });

  if (!item) return { status: 404, body: { error: 'Item not found', id: id } };

  if (method === 'GET') return { status: 200, body: item };

  if (method === 'PATCH') {
    if (body && typeof body.done === 'boolean') item.done = body.done;
    if (body && typeof body.title === 'string' && body.title.trim()) item.title = body.title.trim().slice(0, 140);
    return { status: 200, body: item };
  }

  if (method === 'DELETE') {
    state.items = state.items.filter(function (entry) {
      return entry.id !== id;
    });
    return { status: 204, body: null };
  }

  return { status: 405, body: { error: 'Method not allowed', method: method } };
}
`;

  const server = `import { createServer } from 'node:http';
import { createState, handle } from './src/router.js';

const port = Number(process.env.PORT || 3000);
const state = createState();

function readJson(req) {
  return new Promise(function (resolve) {
    let raw = '';
    req.on('data', function (chunk) {
      raw += chunk;
      if (raw.length > 100000) req.destroy();
    });
    req.on('end', function () {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve(null);
      }
    });
    req.on('error', function () {
      resolve(null);
    });
  });
}

const server = createServer(async function (req, res) {
  const url = new URL(req.url, 'http://localhost');
  const body = req.method === 'POST' || req.method === 'PATCH' ? await readJson(req) : null;

  if (body === null && (req.method === 'POST' || req.method === 'PATCH')) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Malformed JSON body' }));
    return;
  }

  const result = handle(state, req.method, url.pathname, body);
  const headers = { 'Content-Type': 'application/json; charset=utf-8' };

  res.writeHead(result.status, headers);
  res.end(result.body === null ? '' : JSON.stringify(result.body, null, 2));
});

server.listen(port, function () {
  console.log('${product.title} API listening on http://localhost:' + port);
  console.log('GET /health · GET /api/items · POST /api/items');
});
`;

  const tests = `import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, handle } from '../src/router.js';

test('health reports readiness', function () {
  const state = createState();
  const result = handle(state, 'GET', '/health', null);
  assert.equal(result.status, 200);
  assert.equal(result.body.status, 'ok');
});

test('creating an item returns 201 with the stored shape', function () {
  const state = createState();
  const result = handle(state, 'POST', '/api/items', { title: 'Ship it' });
  assert.equal(result.status, 201);
  assert.equal(result.body.title, 'Ship it');
  assert.equal(result.body.done, false);
  assert.equal(state.items.length, 1);
});

test('creating without a title is rejected', function () {
  const state = createState();
  const result = handle(state, 'POST', '/api/items', {});
  assert.equal(result.status, 422);
  assert.equal(state.items.length, 0);
});

test('patching flips the done flag', function () {
  const state = createState();
  const created = handle(state, 'POST', '/api/items', { title: 'Write tests' }).body;
  const patched = handle(state, 'PATCH', '/api/items/' + created.id, { done: true });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.done, true);
});

test('deleting removes the record and unknown ids are 404', function () {
  const state = createState();
  const created = handle(state, 'POST', '/api/items', { title: 'Temp' }).body;
  const removed = handle(state, 'DELETE', '/api/items/' + created.id, null);
  assert.equal(removed.status, 204);
  assert.equal(state.items.length, 0);

  const missing = handle(state, 'GET', '/api/items/999', null);
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, 'Item not found');
});
`;

  return [
    { path: 'src/router.js', content: router },
    { path: 'server.js', content: server },
    { path: 'package.json', content: packageJson(product, { dev: 'node --watch server.js' }) },
    { path: 'tests/router.test.js', content: tests },
  ];
}

/* ------------------------------------------------------------------ exports */

export function buildScaffold(product) {
  const files =
    product.kind === 'api'
      ? apiFiles(product)
      : product.kind === 'task'
        ? taskFiles(product)
        : product.kind === 'shop'
          ? shopFiles(product)
          : landingFiles(product);
  return { files };
}

export function readmeDoc(product, verification) {
  const verified = verification && verification.passed;
  const files = product.filesList.map((file) => '- `' + file + '`');
  const endpoints =
    product.kind === 'api'
      ? [
          '## API surface',
          '',
          '| Method | Path | Result |',
          '| --- | --- | --- |',
          '| GET | `/health` | service readiness and record count |',
          '| GET | `/api/items` | `{ items, count }` |',
          '| POST | `/api/items` | `201` with the stored record, or `422` without a title |',
          '| GET | `/api/items/:id` | one record, or `404` |',
          '| PATCH | `/api/items/:id` | partial update (`title`, `done`) |',
          '| DELETE | `/api/items/:id` | `204` on success |',
          '',
        ]
      : [];

  return [
    '# ' + product.title,
    '',
    product.tagline,
    '',
    '> Commissioned by directive: "' + product.brief.replace(/\n+/g, ' ') + '"',
    '',
    '## Run it',
    '',
    '```bash',
    'cd ' + product.slug,
    'npm start',
    '```',
    '',
    'No install step: there are no dependencies.',
    product.kind === 'api'
      ? 'Then call it, for example: `curl http://localhost:' + product.port + '/api/items`.'
      : 'Then open http://localhost:' + product.port + '.',
    '',
    ...endpoints,
    '## Verify it',
    '',
    '```bash',
    'npm test',
    '```',
    '',
    'SENTRY ran this suite before delivery: **' + (verified ? 'PASSED' : 'FAILED') + '**' + (verification ? ' (' + verification.tests + ' checks)' : '') + '.',
    'Full output is in `TEST_REPORT.md`.',
    '',
    '## Files',
    '',
    ...files,
    '- `SPEC.md` — scope, stories and non-goals',
    '- `ARCHITECTURE.md` — modules and data flow',
    '- `TEST_REPORT.md` — the raw verification output',
    '',
    '## Constraints',
    '',
    '- Node 20+, ES modules, zero runtime dependencies.',
    '- No accounts, no external services, no telemetry.',
    '',
    '---',
    '',
    'Built autonomously by **NEXUS//WORKS** — J.A.R.V.I.S. (director), NOVA (product), VECTOR (architecture), FORGE (engineering), SENTRY (quality), ATLAS (delivery).',
    '',
  ].join('\n');
}
