import { sweep } from '../curve.js';
import { random, smooth } from '../film.js';
import { hex, levels, root, short } from '../root.js';

// The tree from the signature again, starting from the hashes at the end of each row.
// The digits are the first ones of every hash on the way to the root.

const TAU = Math.PI * 2, STEP = 0.5;
const ROW = 34, LEAVES = levels[0].length, PER_LEAF = 26;
const NODES = [20, 88, 148, 193], HALF = [2.6, 3.8, 5.2, 6.8];

export const width = 264, height = ROW * LEAVES, seconds = 8;
export const fade = { left: 14, right: 30, top: 3, bottom: 3 };

// When the light folds one level into the next, as a part of the loop.
const FOLD = [[0.3, 0.4], [0.44, 0.54], [0.58, 0.68]];

const spot = (level, i) => [NODES[level], (i + 0.5) * 2 ** level * ROW];

export const captions = [
  ...[1, 2].flatMap(level => levels[level].map((hash, i) => {
    const [x, y] = spot(level, i);
    return { tone: 'quiet', face: 'mono', size: 10.5, x: x + 10, y: i % 2 ? y + 17 : y - 10, text: hex(hash).slice(0, 4) };
  })),
  { tone: 'strong', face: 'mono', size: 10.5, x: 191, y: spot(3, 0)[1] + 27, text: short(root) },
];

export function scene(S) {
  const rand = random(8);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(TAU * rand());

  const strands = levels[0].map((_, leaf) => {
    const pts = [], when = [], stage = [], enter = 0.02 + 0.026 * leaf;
    const add = (piece, level, from, to) => piece.forEach((p, i) => {
      pts.push(p); when.push(from + (to - from) * i / piece.length); stage.push(level + i / piece.length);
    });
    const [x0, y0] = spot(0, leaf);
    add(sweep([0, y0], [8, y0], [18, y0], [x0, y0], STEP), -1, enter, enter + 0.02);
    for (let k = 0; k < 3; k++) {
      const a = spot(k, leaf >> k), b = spot(k + 1, leaf >> (k + 1)), d = (b[0] - a[0]) * 0.54;
      add(sweep(a, [a[0] + d, a[1]], [b[0] - d, b[1]], b, STEP), k, ...FOLD[k]);
    }
    const [x3, y3] = spot(3, 0);
    add(sweep([x3, y3], [x3 + 15, y3], [x3 + 30, y3], [width, y3], STEP), 3, FOLD[2][1], FOLD[2][1] + 0.05);
    const n = pts.length, nx = new Float32Array(n), ny = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      nx[i] = -(b[1] - a[1]) / far;
      ny[i] = (b[0] - a[0]) / far;
    }
    return { pts, when, stage, nx, ny, n };
  });

  const threads = Array.from({ length: LEAVES * PER_LEAF }, (_, k) => {
    const u = 1 - 2 * (k + 0.5) / (LEAVES * PER_LEAF), edge = Math.abs(u);
    return {
      leaf: Math.floor(k / PER_LEAF), base: Math.exp(gauss() * 0.55), grain: rand() * TAU,
      gap: 0.5 + rand() * 0.6, phase: rand(), laps: 1 + Math.floor(rand() * 3),
      cool: Math.max(0, -u) ** 0.62, warm: Math.max(0, u) ** 0.62, white: 1 - 0.93 * edge ** 0.55,
      within: HALF.map((_, level) => { const group = PER_LEAF << level; return -1 + 2 * ((k % group) + 0.5) / group; }),
    };
  });
  const nodes = levels.flatMap((hashes, level) => hashes.map((_, i) => ({ level, i, at: spot(level, i) })));

  return function draw(film, t) {
    const heat = w => {
      let back = t - w, front = 0;
      if (back < 0) { front = Math.exp(back / 0.004); back += 1; }
      return front + 0.86 * Math.exp(-back / 0.07) + 0.14 * Math.exp(-back / 0.35);
    };
    const lit = strands.map(({ when }) => Float32Array.from(when, heat));

    for (const { leaf, base, grain, gap, phase, laps, cool, warm, white, within } of threads) {
      const { pts, stage, nx, ny, n } = strands[leaf];
      const wide = (level, i) => within[level] * HALF[level] * (0.25 + 0.75 * Math.cos(TAU * (i * STEP / (74 + 22 * level) - t * (level < 2 ? 2 : 1)) + (leaf >> level)));
      for (let i = 0; i < n; i++) {
        const level = Math.max(0, Math.floor(stage[i])), f = smooth(stage[i] - level);
        const off = level === 3 || stage[i] < 0 ? wide(level, i) : (1 - f) * wide(level, i) + f * wide(level + 1, i);
        let g = i / n / gap + phase - laps * t;
        g -= Math.floor(g);
        const pulse = g > 0.8 ? ((g - 0.8) / 0.2) ** 2 : 0, h = lit[leaf][i];
        const mixed = Math.min(1, Math.max(0, stage[i] / 3)), pure = 1 - mixed;
        const e = 0.034 * base * (0.85 + 0.2 * Math.sin(i * STEP / 23 + grain) + 1.4 * pulse + 3.6 * h);
        film.dot((pts[i][0] + nx[i] * off) * S, (pts[i][1] + ny[i] * off) * S,
          e * (cool * pure + 0.5 * mixed), e * (white * pure + 0.5 * mixed + 0.45 * h), e * (warm * pure + 0.4 * mixed));
      }
    }

    for (const { level, i, at: [x, y] } of nodes) {
      const h = heat(level ? FOLD[level - 1][1] : 0.04 + 0.026 * i), r = 4.4 + 0.9 * level;
      const tone = level === 3 ? 0 : 1 - (i + 0.5) * 2 ** level / LEAVES * 2;
      const e = 0.36 + 1.6 * h, c = Math.max(0, -tone) ** 0.7, w = Math.max(0, tone) ** 0.7;
      for (let a = 0; a < TAU; a += 0.5 / (r * S)) film.dot((x + r * Math.cos(a)) * S, (y + r * Math.sin(a)) * S, e * c, e * 0.55, e * w);
      film.glow(x * S, y * S, 2.8 + 0.4 * level, (0.3 + 2.4 * h) * c, 0.4 + 3 * h, (0.3 + 2.4 * h) * w);
      film.glow(x * S, y * S, 14 + 4 * level, 0.18 * h * c, 0.12 * h, 0.18 * h * w);
    }
  };
}
