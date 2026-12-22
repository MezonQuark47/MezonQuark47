import { random } from '../film.js';

// One knot for each contract language. None of them can be pulled into another.

const TAU = Math.PI * 2;
export const width = 846, height = 132, seconds = 10, crf = 32;
export const fade = { left: 4, right: 4, top: 4, bottom: 4 };

const knots = [
  { p: 2, q: 3, tint: 1 }, { p: 2, q: 5, tint: -1 }, { p: 3, q: 4, tint: 0.35 },
  { p: 3, q: 5, tint: -0.35 }, { p: 2, q: 7, tint: 0.75 }, { p: 4, q: 5, tint: -0.75 },
];

export function scene(S) {
  const rand = random(6);
  const lines = Array.from({ length: 24 }, (_, k) => ({ u: -1 + 2 * (k + 0.5) / 24, b: Math.exp((rand() - 0.5) * 1.5), p: rand() * TAU, phase: rand() }));

  return function draw(film, t) {
    knots.forEach(({ p, q, tint }, n) => {
      const cx = 70.5 + 141 * n, cy = 66, size = 53, steps = 520 * p, tube = Math.min(0.27, 0.52 * p / q);
      const turn = TAU * (t * (n % 2 ? -1 : 1) + n / 6), lean = 0.62, cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(turn), st = Math.sin(turn);
      for (const l of lines) for (let i = 0; i < steps; i++) {
        const a = TAU * i / steps, twist = q * a + 0.9;
        const r = 0.72 + tube * Math.cos(q * a) + l.u * 0.062 * Math.cos(twist);
        const X = r * Math.cos(p * a - Math.PI / 2), Y = r * Math.sin(p * a - Math.PI / 2), Z = tube * Math.sin(q * a) + l.u * 0.062 * Math.sin(twist);
        const along = X * ct + Y * st, across = Y * ct - X * st;
        const tipped = across * cl - Z * sl, z2 = across * sl + Z * cl;
        const x1 = along * ct - tipped * st, y2 = along * st + tipped * ct;
        let f = i / steps * 2 + l.phase - 2 * t;
        f -= Math.floor(f);
        const run = f > 0.86 ? ((f - 0.86) / 0.14) ** 2 : 0;
        const near = 0.62 + 0.5 * z2, mix = Math.max(-1, Math.min(1, tint + l.u * 0.75));
        const e = 0.125 * l.b * near * (0.8 + 0.25 * Math.sin(a * 9 + l.p) + 2.6 * run);
        film.dot((cx + x1 * size) * S, (cy + y2 * size) * S, e * Math.max(0, -mix) ** 0.7, e * (1 - 0.82 * Math.abs(mix) ** 0.6 + 0.4 * run), e * Math.max(0, mix) ** 0.7);
      }
    });
  };
}
