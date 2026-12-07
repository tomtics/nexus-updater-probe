// Storefront generator for NEXUS//WORKS.
// Same contract as landingFiles/taskFiles in scaffolds.js: a list of files to write.
// Returns an array of { path, content } — the array also exposes `.files` so callers
// that destructure `const { files } = shopFiles(product)` keep working.

export function shopFiles(product) {
  const title = product.title;
  const tagline = product.tagline;
  const slug = product.slug;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <meta name="description" content="${tagline}" />
  <link rel="stylesheet" href="./src/styles.css" />
</head>
<body>
  <header class="top">
    <div class="brand">
      <a class="logo" href="#top">${title}</a>
      <p class="tag">${tagline}</p>
    </div>
    <a class="cart-jump" href="#cart">
      Cart <span class="badge" data-count>0</span>
    </a>
  </header>

  <main id="top" class="layout">
    <section class="catalog" aria-labelledby="catalog-heading">
      <div class="catalog-head">
        <h1 id="catalog-heading">Everything in stock</h1>
        <p class="muted">Free delivery over $75. Ships in 2–4 days.</p>
      </div>
      <div class="grid" data-grid></div>
      <noscript><p class="muted">This storefront needs JavaScript for the cart.</p></noscript>
    </section>

    <aside class="cart" id="cart" aria-labelledby="cart-heading">
      <h2 id="cart-heading">Your cart</h2>
      <ul class="lines" data-items></ul>
      <p class="empty" data-empty>Nothing in the cart yet. Add something from the shelf.</p>

      <dl class="totals">
        <div><dt>Subtotal</dt><dd data-subtotal>$0.00</dd></div>
        <div><dt>Shipping</dt><dd data-shipping>$0.00</dd></div>
        <div class="grand"><dt>Total</dt><dd data-total>$0.00</dd></div>
      </dl>

      <form class="checkout" data-checkout novalidate autocomplete="on">
        <h3>Checkout</h3>
        <label>
          <span>Full name</span>
          <input type="text" name="name" maxlength="80" autocomplete="name" required />
        </label>
        <label>
          <span>Email</span>
          <input type="email" name="email" maxlength="120" autocomplete="email" required />
        </label>
        <label>
          <span>Delivery address</span>
          <textarea name="address" rows="2" maxlength="200" autocomplete="street-address" required></textarea>
        </label>
        <button type="submit" class="btn primary">Place order</button>
        <p class="error" data-error role="alert" hidden></p>
        <p class="status" data-status aria-live="polite"></p>
      </form>
    </aside>
  </main>

  <footer class="foot">
    <span>&copy; <span data-year></span> ${title}</span>
    <span>Built by NEXUS//WORKS</span>
  </footer>

  <script type="module" src="./src/main.js"></script>
</body>
</html>
`;

  const styles = `:root {
  --bg: #07080c;
  --panel: #0e1119;
  --panel-2: #121726;
  --edge: rgba(140, 170, 220, 0.16);
  --ink: #eef2fb;
  --dim: #93a1b8;
  --accent: #d8b36a;
  --accent-ink: #16110a;
  --ok: #64c99a;
  --bad: #e3796f;
  --radius: 14px;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background:
    radial-gradient(820px 460px at 10% -8%, rgba(216, 179, 106, 0.12), transparent 70%),
    var(--bg);
  color: var(--ink);
  font: 16px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}

a { color: inherit; text-decoration: none; }
h1, h2, h3 { letter-spacing: -0.02em; }

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.top {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px clamp(18px, 5vw, 56px);
  background: rgba(7, 8, 12, 0.88);
  border-bottom: 1px solid var(--edge);
  backdrop-filter: blur(10px);
}

.brand { display: grid; gap: 2px; }
.logo { font-weight: 700; font-size: 17px; letter-spacing: -0.01em; }
.tag { margin: 0; font-size: 12px; color: var(--dim); }

.cart-jump {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border: 1px solid var(--edge);
  border-radius: 999px;
  font-size: 13px;
  color: var(--ink);
}

.badge {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 700;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: clamp(20px, 3vw, 40px);
  align-items: start;
  padding: clamp(28px, 5vw, 56px) clamp(18px, 5vw, 56px) 64px;
}

.catalog-head { margin-bottom: 24px; }
.catalog-head h1 { margin: 0 0 8px; font-size: clamp(1.6rem, 3.4vw, 2.3rem); }
.muted { margin: 0; color: var(--dim); font-size: 14px; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px;
  background: linear-gradient(180deg, var(--panel-2), var(--panel));
  border: 1px solid var(--edge);
  border-radius: var(--radius);
}

.card .swatch {
  display: grid;
  place-items: center;
  height: 96px;
  border-radius: 10px;
  border: 1px solid var(--edge);
  background:
    radial-gradient(120px 80px at 30% 20%, rgba(216, 179, 106, 0.35), transparent 70%),
    linear-gradient(140deg, #1b2334, #0d1118);
}

/* Stands in for a product photo until real imagery is dropped in. */
.card .swatch::after {
  content: attr(data-initial);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: rgba(236, 223, 186, 0.32);
}

.card .kicker {
  font-size: 10px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent);
}

.card h3 { margin: 0; font-size: 1rem; }
.card .blurb { margin: 0; color: var(--dim); font-size: 13.5px; }

.card .row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
}

