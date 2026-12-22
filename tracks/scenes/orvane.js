import { random } from '../film.js';

// Two pools, one flow. What leaves one side arrives on the other.

const TAU = Math.PI * 2;
export const width = 423, height = 190, seconds = 8;
export const fade = { left: 24, right: 24, top: 8, bottom: 8 };

const CX = 211, CY = 95, REACH = 172;

export function scene(S) {
  const rand = random(17);
  const lines = Array.from({ length: 96 }, (_, k) => ({
    u: -1 + 2 * (k + 0.5) / 96, b: Math.exp((rand() - 0.5) * 1.5), p: rand() * TAU, phase: rand(), flows: 1 + Math.floor(rand() * 2), run: 1 + Math.floor(rand() * 2),
  }));

  return function draw(film, t) {
    for (const l of lines) {
      for (let i = 0; i < 1900; i++) {
        const a = TAU * i / 1900, s = Math.sin(a), c = Math.cos(a), k = 1 / (1 + s * s);
        const depth = Math.sin(a + 0.4 * Math.sin(TAU * t));
        const size = 1 - 0.17 * (0.5 + 0.5 * l.u) * (1 + 0.35 * Math.sin(2 * a + TAU * t));
        const x = CX + REACH * size * c * k, y = CY + REACH * 1.18 * size * s * c * k + l.u * 5 * depth * (0.4 + 0.6 * Math.abs(c));
        const side = c * k;
        let f = i / 1900 * l.flows + l.phase - l.run * t;
        f -= Math.floor(f);
        const run = f > 0.86 ? ((f - 0.86) / 0.14) ** 2 : 0;
        const warm = Math.max(0, Math.min(1, 0.5 + side * 0.95)), middle = Math.exp(-((side / 0.22) ** 2));
        const e = 0.052 * l.b * (0.75 + 0.3 * Math.sin(a * 5 + l.p) + 3.2 * run);
        film.dot(x * S, y * S, e * (1 - warm) ** 1.2, e * (0.14 + 0.5 * middle + 0.5 * run), e * warm ** 1.2);
      }
    }
    for (const dir of [-1, 1]) {
      const x0 = CX + dir * 104;
      for (let k = 0; k < 15; k++) {
        const spin = TAU * k / 15 + dir * TAU * t / 3, lean = 0.42;
        for (let a = 0; a < TAU; a += 0.02) {
          const X = 21 * Math.cos(a) * Math.cos(spin), Z = 21 * Math.cos(a) * Math.sin(spin), Y = 21 * Math.sin(a);
          const e = 0.075 * (0.7 + 0.45 * Z / 21);
          film.dot((x0 + X) * S, (CY + Y * Math.cos(lean) + Z * Math.sin(lean)) * S, dir < 0 ? e : 0, e * 0.42, dir > 0 ? e : 0);
        }
      }
      film.glow(x0 * S, CY * S, 5.1, dir < 0 ? 0.9 : 0, 0.7, dir > 0 ? 0.9 : 0);
      film.glow(x0 * S, CY * S, 24, dir < 0 ? 0.16 : 0, 0, dir > 0 ? 0.16 : 0);
    }
  };
}
