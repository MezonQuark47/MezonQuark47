import { random } from '../film.js';

// Each drop is a yes or a no. Enough of them and the odds draw themselves.

const TAU = Math.PI * 2, ROWS = 9;
export const width = 423, height = 190, seconds = 8;
export const fade = { left: 14, right: 14, top: 8, bottom: 10 };
export const dark = { inks: [[0.08, 0.52, 1.0], [1.0, 0.97, 0.90], [1.0, 0.56, 0.04]] };
export const light = { inks: [[1.5, 0.62, 0.06], [0.92, 0.92, 0.92], [0.02, 0.50, 1.7]] };

const CX = 211, TOP = 16, DX = 35, DY = 13.6;

export function scene(S) {
  const rand = random(31);
  const hop = 26;
  const drops = Array.from({ length: 170 }, (_, k) => {
    const xs = [], ys = [], yes = [];
    let x = CX, slot = 0;
    const wobble = (rand() - 0.5) * 5;
    for (let r = 0; r < ROWS; r++) {
      const side = rand() < 0.5 ? -1 : 1;
      slot += side;
      const x1 = CX + slot * DX / 2 + (r < ROWS - 1 ? (rand() - 0.5) * 5 : (rand() - 0.5) * (DX - 9));
      for (let i = 0; i < hop; i++) {
        const s = i / hop;
        xs.push(x + (x1 - x) * s + wobble * 0.3 * Math.sin(Math.PI * s));
        ys.push(TOP + (r + s * s * 0.72 + s * 0.28) * DY - 9 * s * (1 - s) * (0.8 + 0.4 * rand()));
        yes.push(side);
      }
      x = x1;
    }
    const land = ys[ys.length - 1] + 1;
    for (let i = 1; i <= 34; i++) { xs.push(x); ys.push(land + 24 * (i / 34) ** 1.6); yes.push(yes[yes.length - 1]); }
    return { xs, ys, yes, slot, when: (k * 0.6180339) % 1, b: Math.exp((rand() - 0.5) * 1.1), n: xs.length };
  });
  for (const d of drops) for (let pass = 0; pass < 2; pass++) for (let i = 1; i < d.n - 1; i++) d.ys[i] = (d.ys[i - 1] + 2 * d.ys[i] + d.ys[i + 1]) / 4;

  const floor = TOP + ROWS * DY + 42;
  const pile = new Map();
  for (const d of drops) pile.set(d.slot, (pile.get(d.slot) ?? 0) + 1);
  const most = Math.max(...pile.values());

  return function draw(film, t) {
    const FALL = 0.34;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c <= r; c++) {
      const x = CX + (c - r / 2) * DX, y = TOP + r * DY + 3.4;
      for (let k = 0; k < 6; k++) for (let s = 0; s < 1; s += 0.09) {
        const a = TAU * (k / 6) + TAU / 12, b = a + TAU / 6;
        const e = 0.17;
        film.dot((x + 2.7 * (Math.cos(a) * (1 - s) + Math.cos(b) * s)) * S, (y + 2.7 * (Math.sin(a) * (1 - s) + Math.sin(b) * s)) * S, 0, e * 0.5, e);
      }
    }

    for (const d of drops) {
      const age = ((t - d.when) % 1 + 1) % 1, head = age / FALL * d.n;
      for (let i = 0; i < d.n - 1; i++) {
        const back = head - i, trail = back > 0 ? Math.exp(-back / 26) : 0;
        const e = 0.034 * d.b * (0.8 + 16 * trail) * Math.min(1, (d.n - i) / 34);
        const yes = d.yes[i] > 0;
        for (let q = 0; q < 1; q += 0.34) {
          const x = d.xs[i] + (d.xs[i + 1] - d.xs[i]) * q, y = d.ys[i] + (d.ys[i + 1] - d.ys[i]) * q;
          film.dot(x * S, y * S, yes ? 0 : e, e * (0.28 + 0.5 * trail), yes ? e : 0);
        }
      }
      if (head < d.n - 1) {
        const i = head | 0, f = head - i, x = d.xs[i] + (d.xs[i + 1] - d.xs[i]) * f, y = d.ys[i] + (d.ys[i + 1] - d.ys[i]) * f;
        film.glow(x * S, y * S, 2.3, 0, 2, 3.2);
      }
    }

    for (const [slot, count] of pile) {
      const tall = 34 * count / most, x0 = CX + slot * DX / 2;
      let fresh = 0;
      for (const d of drops) if (d.slot === slot) { const since = ((t - d.when) % 1 + 1) % 1 - FALL; if (since > 0) fresh += Math.exp(-since * 16); }
      const side = Math.max(-1, Math.min(1, slot / 5));
      for (let k = 0; k < 24; k++) {
        const x = x0 + (k - 11.5) / 11.5 * (DX / 2 - 3.2);
        for (let h = 0; h < tall; h += 0.5) {
          const e = 0.10 * (0.45 + 0.75 * h / tall) * (1 + 1.1 * fresh * Math.exp(-(tall - h) / 6));
          film.dot(x * S, (floor - h) * S, e * Math.max(0, -side), e * (0.35 + 0.5 * (1 - Math.abs(side))), e * (0.25 + Math.max(0, side)));
        }
      }
    }
  };
}