.price { font-size: 15px; font-weight: 650; }

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 9px;
  border: 1px solid var(--edge);
  background: transparent;
  color: var(--ink);
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.12s ease, background 0.15s ease;
}

.btn:hover { transform: translateY(-1px); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
.btn.bare { border: 0; padding: 6px 8px; font-weight: 500; color: var(--dim); }
.btn.bare:hover { color: var(--ink); transform: none; }

.cart {
  position: sticky;
  top: 84px;
  display: grid;
  gap: 14px;
  padding: 20px;
  background: var(--panel);
  border: 1px solid var(--edge);
  border-radius: var(--radius);
}

.cart h2 { margin: 0; font-size: 1.05rem; }

.lines { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }

.line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 6px 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--edge);
}

.line:last-child { border-bottom: 0; padding-bottom: 0; }
.line .name { font-size: 13.5px; }
.line .unit { color: var(--dim); font-size: 12px; }
.line .sum { font-size: 13.5px; font-weight: 600; text-align: right; }

.qty { display: inline-flex; align-items: center; gap: 6px; }
.qty button {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--edge);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
  line-height: 1;
}

.qty span { min-width: 18px; text-align: center; font-size: 13px; }

.qty .btn.bare {
  margin-left: 8px;
  padding: 4px 2px 4px 10px;
  border-left: 1px solid var(--edge);
  border-radius: 0;
}

.empty { margin: 0; color: var(--dim); font-size: 13px; }

.totals { margin: 4px 0 0; display: grid; gap: 8px; }
.totals div { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; color: var(--dim); }
.totals dd { margin: 0; color: var(--ink); }
.totals .grand { padding-top: 8px; border-top: 1px solid var(--edge); font-size: 15px; color: var(--ink); font-weight: 650; }

.checkout { display: grid; gap: 10px; margin-top: 6px; }
.checkout h3 { margin: 4px 0 0; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--dim); }

.checkout label { display: grid; gap: 5px; font-size: 12px; color: var(--dim); }

.checkout input,
.checkout textarea {
  width: 100%;
  padding: 9px 11px;
  border-radius: 8px;
  border: 1px solid var(--edge);
  background: #0a0d14;
  color: var(--ink);
  font: inherit;
  font-size: 13.5px;
  resize: vertical;
}

.error { margin: 0; color: var(--bad); font-size: 12.5px; }
.status { margin: 0; color: var(--ok); font-size: 12.5px; }
.status:empty { display: none; }

.foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 22px clamp(18px, 5vw, 56px);
  border-top: 1px solid var(--edge);
  color: var(--dim);
  font-size: 12.5px;
}

@media (max-width: 900px) {
  .layout { grid-template-columns: minmax(0, 1fr); }
  .cart { position: static; }
}

