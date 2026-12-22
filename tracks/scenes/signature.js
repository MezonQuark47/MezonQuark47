import { random } from '../film.js';
import { signature } from '../signature.js';

// A meson writes the name: a quark on one edge of the ribbon, an antiquark on
// the other, and the field stretched between them. Then it breaks up.

const TAU = Math.PI * 2;
const NIB = 40 * Math.PI / 180;
const HALF = 13.5;
const THREADS = 150;
const STEP = 0.5;

export const width = 846, height = 470, seconds = 8;
export const fade = { left: 110, right: 60, top: 40, bottom: 60 };

export const captions = [
  { tone: 'strong', size: 24, weight: 560, stretch: 108, x: 1, y: 374, text: 'Nobody has ever seen a quark on its own.' },
  { tone: 'strong', size: 24, weight: 560, stretch: 108, x: 1, y: 405, text: 'You only ever see the tracks.' },
  { tone: 'quiet', size: 15.5, x: 1, y: 439, text: 'I build onchain apps that work the same way: a trade without the trader,' },
  { tone: 'quiet', size: 15.5, x: 1, y: 461, text: 'a verdict without the votes, a price without the bids.' },
];

export function scene(S) {
  const rand = random(47);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(TAU * rand());

  const pen = signature({ x: 86, y: 292, step: STEP });
  const lead = [];
  {
    const [x0, y0] = pen[0], [x1, y1] = pen[4];
    let a = Math.atan2(y1 - y0, x1 - x0), x = x0, y = y0;
    for (let i = 0; i < 360; i++) {
      a += 0.0009;
      x -= Math.cos(a) * STEP;
      y -= Math.sin(a) * STEP;
      lead.unshift([x, y]);
    }
  }
  const path = [...lead, ...pen], N = path.length, L = lead.length;
  const px = Float64Array.from(path, p => p[0]), py = Float64Array.from(path, p => p[1]);
  const open = Float64Array.from({ length: N }, (_, i) => i < L ? 1 + 3.2 * ((L - i) / L) ** 1.7 : 1);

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
      u, body, rim: edge > 0.975,
      gap: 420 + rand() * 520, phase: rand(), laps: 2 + Math.floor(rand() * 3),
      cool: Math.max(0, -u) ** 0.62, warm: Math.max(0, u) ** 0.62, white: 1 - 0.93 * edge ** 0.55,
    };
  });

  const [ex, ey] = pen[pen.length - 1], [bx, by] = pen[pen.length - 9];
  const heading = Math.atan2(ey - by, ex - bx);

  // Range and curvature follow the momentum; slow particles leave more behind.
  function flight([u, turn, radius, laps, angle, climb, level]) {
    const power = 0.62, count = Math.floor(laps * TAU * radius * (1 - power) / STEP);
    const xs = [], ys = [], as = [];
    let x = 0, y = 0, a = heading + angle;
    for (let n = 0; n < count; n++) {
      const r = radius * (1 - n / count) ** power;
      if (r < 1.3) break;
      a += turn * STEP / r * Math.min(1, n * STEP / 30);
      x += Math.cos(a) * STEP;
      y += Math.sin(a) * STEP;
      xs.push(x); ys.push(y); as.push(a);
    }
    const n = xs.length, lines = 6 + Math.floor(rand() * 5), belly = Math.min(7, 1.2 + radius * 0.045);
    return Array.from({ length: lines }, (_, m) => {
      const side = (m / (lines - 1) - 0.5) * 2, wander = rand() * TAU, own = { xs: new Float32Array(n), ys: new Float32Array(n), glow: new Float32Array(n) };
      for (let i = 0; i < n; i++) {
        const done = i / n, off = side * belly * Math.sin(Math.PI * done ** 0.75) * (1 + 0.25 * Math.sin(i * STEP / 90 + wander));
        own.xs[i] = xs[i] - Math.sin(as[i]) * off;
        own.ys[i] = ys[i] + Math.cos(as[i]) * off;
        own.glow[i] = 0.55 + 0.7 * done ** 2 + 1.5 * Math.exp(-(n - i) * STEP / 26);
      }
      const grains = [];
      for (let i = 0; i < n;) {
        i += Math.floor(3 - Math.log(1 - rand()) * 26 * (1.4 - i / n));
        if (i < n) grains.push([i, gauss() * 0.4, gauss() * 0.4, 0.4 + rand() ** 2 * 2.2]);
      }
      return { ...own, u: u + side * 0.05, turn, climb, n, grains, gain: level * (0.6 + 0.6 * rand()) };
    });
  }

  const flights = [
    // u, turn, radius, laps, angle, climb, level
    [0.95, 1, 64, 4.0, 0.35, 0.10, 1], [0.86, 1, 112, 2.6, -0.62, -0.10, 0.8],
    [0.78, 1, 36, 4.6, 0.95, 0.06, 1], [0.7, 1, 88, 3.2, -0.05, 0.16, 0.8],
    [0.6, 1, 18, 5.2, -0.1, -0.05, 1.1], [0.5, 1, 640, 0.24, 0.52, 0.2, 0.9],
    [0.42, 1, 900, 0.16, 0.10, 0.1, 0.8], [0.32, 1, 25, 4.4, 1.5, 0.05, 1],
    [-0.95, -1, 52, 3.9, 0.55, -0.10, 1], [-0.86, -1, 128, 2.4, 0.62, 0.14, 0.8],
    [-0.78, -1, 30, 4.6, -0.1, 0.06, 1], [-0.7, -1, 560, 0.3, -0.42, -0.18, 0.8],
    [-0.6, -1, 15, 5, 0.75, 0.05, 1.1], [-0.5, -1, 860, 0.2, -0.22, -0.2, 0.9],
    [-0.42, -1, 80, 3.1, -0.05, -0.08, 0.9], [-0.22, -1, 420, 0.42, -0.85, -0.14, 0.7],
  ].flatMap(flight);

  // Electrons knocked loose along the way curl up in the field.
  const curls = [0.075, 0.19, 0.3, 0.41, 0.53, 0.66, 0.77, 0.9].map((at, k) => {
    const i = L + Math.floor(at * pen.length);
    const side = k % 2 ? 1 : -1;
    const r0 = 9 + rand() * 13, count = Math.floor((2.2 + rand() * 1.4) * TAU * r0 * 0.4 / 0.4);
    const pts = [];
    let a = Math.atan2(py[i + 6] - py[i - 6], px[i + 6] - px[i - 6]) + side * (0.4 + rand() * 0.7), x = 0, y = 0;
    for (let n = 0; n < count; n++) {
      const r = r0 * (1 - n / count) ** 0.6;
      if (r < 1) break;
      a += side * 0.4 / r;
      x += Math.cos(a) * 0.4;
      y += Math.sin(a) * 0.4;
      pts.push([x, y]);
    }
    return { i, side, pts, gain: 0.7 + rand() * 0.5 };
  });

  const sparks = Array.from({ length: 620 }, () => {
    const i = L + Math.floor(rand() * (N - L)), a = rand() * TAU;
    return { i, u: rand() * 2 - 1, vx: Math.cos(a), vy: Math.sin(a), reach: 5 + 34 * rand() ** 2.4, life: 60 + 330 * rand(), gain: 0.5 + 1.6 * rand() ** 3 };
  });

  const beam = Array.from({ length: 15 }, () => {
    const y = 30 + rand() * (height - 60), bend = (rand() - 0.5) * 0.0002, slope = (rand() - 0.5) * 0.05;
    const grains = [];
    for (let x = -10; x < width + 10;) {
      x += 1.4 - Math.log(1 - rand()) * 7;
      grains.push([x, y + slope * x + bend * x * x + gauss() * 0.4, 0.4 + rand()]);
    }
    return { grains, gain: 0.05 + 0.13 * rand() ** 2, gap: 300 + rand() * 300, phase: rand(), laps: 1 + Math.floor(rand() * 2), depth: rand() * 2 - 1 };
  });

  const run = N * STEP, total = run + 1150, start = -160;
  const ax = new Float64Array(N), ay = new Float64Array(N), hot = new Float64Array(N);

  return function draw(film, t) {
    const head = start + t * total;
    const heat = s => {
      let back = head - s;
      if (back < 0) {
        const front = Math.exp(back / 7);
        back += total;
        return front + 0.86 * Math.exp(-back / 300) + 0.14 * Math.exp(-back / 1500);
      }
      return 0.86 * Math.exp(-back / 300) + 0.14 * Math.exp(-back / 1500);
    };
    const yaw = Math.sin(TAU * t) * 0.10, pitch = Math.cos(TAU * t) * 0.07;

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

    const at = N - 1;
    for (const f of flights) {
      const { u, turn, climb, xs, ys, glow, n, grains, gain } = f;
      const sx = ex + u * ax[at], sy = ey + u * ay[at];
      const cool = turn < 0 ? 1 : 0, warm = 1 - cool;
      for (let i = 0; i < n; i++) {
        const h = heat(run + i * STEP * 1.15);
        const part = Math.min(1, i * STEP / 70);
        const e = 0.105 * glow[i] * gain * (0.62 + 5.2 * h);
        const both = e * 0.25 * (1 - part);
        film.dot((sx + xs[i] + climb * i * STEP * yaw) * S, (sy + ys[i] + climb * i * STEP * pitch) * S,
          e * cool * part + both, e * (0.5 - 0.42 * part + 0.5 * h), e * warm * part + both);
      }
      for (const [i, dx, dy, b] of grains) {
        const h = heat(run + i * STEP * 1.15);
        const e = 0.5 * b * gain * (0.6 + 3.4 * h) * Math.min(1, i / 60);
        film.dot((sx + xs[i] + climb * i * STEP * yaw + dx) * S, (sy + ys[i] + climb * i * STEP * pitch + dy) * S, e * cool, e * 0.45, e * warm);
      }
    }

    for (const { i, side, pts, gain } of curls) {
      const lit = heat(i * STEP);
      for (let k = 0; k < pts.length; k++) {
        const along = k / pts.length;
        const e = 0.13 * gain * (0.12 + 4.2 * lit) * (0.35 + 1.2 * along * along);
        film.dot((px[i] + pts[k][0]) * S, (py[i] + pts[k][1]) * S, side < 0 ? e : 0, e * 0.35, side > 0 ? e : 0);
      }
    }

    for (const k of sparks) {
      const age = (head - k.i * STEP) / k.life;
      if (age < 0 || age > 1) continue;
      const out = k.reach * (1 - (1 - age) ** 2.2), e = 2.6 * k.gain * (1 - age) ** 1.6;
      const x = px[k.i] + k.u * ax[k.i] + k.vx * out, y = py[k.i] + k.u * ay[k.i] + k.vy * out + 7 * age * age;
      film.dot(x * S, y * S, k.u < 0 ? e : 0, e * 0.5, k.u > 0 ? e : 0);
    }

    for (const b of beam) {
      for (const [x, y, g] of b.grains) {
        let f = x / b.gap + b.phase - b.laps * t;
        f -= Math.floor(f);
        const e = b.gain * g * (0.6 + (f > 0.88 ? 3.4 * (f - 0.88) / 0.12 : 0));
        film.dot((x + b.depth * 70 * yaw) * S, (y + b.depth * 70 * pitch) * S, e * 0.9, e, 0);
      }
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
