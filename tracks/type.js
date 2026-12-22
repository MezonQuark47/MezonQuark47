import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const fontkit = require('fontkit');
const { decompress } = require('wawoff2');

const load = async file => fontkit.create(Buffer.from(await decompress(readFileSync(new URL('./node_modules/' + file, import.meta.url)))));

// Both are GitHub's own: one for its pages, one for its editors.
const sans = await load('@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2');
const mono = await load('@fontsource/monaspace-neon/files/monaspace-neon-latin-500-normal.woff2');
const cuts = new Map();

function cut(face, weight, stretch) {
  if (face === 'mono') return mono;
  const key = weight + '/' + stretch;
  if (!cuts.has(key)) cuts.set(key, sans.getVariation({ wght: weight, wdth: stretch }));
  return cuts.get(key);
}

export function measure(text, { size, face = 'sans', weight = 400, stretch = 100, tracking = 0 }) {
  const font = cut(face, weight, stretch);
  return font.layout(text).advanceWidth * size / font.unitsPerEm + tracking * text.length;
}

// Where each glyph of a line lands, with its outline still in font units.
export function place(text, { x, y, size, face = 'sans', weight = 400, stretch = 100, tracking = 0 }) {
  const font = cut(face, weight, stretch), scale = size / font.unitsPerEm, run = font.layout(text);
  let pen = x;
  return run.glyphs.map((glyph, i) => {
    const { xOffset, yOffset, xAdvance } = run.positions[i];
    const at = { key: `${face}-${weight}-${stretch}-${glyph.id}`, commands: glyph.path.commands, scale, x: pen + xOffset * scale, y: y - yOffset * scale };
    pen += xAdvance * scale + tracking;
    return at;
  });
}

export function outline(text, style) {
  return place(text, style).flatMap(({ commands, scale, x, y }) =>
    commands.map(({ command, args }) => [command, ...args.map((v, i) => i % 2 ? y - v * scale : x + v * scale)]));
}

const letters = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' };

export function toSvg(commands) {
  return commands.map(({ command, args }) => letters[command] + args.map((v, i) => Math.round(i % 2 ? -v : v)).join(' ')).join('').replaceAll(' -', '-');
}

// Exact-area coverage, after Raph Levien's font-rs.
export function rasterize(commands, width, height, scale) {
  const acc = new Float32Array(width * height + 2);
  const line = (x0, y0, x1, y1) => {
    if (y0 === y1) return;
    const dir = y0 < y1 ? 1 : -1;
    if (dir < 0) [x0, y0, x1, y1] = [x1, y1, x0, y0];
    const slope = (x1 - x0) / (y1 - y0);
    let x = x0;
    if (y0 < 0) x -= y0 * slope;
    for (let row = Math.max(0, Math.floor(y0)); row < Math.min(height, Math.ceil(y1)); row++) {
      const start = row * width, dy = Math.min(row + 1, y1) - Math.max(row, y0);
      const next = x + slope * dy, d = dy * dir;
      const [a, b] = x < next ? [x, next] : [next, x];
      const a0 = Math.floor(a), b1 = Math.ceil(b);
      if (b1 <= a0 + 1) {
        const mid = 0.5 * (x + next) - a0;
        acc[start + a0] += d - d * mid;
        acc[start + a0 + 1] += d * mid;
      } else {
        const s = 1 / (b - a), f = a - a0, first = 0.5 * s * (1 - f) ** 2, last = b - b1 + 1, end = 0.5 * s * last * last;
        acc[start + a0] += d * first;
        if (b1 === a0 + 2) acc[start + a0 + 1] += d * (1 - first - end);
        else {
          const second = s * (1.5 - f);
          acc[start + a0 + 1] += d * (second - first);
          for (let i = a0 + 2; i < b1 - 1; i++) acc[start + i] += d * s;
          const before = second + (b1 - a0 - 3) * s;
          acc[start + b1 - 1] += d * (1 - before - end);
        }
        acc[start + b1] += d * end;
      }
      x = next;
    }
  };
  let cx = 0, cy = 0, sx = 0, sy = 0;
  for (const [command, ...raw] of commands) {
    const p = raw.map(v => v * scale);
    if (command === 'moveTo') { [cx, cy] = p; [sx, sy] = p; }
    else if (command === 'lineTo') { line(cx, cy, p[0], p[1]); [cx, cy] = p; }
    else if (command === 'closePath') { line(cx, cy, sx, sy); cx = sx; cy = sy; }
    else {
      const cubic = command === 'bezierCurveTo', x0 = cx, y0 = cy;
      for (let i = 1; i <= 12; i++) {
        const t = i / 12, w = 1 - t;
        const at = j => cubic
          ? w ** 3 * (j ? y0 : x0) + 3 * w * w * t * p[j] + 3 * w * t * t * p[2 + j] + t ** 3 * p[4 + j]
          : w * w * (j ? y0 : x0) + 2 * w * t * p[j] + t * t * p[2 + j];
        const nx = at(0), ny = at(1);
        line(cx, cy, nx, ny);
        cx = nx; cy = ny;
      }
    }
  }
  const cover = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    let sum = 0;
    for (let x = 0; x < width; x++) {
      sum += acc[y * width + x];
      cover[y * width + x] = Math.min(1, Math.abs(sum));
    }
  }
  return cover;
}