@media (prefers-reduced-motion: reduce) {
  .btn { transition: none; }
}
`;

  const catalog = `// Sample catalog for ${title}.
// These six items are placeholder data so the storefront renders on first run.
// Replace this array with your own products: every view reads from here.

export const CATALOG = [
  {
    id: 'field-note-pouch',
    name: 'Field Note Pouch',
    priceCents: 2800,
    blurb: 'Waxed canvas, one zip, sized for the things you actually carry.',
    tag: 'Carry',
  },
  {
    id: 'trail-bottle',
    name: 'Trail Bottle 750ml',
    priceCents: 3400,
    blurb: 'Double-walled steel, keeps cold for a day, fits a bike cage.',
    tag: 'Hydration',
  },
  {
    id: 'merino-day-sock',
    name: 'Merino Day Sock',
    priceCents: 1800,
    blurb: 'Light cushioning, no seam over the toe, three pairs in the pack.',
    tag: 'Apparel',
  },
  {
    id: 'canvas-tote',
    name: 'Heavy Canvas Tote',
    priceCents: 4200,
    blurb: '18oz cotton, boxed base, straps that survive a weekly shop.',
    tag: 'Carry',
  },
  {
    id: 'cedar-desk-tray',
    name: 'Cedar Desk Tray',
    priceCents: 5600,
    blurb: 'Solid cedar, two wells, catches keys and coins without a rattle.',
    tag: 'Home',
  },
  {
    id: 'pocket-umbrella',
    name: 'Pocket Umbrella',
    priceCents: 6400,
    blurb: 'Carbon ribs, 210g, opens one-handed and dries flat.',
    tag: 'Weather',
  },
];
`;

  const cart = `/**
 * Pure cart logic for ${title}.
 * Integer cents only, immutable updates, no DOM and no storage.
 */

export const FREE_SHIPPING_CENTS = 7500;
export const SHIPPING_CENTS = 600;
const MAX_QTY = 99;

export function createCart() {
  return { items: [] };
}

function normalise(cart) {
  if (!cart || !Array.isArray(cart.items)) return { items: [] };
  return { items: cart.items };
}

function toLine(product, qty) {
  const cents = Math.round(Number(product && product.priceCents));
  return {
    id: String(product.id),
    name: String(product.name || product.id),
    priceCents: Number.isFinite(cents) && cents > 0 ? cents : 0,
    qty,
  };
}

function clampQty(value) {
  const qty = Math.round(Number(value));
  if (!Number.isFinite(qty)) return 1;
  return Math.max(1, Math.min(MAX_QTY, qty));
}

export function addItem(cart, product, qty) {
  const base = normalise(cart);
  if (!product || product.id == null) return base;
  const id = String(product.id);
  const amount = clampQty(qty == null ? 1 : qty);
  const existing = base.items.find(function (item) {
    return item.id === id;
  });

  if (!existing) return { items: base.items.concat([toLine(product, amount)]) };

  return {
    items: base.items.map(function (item) {
      if (item.id !== id) return item;
      return { ...item, qty: Math.min(MAX_QTY, item.qty + amount) };
    }),
  };
}

export function setQty(cart, id, qty) {
  const base = normalise(cart);
  const target = String(id);
  const amount = Math.round(Number(qty));
  if (!Number.isFinite(amount) || amount <= 0) return removeItem(base, target);
  return {
    items: base.items.map(function (item) {
      if (item.id !== target) return item;
      return { ...item, qty: Math.min(MAX_QTY, amount) };
    }),
  };
}

export function removeItem(cart, id) {
  const base = normalise(cart);
  const target = String(id);
  return {
    items: base.items.filter(function (item) {
      return item.id !== target;
    }),
  };
}

export function countItems(cart) {
  return normalise(cart).items.reduce(function (sum, item) {
    return sum + item.qty;
  }, 0);
}

export function subtotalCents(cart) {
  return normalise(cart).items.reduce(function (sum, item) {
    return sum + item.priceCents * item.qty;
  }, 0);
}

