import { random } from '../film.js';

// The curve is public. The threads that move it come out of nowhere.

const TAU = Math.PI * 2;
export const width = 423, height = 190, seconds = 8;
export const fade = { left: 46, right: 30, top: 14, bottom: 18 };

const price = q => ((1 - 0.7 * q) ** -2 - 1) / ((1 - 0.7) ** -2 - 1);
const at = q => [26 + 366 * q, 166 - 142 * price(q)];

export function scene(S) {
  const rand = random(9);
  const N = 1500, SOLD = 0.93;
  const px = [], py = [];
  for (let i = 0; i < N; i++) { const [x, y] = at(i / (N - 1)); px.push(x); py.push(y); }

  const threads = Array.from({ length: 70 }, (_, k) => {
    const u = -1 + 2 * (k + 0.5) / 70, p = [rand() * TAU, rand() * TAU], b = Math.exp((rand() - 0.5) * 1.7);
    return { u, b, p, gap: 0.3 + rand() * 0.35, phase: rand(), laps: 1 + Math.floor(rand() * 3) };
  });

  const trades = Array.from({ length: 34 }, (_, k) => {
    const q = 0.05 + (SOLD - 0.07) * (k + rand() * 0.8) / 34;
    const sell = rand() < 0.3;
    return {
      q, when: (k * 0.6180339) % 1, sell, reach: 34 + rand() * 46, bend: (rand() - 0.5) * 16,
      lines: Array.from({ length: 5 }, () => [(rand() - 0.5) * 5, 0.5 + rand()]),
    };
  });

  return function draw(film, t) {
    const lit = new Float32Array(N);
    for (const d of trades) {
      const age = ((t - d.when) % 1 + 1) % 1;
      const i0 = d.q * (N - 1), wave = age * 900;
      for (let i = 0; i < N; i++) {
        const far = Math.abs(i - i0);
        lit[i] += 1.5 * Math.exp(-far / 34) * Math.exp(-age * 9) + 0.5 * Math.exp(-(((far - wave) / 26) ** 2)) * Math.exp(-age * 7);
      }
    }
    for (const th of threads) {
      for (let i = 0; i < N; i++) {
        const q = i / (N - 1), a = 0.95 + 0.5 * Math.sin(TAU * (q * 1.4 - t)) + 0.15 * Math.sin(TAU * (q * 3.1 + t));
        const half = 5.6 + 5 * q;
        let f = q / th.gap + th.phase - th.laps * t;
        f -= Math.floor(f);
        const run = f > 0.84 ? ((f - 0.84) / 0.16) ** 2 : 0;
        const e = 0.05 * th.b * (0.85 + 0.3 * Math.sin(q * 31 + th.p[0]) + 1.3 * run + 1.7 * lit[i]) * Math.min(1, (1 - q) / 0.05 + 0.12);
        const x = px[i] + th.u * half * Math.cos(a), y = py[i] - th.u * half * Math.sin(a);
        const steep = 1 + 1.5 * q * q;
        film.dot(x * S, y * S, e * steep * Math.max(0, -th.u) ** 0.6, e * steep * (1 - 0.9 * Math.abs(th.u) ** 0.55 + 0.3 * lit[i]), e * steep * Math.max(0, th.u) ** 0.6);
      }
    }
    for (const d of trades) {
      const [x0, y0] = at(d.q), dir = d.sell ? -1 : 1;
      const age = ((t - d.when) % 1 + 1) % 1, before = 1 - age;
      for (const [off, b] of d.lines) {
        for (let r = 0; r < d.reach; r += 0.45) {
          const k = r / d.reach;
          const coming = before < 0.12 ? Math.exp(-(((r - before / 0.12 * d.reach) / 7) ** 2)) * 3.2 : 0;
          const e = 0.16 * b * ((1 - k) ** 2.4 * (0.75 + 2.2 * Math.exp(-age * 7)) + coming * (1 - k) ** 0.8);
          const x = x0 + off * k + d.bend * k * k, y = y0 + dir * r;
          film.dot(x * S, y * S, d.sell ? 0 : e, e * 0.35, d.sell ? e : 0);
        }
      }
      const flash = 0.5 + 5 * Math.exp(-age * 10);
      film.glow(x0 * S, y0 * S, 1.9, d.sell ? 0 : 0.5 * flash, 0.5 * flash, d.sell ? 0.5 * flash : 0);
      if (age < 0.22) {
        const r = 3 + 90 * age, e = 0.35 * (1 - age / 0.22) ** 2;
        for (let a = 0; a < TAU; a += 0.7 / (r * S)) film.dot((x0 + r * Math.cos(a)) * S, (y0 + r * Math.sin(a)) * S, d.sell ? 0 : e, e * 0.4, d.sell ? e : 0);
      }
    }
  };
}
