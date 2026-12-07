#!/usr/bin/env node
// Renders the NEXUS//WORKS app icons (PNG) with no dependencies.
//   node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(HERE, '..', 'public', 'icons');
const SS = 4; // supersamples per axis

const CRC = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = ~0;
  for (let i = 0; i < buffer.length; i += 1) c = CRC[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const DEEP = [0.027, 0.067, 0.122];
const MID = [0.102, 0.176, 0.271];
const CYAN = [0.816, 0.667, 0.333];
const HOT = [0.969, 0.933, 0.867];

function shade(x, y, aa) {
  const r = Math.hypot(x, y);
  let col = mix(DEEP, MID, Math.pow(clamp01(1 - r / 1.25), 2.1) * 0.92);

  const ring = (radius, width, color, strength, gate = 1) => {
    const cov = 1 - smooth(width * 0.5, width * 0.5 + aa, Math.abs(r - radius));
    if (cov > 0 && gate > 0) col = mix(col, color, cov * strength * gate);
  };

  // hairline outer boundary
  ring(0.945, 0.012, CYAN, 0.2);

  // tick band
  const turn = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2);
  if (r > 0.795 && r < 0.875) {
    const tick = (turn * 36) % 1;
    if (tick < 0.16) col = mix(col, CYAN, 0.3);
  }

  // bright segmented governor ring
  const seg = (turn * 3 + 0.1) % 1;
  ring(0.7, 0.038, CYAN, 0.92, seg < 0.68 ? 1 : 0);

  // inner arc
  ring(0.5, 0.009, CYAN, 0.34);

  // core halo
  const halo = Math.exp(-Math.pow(r / 0.26, 2)) * 0.62;
  col = mix(col, CYAN, clamp01(halo));

  // core diamond
  const diamond = Math.abs(x) + Math.abs(y);
  const core = 1 - smooth(0.135, 0.135 + aa * 1.4, diamond);
  if (core > 0) col = mix(col, mix(CYAN, HOT, clamp01(1 - diamond / 0.135)), core);

  return col;
}

function render(size, inset) {
  const px = Buffer.alloc(size * size * 4);
  const aa = 1.7 / size;
  const step = 1 / SS;
  const samples = SS * SS;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const nx = ((x + (sx + 0.5) * step) / size) * 2 - 1;
          const ny = ((y + (sy + 0.5) * step) / size) * 2 - 1;
          const c = shade(nx / inset, -ny / inset, aa);
          r += c[0];
          g += c[1];
          b += c[2];
        }
      }
      const i = (y * size + x) * 4;
      px[i] = Math.round(clamp01(r / samples) * 255);
      px[i + 1] = Math.round(clamp01(g / samples) * 255);
      px[i + 2] = Math.round(clamp01(b / samples) * 255);
      px[i + 3] = 255;
    }
  }
  return encodePng(size, px);
}

const TARGETS = [
  ['icon-192.png', 192, 0.96],
  ['icon-512.png', 512, 0.96],
  ['icon-maskable-512.png', 512, 0.7],
  ['icon-180.png', 180, 0.96],
  ['favicon-32.png', 32, 1],
];

await mkdir(OUT_DIR, { recursive: true });
for (const [name, size, inset] of TARGETS) {
  await writeFile(path.join(OUT_DIR, name), render(size, inset));
  console.log(`icons/${name} :: ${size}x${size}`);
}
console.log('App icons written.');