// Accepts a cart or a raw subtotal in cents.
export function shippingCents(input) {
  const subtotal = typeof input === 'number' ? input : subtotalCents(input);
  if (!Number.isFinite(subtotal) || subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_CENTS;
}

export function totalCents(cart) {
  const subtotal = subtotalCents(cart);
  return subtotal + shippingCents(subtotal);
}

export function formatMoney(cents) {
  const value = Math.round(Number(cents));
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  return sign + '$' + (Math.abs(safe) / 100).toFixed(2);
}
`;

  const main = `import { CATALOG } from './catalog.js';
import {
  createCart,
  addItem,
  setQty,
  removeItem,
  countItems,
  subtotalCents,
  shippingCents,
  totalCents,
  formatMoney,
} from './cart.js';

const STORAGE_KEY = ${JSON.stringify(slug + ':cart:v1')};

const grid = document.querySelector('[data-grid]');
const itemsEl = document.querySelector('[data-items]');
const emptyEl = document.querySelector('[data-empty]');
const countEl = document.querySelector('[data-count]');
const subtotalEl = document.querySelector('[data-subtotal]');
const shippingEl = document.querySelector('[data-shipping]');
const totalEl = document.querySelector('[data-total]');
const form = document.querySelector('[data-checkout]');
const statusEl = document.querySelector('[data-status]');
const errorEl = document.querySelector('[data-error]');

let cart = load();

function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createCart();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return createCart();
    const items = parsed.items.filter(function (item) {
      return item && item.id != null && Number(item.qty) > 0 && Number.isFinite(Number(item.priceCents));
    });
    return { items: items };
  } catch (error) {
    return createCart();
  }
}

function save() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    /* storage is optional; the cart still works for this visit */
  }
}

function productById(id) {
  return CATALOG.find(function (product) {
    return product.id === id;
  });
}

