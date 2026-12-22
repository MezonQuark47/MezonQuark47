import { random } from '../film.js';

// Bids wait behind the veil. The price comes down until everything is sold,
// and every winner pays the price it stopped at.

const TAU = Math.PI * 2;
export const width = 423, height = 190, seconds = 8;
export const fade = { left: 34, right: 34, top: 44, bottom: 26 };
export const dark = { inks: [[0.02, 0.66, 0.86], [0.92, 0.98, 1.0], [1.0, 0.27, 0.05]] };
export const light = { exposure: 2.6, inks: [[1.5, 0.42, 0.26], [0.95, 0.88, 0.84], [0.03, 0.98, 1.3]] };

const TOP = 26, CLEARS = 108;
const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

export function scene(S) {
  const rand = random(21);
  const strands = Array.from({ length: 400 }, (_, k) => ({ u: (k + rand() * 0.8) / 400, b: Math.exp((rand() - 0.5) * 1.5), hem: rand() * 16, p: rand() * TAU }));
  const bids = Array.from({ length: 46 }, (_, k) => {
    const wins = k < 17;
    return { x: 44 + 335 * ((k * 0.6180339 + 0.13) % 1), y: wins ? TOP + 10 + rand() * (CLEARS - TOP - 22) : CLEARS + 10 + rand() * 48, wins, lag: rand() * 0.06, size: 0.8 + rand() * 0.6 };
  });

  return function draw(film, t) {
    const down = ease((t - 0.04) / 0.42), gone = ease((t - 0.9) / 0.1), here = ease(t / 0.04) * (1 - gone);
    const line = TOP - 6 + (CLEARS - TOP + 6) * down;

    for (const s of strands) {
      const end = 158 + s.hem;
      for (let y = 4; y < end; y += 0.5) {
        const v = y / 170, sway = 5 + 17 * v ** 1.1;
        const fold = TAU * (3.1 * s.u - t) + 1.5 * v, fine = TAU * (7.3 * s.u + t) - 2.2 * v;
        const x = 22 + 380 * s.u + sway * Math.sin(fold) + sway * 0.36 * Math.sin(fine);
        const face = 0.5 + 0.5 * Math.cos(fold + 0.4);
        const lamp = here * Math.exp(-Math.abs(y - line) / 9);
        const e = 0.052 * s.b * (0.3 + 1.05 * face ** 2) * (0.7 + 0.3 * Math.sin(y / 27 + s.p)) * (y > end - 14 ? (end - y) / 14 : 1);
        film.dot(x * S, y * S, e * (1 - 0.35 * face), e * 0.42 * face + e * lamp * 0.8, e * lamp * 2.4);
      }
    }

    for (const b of bids) {
      const passed = Math.exp(-(((line - b.y) / 5) ** 2)) * here;
      const settle = b.wins ? ease((t - 0.5 - b.lag) / 0.16) : 0;
      const y = b.y + (CLEARS - b.y) * settle;
      const won = b.wins ? ease((t - 0.45 - b.lag) / 0.05) * (1 - gone) : 0;
      const e = 0.10 + 0.55 * passed + 2.4 * won;
      film.glow(b.x * S, y * S, 2.7 * b.size, e * (1 - won) * 0.6, e * 0.7, e * won);
      film.glow(b.x * S, y * S, 9 * b.size, 0, 0, 0.16 * won);
      if (settle > 0 && settle < 1) for (let k = 0; k < 40; k++) film.dot(b.x * S, (b.y + (y - b.y) * k / 40) * S, 0, 0.1, 0.3 * k / 40);
    }

    for (let x = 14; x < width - 14; x += 0.4) {
      const hum = 0.9 + 0.1 * Math.sin(x / 9 + TAU * t * 3);
      for (const [off, e] of [[0, 1], [-0.5, 0.45], [0.5, 0.45]]) film.dot(x * S, (line + off) * S, 0, 0.5 * e * here * hum, 0.95 * e * here * hum);
    }
  };
}
