// Draws the Goal Tracker mark (a tick inside a ring of seven days, one a small dot) as PNG files,
// with no image library. The shapes are the ones in public/icons/icon.svg.
// Run: node apps/web/scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DARK = [0x0f, 0x3d, 0x33];
const LIGHT = [0xf3, 0xf7, 0xf4];
const AMBER = [0xff, 0xb2, 0x24];
const out = fileURLToPath(new URL('../public/icons/', import.meta.url));

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc(body));
  return Buffer.concat([length, body, check]);
};

// The mark is drawn in a 100 by 100 box: six arcs of a ring, a dot for the seventh day, a tick.
const STROKE_HALF = 4.5;
const RING = { cx: 50, cy: 50, r: 40 };
const ARCS = [
  [39.62, 11.37, 60.38, 11.37],
  [89.97, 48.48, 85.35, 68.72],
  [76.11, 80.3, 57.41, 89.31],
  [42.59, 89.31, 23.89, 80.3],
  [14.65, 68.72, 10.03, 48.48],
  [13.33, 34.03, 26.27, 17.8],
].map(([x1, y1, x2, y2]) => {
  const from = Math.atan2(y1 - RING.cy, x1 - RING.cx);
  const to = Math.atan2(y2 - RING.cy, x2 - RING.cx);
  return { from, span: (to - from + 2 * Math.PI) % (2 * Math.PI), a: [x1, y1], b: [x2, y2] };
});
const DOT = { x: 81.27, y: 25.06, r: 5.8 };
const TICK = [[34, 51], [46, 63], [67, 39]];

// Distance from a point to a line segment.
function segment(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// Distance from a point to the middle of one arc, with round ends.
function arc(px, py, { from, span, a, b }) {
  const angle = (Math.atan2(py - RING.cy, px - RING.cx) - from + 2 * Math.PI) % (2 * Math.PI);
  if (angle <= span) return Math.abs(Math.hypot(px - RING.cx, py - RING.cy) - RING.r);
  return Math.min(Math.hypot(px - a[0], py - a[1]), Math.hypot(px - b[0], py - b[1]));
}

const inRing = (x, y) => ARCS.some((a) => arc(x, y, a) <= STROKE_HALF);
const inTick = (x, y) => Math.min(segment(x, y, TICK[0], TICK[1]), segment(x, y, TICK[1], TICK[2])) <= STROKE_HALF;
const inDot = (x, y) => Math.hypot(x - DOT.x, y - DOT.y) <= DOT.r;

/**
 * One PNG. `scale` is how much of the square the 100-unit box fills. With `badge` the result is
 * white on a see-through background, which is what a phone wants for a small status-bar icon.
 */
function png(size, { scale, badge = false }) {
  const grid = 4; // 4 by 4 samples a pixel, for soft edges
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4);
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0, 0];
      for (let j = 0; j < grid; j++) {
        for (let i = 0; i < grid; i++) {
          const ux = ((x + (i + 0.5) / grid) / size - 0.5) / scale * 100 + 50;
          const uy = ((y + (j + 0.5) / grid) / size - 0.5) / scale * 100 + 50;
          const dot = inDot(ux, uy);
          const mark = dot || inRing(ux, uy) || inTick(ux, uy);
          let colour = null;
          if (badge) colour = mark ? [255, 255, 255, 255] : null;
          else if (dot) colour = [...AMBER, 255];
          else if (mark) colour = [...LIGHT, 255];
          else colour = [...DARK, 255];
          if (colour) for (let k = 0; k < 4; k++) sum[k] += k < 3 ? (colour[k] * colour[3]) / 255 : colour[3];
        }
      }
      const samples = grid * grid;
      const alpha = sum[3] / samples;
      for (let k = 0; k < 3; k++) row[1 + x * 4 + k] = alpha ? Math.round(sum[k] / samples / (alpha / 255)) : 0;
      row[1 + x * 4 + 3] = Math.round(alpha);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(out, { recursive: true });
// The mark fills about two thirds, so a round or squircle crop (maskable) never cuts it.
for (const size of [192, 512]) writeFileSync(`${out}icon-${size}.png`, png(size, { scale: 0.664 }));
writeFileSync(`${out}apple-touch-icon.png`, png(180, { scale: 0.664 }));
writeFileSync(`${out}badge-96.png`, png(96, { scale: 0.95, badge: true }));