function renderCatalog() {
  if (!grid) return;
  const fragment = document.createDocumentFragment();

  CATALOG.forEach(function (product) {
    const card = document.createElement('article');
    card.className = 'card';

    const swatch = document.createElement('div');
    swatch.className = 'swatch';
    swatch.setAttribute('aria-hidden', 'true');
    swatch.dataset.initial = String(product.name || '?').trim().charAt(0).toUpperCase();

    const kicker = document.createElement('p');
    kicker.className = 'kicker';
    kicker.textContent = product.tag || 'Stock';

    const name = document.createElement('h3');
    name.textContent = product.name;

    const blurb = document.createElement('p');
    blurb.className = 'blurb';
    blurb.textContent = product.blurb || '';

    const row = document.createElement('div');
    row.className = 'row';

    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = formatMoney(product.priceCents);

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn primary';
    add.textContent = 'Add';
    add.setAttribute('data-add', product.id);
    add.setAttribute('aria-label', 'Add ' + product.name + ' to the cart');

    row.append(price, add);
    card.append(swatch, kicker, name, blurb, row);
    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

function renderCart() {
  if (!itemsEl) return;
  itemsEl.textContent = '';

  const fragment = document.createDocumentFragment();

  cart.items.forEach(function (line) {
    const row = document.createElement('li');
    row.className = 'line';

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = line.name;

    const sum = document.createElement('span');
    sum.className = 'sum';
    sum.textContent = formatMoney(line.priceCents * line.qty);

    const controls = document.createElement('span');
    controls.className = 'qty';

    const dec = document.createElement('button');
    dec.type = 'button';
    dec.textContent = '\\u2212';
    dec.setAttribute('data-dec', line.id);
    dec.setAttribute('aria-label', 'Decrease quantity of ' + line.name);

    const qty = document.createElement('span');
    qty.textContent = String(line.qty);

    const inc = document.createElement('button');
    inc.type = 'button';
    inc.textContent = '+';
    inc.setAttribute('data-inc', line.id);
    inc.setAttribute('aria-label', 'Increase quantity of ' + line.name);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn bare';
    remove.textContent = 'Remove';
    remove.setAttribute('data-remove', line.id);
    remove.setAttribute('aria-label', 'Remove ' + line.name + ' from the cart');

    const unit = document.createElement('span');
    unit.className = 'unit';
    unit.textContent = formatMoney(line.priceCents) + ' each';

    controls.append(dec, qty, inc, remove);
    row.append(name, sum, controls, unit);

    fragment.appendChild(row);
  });

  itemsEl.appendChild(fragment);

  if (emptyEl) emptyEl.hidden = cart.items.length > 0;

  const subtotal = subtotalCents(cart);
  if (countEl) countEl.textContent = String(countItems(cart));
  if (subtotalEl) subtotalEl.textContent = formatMoney(subtotal);
  if (shippingEl) shippingEl.textContent = subtotal === 0 ? formatMoney(0) : formatMoney(shippingCents(subtotal));
  if (totalEl) totalEl.textContent = formatMoney(totalCents(cart));
}

function showError(message) {
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

function validate(data) {
  const errors = [];
  if (String(data.name || '').trim().length < 2) errors.push('Enter the name for the order.');
  if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$/.test(String(data.email || '').trim())) {
    errors.push('Enter a valid email address.');
  }
  if (String(data.address || '').trim().length < 8) errors.push('Enter a delivery address.');
  if (!cart.items.length) errors.push('Your cart is empty.');
  return errors;
}

grid?.addEventListener('click', function (event) {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const product = productById(button.getAttribute('data-add'));
  if (!product) return;
  cart = addItem(cart, product, 1);
  save();
  renderCart();
});

itemsEl?.addEventListener('click', function (event) {
  const dec = event.target.closest('[data-dec]');
  const inc = event.target.closest('[data-inc]');
  const remove = event.target.closest('[data-remove]');

  if (dec) {
    const id = dec.getAttribute('data-dec');
    const line = cart.items.find(function (item) {
      return item.id === id;
    });
    if (line) cart = setQty(cart, id, line.qty - 1);
  } else if (inc) {
    const id = inc.getAttribute('data-inc');
    const line = cart.items.find(function (item) {
      return item.id === id;
    });
    if (line) cart = setQty(cart, id, line.qty + 1);
  } else if (remove) {
    cart = removeItem(cart, remove.getAttribute('data-remove'));
  } else {
    return;
  }

  save();
  renderCart();
});

form?.addEventListener('submit', function (event) {
  event.preventDefault();
  const data = new FormData(form);
  const errors = validate({
    name: data.get('name'),
    email: data.get('email'),
    address: data.get('address'),
  });

  if (errors.length) {
    if (statusEl) statusEl.textContent = '';
    showError(errors[0]);
    const first = form.querySelector('input, textarea');
    if (first) first.focus();
    return;
  }

  showError('');
  const order = 'NW-' + Date.now().toString(36).toUpperCase();
  const total = formatMoney(totalCents(cart));
  const count = countItems(cart);
  const email = String(data.get('email')).trim();

  cart = createCart();
  save();
  renderCart();
  form.reset();

  if (statusEl) {
    statusEl.textContent =
      'Order ' + order + ' placed: ' + count + (count === 1 ? ' item, ' : ' items, ') + total + '. Confirmation sent to ' + email + '.';
  }
});

const yearEl = document.querySelector('[data-year]');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

renderCatalog();
renderCart();
`;

  const tests = `import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCart,
  addItem,
  setQty,
  removeItem,
  countItems,
  subtotalCents,
  shippingCents,
  totalCents,
  formatMoney,
  FREE_SHIPPING_CENTS,
  SHIPPING_CENTS,
} from '../src/cart.js';

const pouch = { id: 'pouch', name: 'Pouch', priceCents: 2800 };
const tray = { id: 'tray', name: 'Tray', priceCents: 5600 };

test('addItem puts a product in an empty cart', function () {
  const cart = addItem(createCart(), pouch, 1);
  assert.equal(cart.items.length, 1);
  assert.equal(cart.items[0].id, 'pouch');
  assert.equal(cart.items[0].qty, 1);
  assert.equal(cart.items[0].priceCents, 2800);
});

test('addItem merges quantity for an existing line', function () {
  let cart = addItem(createCart(), pouch, 1);
  cart = addItem(cart, pouch, 2);
  assert.equal(cart.items.length, 1);
  assert.equal(cart.items[0].qty, 3);
});

test('addItem never mutates the cart it was given', function () {
  const original = addItem(createCart(), pouch, 1);
  const next = addItem(original, tray, 1);
  assert.equal(original.items.length, 1);
  assert.equal(next.items.length, 2);
});

test('setQty to zero removes the line', function () {
  const cart = addItem(createCart(), pouch, 2);
  const emptied = setQty(cart, 'pouch', 0);
  assert.equal(emptied.items.length, 0);
});

test('setQty updates only the targeted line', function () {
  let cart = addItem(createCart(), pouch, 1);
  cart = addItem(cart, tray, 1);
  cart = setQty(cart, 'tray', 4);
  assert.equal(cart.items.find((item) => item.id === 'tray').qty, 4);
  assert.equal(cart.items.find((item) => item.id === 'pouch').qty, 1);
});

test('removeItem drops the line and leaves the rest', function () {
  let cart = addItem(createCart(), pouch, 1);
  cart = addItem(cart, tray, 1);
  cart = removeItem(cart, 'pouch');
  assert.equal(cart.items.length, 1);
  assert.equal(cart.items[0].id, 'tray');
});

test('countItems totals every quantity', function () {
  let cart = addItem(createCart(), pouch, 2);
  cart = addItem(cart, tray, 3);
  assert.equal(countItems(cart), 5);
});

test('subtotalCents uses integer cents', function () {
  let cart = addItem(createCart(), pouch, 2);
  cart = addItem(cart, tray, 1);
  assert.equal(subtotalCents(cart), 2800 * 2 + 5600);
  assert.equal(subtotalCents(createCart()), 0);
});

test('shipping is charged under the free threshold', function () {
  const cart = addItem(createCart(), pouch, 1);
  assert.equal(shippingCents(cart), SHIPPING_CENTS);
  assert.equal(shippingCents(1), SHIPPING_CENTS);
});

test('shipping is free at and above the threshold', function () {
  assert.equal(shippingCents(FREE_SHIPPING_CENTS), 0);
  assert.equal(shippingCents(FREE_SHIPPING_CENTS + 1), 0);
  assert.equal(shippingCents(FREE_SHIPPING_CENTS - 1), SHIPPING_CENTS);
  assert.equal(shippingCents(0), 0);
});

test('totalCents adds shipping exactly once', function () {
  const cart = addItem(createCart(), pouch, 1);
  assert.equal(totalCents(cart), 2800 + SHIPPING_CENTS);
  const free = addItem(createCart(), tray, 2);
  assert.equal(totalCents(free), 11200);
});

test('formatMoney renders cents as money', function () {
  assert.equal(formatMoney(0), '$0.00');
  assert.equal(formatMoney(2800), '$28.00');
  assert.equal(formatMoney(605), '$6.05');
  assert.equal(formatMoney(-250), '-$2.50');
  assert.equal(formatMoney('nope'), '$0.00');
});
`;

  const files = [
    { path: 'index.html', content: html },
    { path: 'src/styles.css', content: styles },
    { path: 'src/catalog.js', content: catalog },
    { path: 'src/cart.js', content: cart },
    { path: 'src/main.js', content: main },
    { path: 'server.js', content: serverSource() },
    { path: 'package.json', content: packageJson(product) },
    { path: 'tests/cart.test.js', content: tests },
  ];

  // Callers that expect the array (like landingFiles) and callers that
  // destructure `.files` both work.
  files.files = files;
  return files;
}

/* ---------------------------------------------------------------- helpers */

function serverSource() {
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

function packageJson(product) {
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
        },
        engines: { node: '>=20' },
      },
      null,
      2,
    ) + '\n'
  );
}
