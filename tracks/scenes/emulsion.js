import { random } from '../film.js';

// Bristol, 1947: a pion slows down in a photographic plate, stops, and turns
// into a muon that always runs the same distance. The electron at the end is a
// small cheat, plates could not hold one until 1949.

const TAU = Math.PI * 2;
export const width = 846, height = 118, seconds = 12, still = 0.7;
export const fade = { left: 30, right: 30, top: 14, bottom: 14 };

const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

export function scene(S) {
  const rand = random(1947);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(TAU * rand());

  function track(x, y, a, length, { stops, shake, thin = 1 }) {
    const grains = [];
    let s = 0;
    while (s < length) {
      const left = (length - s) / length;
      const gap = (stops ? 0.8 + 3.4 * left ** 0.8 : 5) * thin;
      const d = gap * (0.35 - 0.65 * Math.log(1 - rand()));
      a += gauss() * shake * Math.sqrt(d) * (stops ? 0.35 + 0.9 * (1 - left) ** 2 : 1);
      x += Math.cos(a) * d;
      y += Math.sin(a) * d;
      s += d;
      grains.push({ x: x + gauss() * 0.5, y: y + gauss() * 0.5, s, r: 1.15 + rand() * 0.8 + (stops ? 0.55 * (1 - left) : 0), b: 0.8 + rand() * 0.9 });
    }
    return { grains, x, y, a, length };
  }

  const pion = track(-10, 40, 0.07, 318, { stops: true, shake: 0.016 });
  const muon = track(pion.x, pion.y, -0.10, 330, { stops: true, shake: 0.02 });
  const electron = track(muon.x, muon.y, -0.30, 260, { stops: false, shake: 0.012 });
  const fog = Array.from({ length: 420 }, () => ({ x: rand() * width, y: rand() * height, r: 0.9 + rand() * 0.6, b: 0.12 + 0.3 * rand() ** 2 }));

  const legs = [[pion, 0.02, 0.24, 1], [muon, 0.30, 0.28, 0], [electron, 0.60, 0.09, -1]];

  return function draw(film, t) {
    const rest = 1 - 0.8 * ease((t - 0.9) / 0.1) - 0.8 * (1 - ease(t / 0.02));
    for (const g of fog) film.glow(g.x * S, g.y * S, g.r, 0, g.b, 0);
    for (const [leg, start, takes, tone] of legs) {
      const front = (t - start) / takes * leg.length;
      for (const g of leg.grains) {
        const since = (front - g.s) / leg.length * takes * seconds;
        const fresh = since > 0 ? Math.exp(-since * 2.2) : 0, shown = since > 0 ? Math.max(0.2, rest) : 0.2;
        const e = g.b * (1.5 * shown + 4.5 * fresh);
        film.glow(g.x * S, g.y * S, g.r * (1 + 0.25 * fresh), tone < 0 ? e * 0.8 : 0, e * (tone ? 0.6 : 1), tone > 0 ? e * 0.8 : 0);
      }
    }
  };
}
