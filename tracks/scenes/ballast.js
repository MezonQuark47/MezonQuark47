import { random } from '../film.js';

// Whatever the sea does, the weight below keeps the mast upright.

const TAU = Math.PI * 2;
export const width = 423, height = 190, seconds = 8;
export const fade = { left: 60, right: 60, top: 10, bottom: 34 };
export const dark = { exposure: 1.9, inks: [[0.01, 0.36, 1.0], [0.9, 0.96, 1.0], [1.0, 0.44, 0.10]] };
export const light = { exposure: 2.9 };

const ROWS = 44, HORIZON = 82, MAST = 224;

export function scene(S) {
  const rand = random(5);
  const rows = Array.from({ length: ROWS }, (_, j) => ({ d: (j + 0.3 + rand() * 0.4) / ROWS, b: Math.exp((rand() - 0.5) * 1.2), p: rand() * TAU }));

  const swell = (x, d, t) => {
    const far = 1 / (0.30 + d), X = (x - 211) * far / 100, Z = far;
    return 0.55 * Math.sin(TAU * (0.31 * X + 0.62 * Z - t)) + 0.3 * Math.sin(TAU * (0.74 * X - 0.41 * Z + 2 * t) + 1) + 0.17 * Math.sin(TAU * (1.5 * X + 1.1 * Z - 3 * t) + 2.4);
  };
  const place = (x, d, t) => HORIZON + 92 * d ** 1.45 - (1.2 + 15 * d ** 1.15) * swell(x, d, t);

  return function draw(film, t) {
    const D = 0.5, water = place(MAST, D, t);
    const tilt = 0.022 * Math.sin(TAU * t + 0.6);
    const lampX = MAST + tilt * 84, lampY = water - 84;
    const beat = 0.92 + 0.08 * Math.sin(TAU * t * 2);

    for (const { d, b, p } of rows) {
      for (let x = 0; x < width; x += 0.5) {
        const y = place(x, d, t), slope = (place(x + 2, d, t) - y) / 2;
        const crest = Math.max(0, swell(x, d, t)) ** 2;
        const near = Math.exp(-(((x - lampX) / (26 + 62 * d)) ** 2)) * Math.exp(-Math.abs(d - D) * 1.6);
        const facing = Math.max(0, (x < lampX ? -slope : slope) + 0.12);
        const e = 0.085 * b * (0.35 + 0.8 * d) * (0.65 + 1.5 * crest + 0.25 * Math.sin(x / 33 + p));
        const glint = 0.6 * b * near * facing * beat;
        film.dot(x * S, y * S, e, e * (0.16 + 1.1 * crest), glint);
      }
    }

    for (let k = -3; k <= 3; k++) {
      for (let h = -58; h < 82; h += 0.4) {
        const under = h < 0, w = under ? 0.9 : 1.25 * (1 - h / 110);
        const x = MAST + tilt * h + k * 0.42 * w, y = water - h;
        const e = (under ? 0.10 * (1 + h / 90) : 0.2) * Math.exp(-k * k / 4);
        film.dot(x * S, y * S, under ? e : 0, e * (under ? 0.8 : 0.8), under ? 0 : e * (0.25 + h / 82));
      }
    }

    for (let k = 0; k < 4; k++) {
      const age = (t * 2 + k / 4) % 1, r = 5 + 44 * age, e = 0.3 * (1 - age) ** 2;
      for (let a = 0; a < TAU; a += 0.6 / (r * S)) film.dot((MAST + r * Math.cos(a)) * S, (water + r * 0.17 * Math.sin(a)) * S, e * 0.3, e * 0.45, e * 0.75);
    }

    const wx = MAST - tilt * 58, wy = water + 62;
    for (let k = 0; k < 24; k++) {
      const spin = TAU * (k / 24) + TAU * t / 6;
      for (let a = 0; a < TAU; a += 0.05) {
        const x = wx + 9.5 * Math.cos(a) * Math.cos(spin), y = wy + 9.5 * Math.sin(a);
        const e = 0.075 * (1 + 0.6 * Math.sin(spin) * Math.cos(a));
        film.dot(x * S, y * S, e * 1.3, e * 1.5, 0);
      }
    }

    film.glow(wx * S, wy * S, 9, 0.25, 0.4, 0);
    film.glow(lampX * S, lampY * S, 3.6, 0, 2.4 * beat, 4.6 * beat);
    film.glow(lampX * S, lampY * S, 15, 0, 0.05, 0.3 * beat);
  };
}
