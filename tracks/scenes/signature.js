import { sweep } from '../curve.js';
import { clamp, random, smooth } from '../film.js';
import { root, short } from '../root.js';
import { signature } from '../signature.js';
import { contracts } from '../projects.js';

// The name leaves the pen as one ribbon, splits into a strand for each contract,
// and folds in pairs down to a single root. The root signs the next block.

const TAU = Math.PI * 2;
const NIB = 40 * Math.PI / 180;
const HALF = 12;
const LEAVES = contracts.length, PER_LEAF = 19, THREADS = LEAVES * PER_LEAF;
const STEP = 0.5;

export const width = 846, height = 462, seconds = 9;
export const fade = { left: 90, right: 26, top: 20, bottom: 10 };

const PEN = { x: 44, y: 262, scale: 0.86 };
const TREE = { y: 160, gap: 26, nodes: [666, 700, 731, 756], half: [2.7, 3.7, 4.9, 6.4] };
const CHAIN = { y: 393, active: 773, pitch: 115, half: 31, yaw: 0.5, tilt: 0.36, eye: 820 };

// When the light gets to each place, as a part of the loop.
const AT = { signed: 0.5, leaves: 0.56, root: 0.69, block: 0.745, sealed: 0.82, move: 0.87, moved: 1.04 };

export const captions = [
  { tone: 'quiet', face: 'mono', size: 11, x: 638, y: 309, text: `root ${short(root)}` },
];

const glide = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };

