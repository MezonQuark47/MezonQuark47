import { random } from '../film.js';

// Eight lanterns, all alike. Everyone votes and nobody learns who chose whom.

const TAU = Math.PI * 2, SEATS = 8;
export const width = 423, height = 190, seconds = 8;
export const fade = { left: 24, right: 24, top: 12, bottom: 14 };
export const dark = { inks: [[0.05, 0.42, 1.0], [0.97, 0.97, 1.0], [1.0, 0.42, 0.06]] };
export const light = { inks: [[1.55, 0.72, 0.06], [0.95, 0.92, 0.86], [0.04, 0.72, 1.5]] };

const CX = 211, CY = 104, RING = 172, TILT = 0.4;

export function scene(S) {
  const rand = random(3);
  const threads = Array.from({ length: 26 }, (_, k) => ({
    u: -1 + 2 * (k + 0.5) / 26, b: Math.exp((rand() - 0.5) * 1.6), p: rand() * TAU, lag: rand() * 0.16,
  }));
  const embers = Array.from({ length: 150 }, () => ({ a: rand() * TAU, r: rand() * 7, h: 22 + rand() * 74, when: rand(), sway: rand() * TAU, b: 0.4 + rand() }));
  const flames = [
    { x: 0, tall: 36, wide: 4.2, gain: 0.62, beat: 3, p: 0 },
    { x: -4.5, tall: 22, wide: 3.1, gain: 0.5, beat: 5, p: 2 },
    { x: 4.8, tall: 25, wide: 3.1, gain: 0.5, beat: 4, p: 4 },
  ];
  const ground = Array.from({ length: 9 }, (_, k) => ({ r: RING + (k - 4) * 1.6, b: Math.exp(-(((k - 4) / 2.6) ** 2)) }));

  return function draw(film, t) {
    const turn = TAU * t / SEATS;
    const place = (a, r = RING) => [CX + r * Math.cos(a), CY + r * TILT * Math.sin(a), Math.sin(a)];

    for (const { r, b } of ground) for (let a = 0; a < TAU; a += 0.5 / RING) {
      const [x, y, near] = place(a, r);
      let glow = 0;
      for (let k = 0; k < SEATS; k++) glow += Math.exp((Math.cos(a - turn - TAU * k / SEATS) - 1) * 60);
      const e = 0.07 * b * (0.55 + 0.35 * near) * (0.6 + 2.6 * glow);
      film.dot(x * S, y * S, e * 0.35, e * 0.3, e * (0.35 + glow));
    }

    for (let k = 0; k < SEATS; k++) {
      const a0 = turn + TAU * k / SEATS, a1 = a0 + TAU * 3 / SEATS;
      const [x0, y0, z0] = place(a0), [x1, y1, z1] = place(a1);
      for (const th of threads) {
        const lift = 25 + th.u * 5;
        for (let i = 0; i < 520; i++) {
          const s = i / 519, w = Math.sin(Math.PI * s);
          const fan = th.u * 4.6 * w * Math.sin(s * 3.4 + 0.6 * Math.sin(TAU * t) + 0.5);
          const x = x0 + (x1 - x0) * s + fan, y = y0 + (y1 - y0) * s - lift * w * (0.86 + 0.14 * w) + th.u * 2.2 * w * Math.cos(s * 3.1);
          let f = s * 0.8 - t * 2 + th.lag;
          f -= Math.floor(f);
          const run = Math.exp(-(((f - 0.5) / 0.07) ** 2));
          const near = 0.62 + 0.38 * (z0 + (z1 - z0) * s);
          const e = 0.062 * th.b * near * (0.62 + 0.25 * Math.sin(s * 17 + th.p) + 3.4 * run);
          film.dot(x * S, y * S, e * (0.75 - 0.55 * run), e * (0.35 + 0.6 * run) * (1 - 0.5 * Math.abs(th.u)), e * 0.25 * (1 - w) + e * 0.5 * run);
        }
      }
    }

    for (let k = 0; k < SEATS; k++) {
      const [x, y, near] = place(turn + TAU * k / SEATS);
      const flick = 1 + 0.12 * Math.sin(TAU * (t * 5 + k * 0.37)), size = 1 + 0.22 * near;
      film.glow(x * S, (y - 4) * S, 3.4 * size, 0, 1.3 * flick, 2.7 * flick);
      film.glow(x * S, (y - 6.4) * S, 2.2 * size, 0, 0.7 * flick, 1.9 * flick);
      film.glow(x * S, (y - 4) * S, 15 * size, 0, 0.02, 0.13 * flick);
    }

    for (const m of embers) {
      const age = ((t * 2 + m.when) % 1 + 1) % 1;
      const x = CX + Math.cos(m.a) * m.r * (1 - age * 0.5) + Math.sin(m.sway + age * 7) * 5 * age, y = CY + 4 + Math.sin(m.a) * m.r * TILT - m.h * age;
      const e = 1.5 * m.b * (1 - age) ** 1.7;
      film.dot(x * S, y * S, 0, e * 0.35, e);
      film.dot(x * S + 0.7, y * S + 0.8, 0, e * 0.2, e * 0.7);
    }
    for (const f of flames) {
      const sway = Math.sin(TAU * t * f.beat + f.p);
      for (let i = 0; i < 12; i++) {
        const h = i / 11, lean = (sway * 3 + Math.sin(TAU * (t * 6 - h) + f.p) * 1.5) * h * h;
        const body = Math.sin(Math.PI * (0.22 + 0.78 * h) ** 0.8), e = f.gain * (1 - 0.75 * h);
        film.glow((CX + f.x * (1 - 0.6 * h) + lean) * S, (CY + 8 - f.tall * h) * S, (0.7 + f.wide * body) * S, 0, e * (0.34 - 0.26 * h), e);
      }
    }
    film.glow(CX * S, (CY + 2) * S, 34, 0, 0.03, 0.2);
    film.glow(CX * S, (CY + 6) * S, 6, 0, 0.7, 0.5);
  };
}
