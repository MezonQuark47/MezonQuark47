import { random } from '../film.js';

// An engraver's rosette. Copper turns green as the air goes round it.

const TAU = Math.PI * 2;
export const width = 423, height = 190, seconds = 10;
export const fade = { left: 8, right: 8, top: 4, bottom: 4 };
export const dark = { inks: [[0.02, 0.72, 0.52], [0.98, 0.95, 0.90], [1.0, 0.36, 0.12]] };
export const light = { inks: [[1.35, 0.36, 0.62], [0.90, 0.92, 0.95], [0.10, 0.92, 1.35]] };

const CY = 95;

const pieces = [
  { x: 211, r: 86, rings: [[12, 0.715, 0.27, 1, 62], [6, 0.29, 0.13, -2, 36]] },
  { x: 72, r: 50, rings: [[8, 0.66, 0.30, -1, 40], [4, 0.23, 0.12, 2, 22]] },
  { x: 350, r: 50, rings: [[5, 0.60, 0.36, 1, 44], [10, 0.17, 0.07, -1, 18]] },
];

export function scene(S) {
  const rand = random(12);
  for (const piece of pieces) piece.lines = piece.rings.map(([, , , , count]) => Array.from({ length: count }, (_, k) => ({ p: TAU * k / count, b: Math.exp((rand() - 0.5) * 0.9) })));

  return function draw(film, t) {
    for (const { x: cx, r: size, rings, lines } of pieces) rings.forEach(([lobes, base, swing, dir], j) => {
      const spin = dir * TAU * t / lobes, step = 0.45 / size;
      const gain = 0.078 * (size / 86) ** 0.35;
      for (const { p, b } of lines[j]) for (let a = 0; a < TAU; a += step) {
        const wave = Math.sin(lobes * a + p) * (0.82 + 0.18 * Math.cos(2 * p));
        const r = size * (base + swing * wave), at = a + spin;
        const x = cx + r * Math.cos(at), y = CY + r * Math.sin(at);
        const green = 0.5 + 0.5 * Math.sin(at - TAU * t + 0.7 * Math.sin(2 * at) - (cx - 211) / 90);
        const e = gain * b * (0.7 + 0.6 * wave * wave), front = Math.exp(-(((green - 0.5) / 0.13) ** 2));
        film.dot(x * S, y * S, e * green ** 1.3, e * (0.16 + 0.75 * front), e * (1 - green) ** 1.3);
      }
    });
  };
}