export function scene(S) {
  const rand = random(47);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(TAU * rand());

  const pen = signature({ ...PEN, step: STEP, tail: [[610, (PEN.y - TREE.y) / PEN.scale, 0]] });
  const lead = [];
  {
    const [x0, y0] = pen[0], [x1, y1] = pen[4];
    let a = Math.atan2(y1 - y0, x1 - x0), x = x0, y = y0;
    for (let i = 0; i < 240; i++) {
      a += 0.0009;
      x -= Math.cos(a) * STEP;
      y -= Math.sin(a) * STEP;
      lead.unshift([x, y]);
    }
  }
  const path = [...lead, ...pen], N = path.length, L = lead.length, run = N * STEP;
  const px = Float64Array.from(path, p => p[0]), py = Float64Array.from(path, p => p[1]);
  const open = Float64Array.from({ length: N }, (_, i) => i < L ? 1 + 2.4 * ((L - i) / L) ** 1.7 : 1);

  const start = -160, total = (run - start) / AT.signed;
  const reached = t => start + t * total;

  const threads = Array.from({ length: THREADS }, (_, k) => {
    const u = -1 + 2 * (k + 0.5) / THREADS + gauss() * 0.004;
    const p = [rand() * TAU, rand() * TAU, rand() * TAU];
    const base = Math.exp(gauss() * 0.6);
    const body = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = i * STEP;
      body[i] = base * (0.72 + 0.28 * Math.sin(s / 61 + p[0]) * Math.sin(s / 143 + p[1]) + 0.2 * Math.sin(s / 23 + p[2]));
    }
    const edge = Math.abs(u);
    return {
      u, body, base, rim: edge > 0.975, grain: p[2],
      gap: 420 + rand() * 520, phase: rand(), laps: 2 + Math.floor(rand() * 3),
      cool: Math.max(0, -u) ** 0.62, warm: Math.max(0, u) ** 0.62, white: 1 - 0.93 * edge ** 0.55,
      // The top edge of the ribbon is the last thread, and the top leaf is the first.
      leaf: LEAVES - 1 - Math.floor(k / PER_LEAF),
      within: [0, 1, 2, 3].map(level => { const group = PER_LEAF << level; return 1 - 2 * ((k % group) + 0.5) / group; }),
    };
  });

  const spot = (level, i) => [TREE.nodes[level], TREE.y + ((i + 0.5) * 2 ** level - LEAVES / 2) * TREE.gap];
  const nodes = [0, 1, 2, 3].flatMap(level => Array.from({ length: LEAVES >> level }, (_, i) => ({ level, i, at: spot(level, i) })));

  const strands = Array.from({ length: LEAVES }, (_, leaf) => {
    const pts = [], when = [], stage = [];
    const add = (piece, level, from, to) => piece.forEach((p, i) => {
      const f = i / piece.length;
      pts.push(p); when.push(reached(from + (to - from) * f)); stage.push(level + f);
    });
    const stops = [pen.at(-1), ...[0, 1, 2, 3].map(level => spot(level, leaf >> level))];
    const each = (AT.root - AT.leaves) / 3;
    for (let k = 0; k < 4; k++) {
      const a = stops[k], b = stops[k + 1], d = (b[0] - a[0]) * 0.54;
      add(sweep(a, [a[0] + d, a[1]], [b[0] - d, b[1]], b, STEP), k - 1, k ? AT.leaves + (k - 1) * each : AT.signed, AT.leaves + k * each);
    }
    const join = pts.length, [x, y] = stops[4];
    add(sweep([x, y], [x + 46, y], [CHAIN.active, y + 62], [CHAIN.active, CHAIN.y - CHAIN.half * 0.9], STEP), 3, AT.root, AT.block);
    const n = pts.length, nx = new Float32Array(n), ny = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      nx[i] = -(b[1] - a[1]) / far;
      ny[i] = (b[0] - a[0]) / far;
    }
    return { pts, when, stage, join, nx, ny, n };
  });

  const sparks = Array.from({ length: 560 }, () => {
    const i = L + Math.floor(rand() * (N - L)), a = rand() * TAU;
    return { i, u: rand() * 2 - 1, vx: Math.cos(a), vy: Math.sin(a), reach: 5 + 30 * rand() ** 2.4, life: 60 + 330 * rand(), gain: 0.5 + 1.6 * rand() ** 3 };
  });
  const chips = Array.from({ length: 130 }, () => {
    const a = rand() * TAU, up = rand() * 2 - 1, flat = Math.sqrt(1 - up * up);
    return { x: flat * Math.cos(a), y: up, z: flat * Math.sin(a), reach: 14 + 46 * rand() ** 2, life: 0.05 + 0.13 * rand(), gain: 0.5 + 1.8 * rand() ** 3 };
  });

  // The same signature again, small enough to go inside a block.
  const mini = signature({ x: -30, y: 11, scale: 0.104, step: 0.4 });
  const nibs = Array.from({ length: 9 }, (_, k) => ({ u: -1 + k / 4, b: Math.exp(gauss() * 0.35) }));
  const wires = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) {
    for (let k = 0; k < 7; k++) wires.push({ a, b: a | bit, off: [gauss(), gauss(), gauss()].map(v => v * 0.55), gain: Math.exp(gauss() * 0.5), p: rand() * TAU });
  }
  const etch = [];
  for (const [face, tint] of [['front', 0.5], ['side', 0.8], ['top', 1.25]]) {
    for (let k = 0; k < 21; k++) etch.push({ face, tint: tint * Math.exp(gauss() * 0.4), at: -1 + 2 * (k + 0.5) / 21, p: rand() * TAU });
  }

  const cy = Math.cos(CHAIN.yaw), sy = Math.sin(CHAIN.yaw), ct = Math.cos(CHAIN.tilt), st = Math.sin(CHAIN.tilt);
  // Block coordinates to the page, seen from a little above: x right, y down, z away.
  const see = (block, x, y, z) => {
    const X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * ct - Z * st, D = Z * ct + y * st;
    const k = CHAIN.eye / (CHAIN.eye + D), mid = width / 2;
    return [mid + (block - mid + X) * k, CHAIN.y + Y * k, D];
  };

  const ax = new Float64Array(N), ay = new Float64Array(N), hot = new Float64Array(N);

  function block(film, x, written, done, flash, bump, reveal) {
    const h = CHAIN.half, corner = (c, off) => see(x, (c & 1 ? h : -h) + off[0], (c & 2 ? h : -h) + off[1], (c & 4 ? h : -h) + off[2]);
    const tint = y => clamp(0.5 - (y - CHAIN.y) / (h * 2.7));
    for (const { a, b, off, gain, p } of wires) {
      const A = corner(a, off), B = corner(b, off), count = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / STEP);
      for (let i = 0; i < count; i++) {
        const f = i / count, y = A[1] + (B[1] - A[1]) * f, near = clamp(0.5 - (A[2] + (B[2] - A[2]) * f) / (h * 3.1));
        const e = reveal * 0.062 * gain * (0.24 + 1.25 * near) * (0.8 + 0.2 * Math.sin(f * 9 + p)) * (0.42 + 0.7 * done + 0.8 * bump + 4.5 * flash), high = tint(y);
        film.dot((A[0] + (B[0] - A[0]) * f) * S, y * S, e * 1.5 * (1 - high) ** 1.3, e * (0.42 + 0.5 * flash), e * 1.5 * high ** 1.3);
      }
    }
    for (const { face, tint: shade, at, p } of etch) {
      const [A, B] = face === 'top' ? [see(x, at * h, -h, -h), see(x, at * h, -h, h)]
        : face === 'side' ? [see(x, h, -h, at * h), see(x, h, h, at * h)] : [see(x, at * h, -h, -h), see(x, at * h, h, -h)];
      const count = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / STEP);
      for (let i = 0; i < count; i++) {
        const f = i / count, y = A[1] + (B[1] - A[1]) * f, high = tint(y);
        const e = reveal * 0.016 * shade * (0.75 + 0.25 * Math.sin(f * 7 + p)) * (0.25 + 0.75 * done + 0.9 * bump + 5 * flash);
        film.dot((A[0] + (B[0] - A[0]) * f) * S, y * S, e * 1.3 * (1 - high), e * 0.5, e * 1.3 * high);
      }
    }
    const last = mini.length * written;
    for (const { u, b } of nibs) {
      const cool = Math.max(0, -u) ** 0.6, warm = Math.max(0, u) ** 0.6;
      for (let i = 0; i < mini.length; i++) {
        const wet = written < 1 ? Math.exp(-Math.abs(last - i) / 30) : 0;
        const e = reveal * 0.2 * b * (i < last ? 0.6 + 0.9 * bump + 2.4 * flash + 3 * wet : 0.07);
        const [X, Y] = see(x, mini[i][0] + u * 0.95, mini[i][1] - u * 0.8, 0);
        film.dot(X * S, Y * S, e * cool, e * 0.75, e * warm);
      }
      const A = see(x - CHAIN.pitch, mini.at(-1)[0] + u * 0.95, mini.at(-1)[1] - u * 0.8, 0), B = see(x, mini[0][0] + u * 0.95, mini[0][1] - u * 0.8, 0);
      const e = reveal * 0.19 * b * (0.3 + 0.35 * done + 0.8 * bump + 1.4 * flash);
      for (const [X, Y] of sweep(A, [A[0] + 18, A[1] - 5], [B[0] - 20, B[1] + 4], B, STEP)) film.dot(X * S, Y * S, e * cool, e * 0.75, e * warm);
    }
    const lit = reveal * (0.5 * done + bump);
    film.glow(x * S, (CHAIN.y - 20) * S, 50, 0.01 * lit + 0.1 * flash, 0.012 * lit + 0.11 * flash, 0.036 * lit + 0.12 * flash);
    film.glow(x * S, (CHAIN.y + 20) * S, 54, 0.045 * lit + 0.12 * flash, 0.012 * lit + 0.1 * flash, 0.05 * flash);
  }

  return function draw(film, t) {
    const head = reached(t);
    const heat = s => {
      let back = head - s, front = 0;
      if (back < 0) { front = Math.exp(back / 7); back += total; }
      return front + 0.86 * Math.exp(-back / 300) + 0.14 * Math.exp(-back / 1500);
    };

    for (let i = 0; i < N; i++) {
      const s = i * STEP;
      const a = NIB + 0.2 * Math.sin(TAU * (s / 760 - t)) + 0.08 * Math.sin(TAU * (s / 287 + t) + 1.3);
      ax[i] = Math.cos(a) * HALF * open[i];
      ay[i] = -Math.sin(a) * HALF * open[i];
      hot[i] = heat(s);
    }

    for (const th of threads) {
      const { u, body, rim, gap, phase, laps, cool, white, warm } = th;
      for (let i = 0; i < N; i++) {
        let f = i * STEP / gap + phase - laps * t;
        f -= Math.floor(f);
        const pulse = f > 0.8 ? ((f - 0.8) / 0.2) ** 2 : 0;
        const h = hot[i];
        const e = 0.036 * body[i] * (0.86 + 1.3 * pulse + 3.1 * h) * (rim ? 3.4 + 5 * h : 1) / (0.35 + 0.65 * open[i]);
        const w = white + h * (rim ? 0.55 : 0.42);
        film.dot((px[i] + u * ax[i]) * S, (py[i] + u * ay[i]) * S, e * cool, e * w, e * warm);
      }
    }

    const endX = ax[N - 1], endY = ay[N - 1];
    const heats = strands.map(({ when }) => Float32Array.from(when, heat));
    for (const { u, base, grain, gap, phase, laps, leaf, within, cool, warm, white } of threads) {
      const { pts, stage, join, nx, ny, n } = strands[leaf], lit = heats[leaf];
      const wide = (level, i) => {
        const roll = level === 3 ? TAU * ((i - join) * STEP / 190 - t) + 0.5 : TAU * (i * STEP / 82 - 2 * t) + leaf;
        return within[level] * TREE.half[level] * (level === 3 ? Math.cos(roll) : 0.3 + 0.7 * Math.cos(roll));
      };
      for (let i = 0; i < n; i++) {
        const level = Math.floor(stage[i]), f = smooth(stage[i] - level);
        const off = level < 0 ? f * wide(0, i) : level === 3 ? wide(3, i) : (1 - f) * wide(level, i) + f * wide(level + 1, i);
        const loose = level < 0 ? 1 - f : 0;
        let g = (run + i * STEP) / gap + phase - laps * t;
        g -= Math.floor(g);
        const pulse = g > 0.8 ? ((g - 0.8) / 0.2) ** 2 : 0, h = lit[i];
        // Every fold mixes the colours of a pair, and all of them together are white.
        const mixed = clamp(stage[i] / 3), pure = 1 - mixed;
        const e = 0.046 * base * (0.85 + 0.2 * Math.sin(i * STEP / 23 + grain) + 1.3 * pulse + 3.6 * h) * smooth((n - i) * STEP / 20);
        const x = pts[i][0] + nx[i] * off + u * endX * loose, y = pts[i][1] + ny[i] * off + u * endY * loose;
        film.dot(x * S, y * S, e * (cool * pure + 0.5 * mixed), e * (white * pure + 0.5 * mixed + 0.45 * h), e * (warm * pure + 0.4 * mixed));
      }
    }

    for (const { level, i, at: [x, y] } of nodes) {
      const h = heat(reached(AT.leaves + (AT.root - AT.leaves) * level / 3)), r = 4.6 + 0.8 * level;
      const tone = level === 3 ? 0 : ((i + 0.5) * 2 ** level / LEAVES) * 2 - 1;
      const e = 0.36 + 1.6 * h, c = Math.max(0, tone) ** 0.7, w = Math.max(0, -tone) ** 0.7;
      for (let a = 0; a < TAU; a += 0.5 / (r * S)) film.dot((x + r * Math.cos(a)) * S, (y + r * Math.sin(a)) * S, e * c, e * 0.55, e * w);
      film.glow(x * S, y * S, 2.8, (0.3 + 2.4 * h) * c, 0.4 + 3 * h, (0.3 + 2.4 * h) * w);
      film.glow(x * S, y * S, 16, 0.18 * h * c, 0.12 * h, 0.18 * h * w);
    }

    const turn = t - AT.move, moves = Math.floor(turn) + glide((turn - Math.floor(turn)) / (AT.moved - AT.move));
    const newest = Math.floor(moves);
    for (let n = newest - 8; n <= newest + 2; n++) {
      const x = CHAIN.active + (n - moves) * CHAIN.pitch, age = t - AT.sealed - n, wait = AT.sealed - AT.block;
      // Each new block is one more confirmation for all the blocks before it.
      let bump = 0;
      for (let m = n + 1; m < n + 11; m++) {
        const since = t - AT.sealed - m - 0.028 * (m - n);
        if (since > 0) bump += Math.exp(-since * 13);
      }
      block(film, x, clamp(1 + age / wait), smooth(1 + age / wait), age > 0 ? Math.exp(-age * 12) : 0, bump, smooth((width + 34 - x) / 80));
      if (age > 0 && age < 0.2) for (const c of chips) {
        const k = age / c.life;
        if (k > 1) continue;
        const out = 26 + c.reach * (1 - (1 - k) ** 2), e = 2 * c.gain * (1 - k) ** 1.5, [X, Y] = see(x, c.x * out, c.y * out, c.z * out);
        film.dot(X * S, Y * S, c.y > 0 ? e : 0, e * 0.6, c.y > 0 ? 0 : e);
      }
    }

    for (const k of sparks) {
      const age = (head - k.i * STEP) / k.life;
      if (age < 0 || age > 1) continue;
      const out = k.reach * (1 - (1 - age) ** 2.2), e = 2.6 * k.gain * (1 - age) ** 1.6;
      const x = px[k.i] + k.u * ax[k.i] + k.vx * out, y = py[k.i] + k.u * ay[k.i] + k.vy * out + 7 * age * age;
      film.dot(x * S, y * S, k.u < 0 ? e : 0, e * 0.5, k.u > 0 ? e : 0);
    }

    if (head > 0 && head < run) {
      const i = Math.min(N - 1, Math.floor(head / STEP));
      for (const u of [-1, 1]) {
        const x = (px[i] + u * ax[i]) * S, y = (py[i] + u * ay[i]) * S;
        const cool = u < 0 ? 1 : 0, warm = 1 - cool;
        film.glow(x, y, 2.7, 7 * cool, 5, 7 * warm);
        film.glow(x, y, 9, 0.35 * cool, 0.12, 0.35 * warm);
      }
    }
  };
}
