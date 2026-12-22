// A sheet of film. Scenes expose it one grain at a time in three inks
// (cool, white, warm); develop() turns the same exposure into light on a
// dark page or ink on a white one.

export const clamp = v => Math.min(1, Math.max(0, v));
export const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };

export class Film {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.sharp = new Float32Array(width * height * 3);
    this.halfWidth = Math.ceil(width / 2);
    this.halfHeight = Math.ceil(height / 2);
  }

  clear() {
    this.sharp.fill(0);
  }

  dot(x, y, cool, white, warm) {
    splat(this.sharp, this.width, this.height, x, y, cool, white, warm);
  }

  glow(x, y, radius, cool, white, warm) {
    const reach = Math.ceil(radius * 3), edge = Math.exp(-9), { sharp, width, height } = this;
    const x0 = Math.max(0, Math.floor(x - reach)), x1 = Math.min(width - 1, Math.ceil(x + reach));
    const y0 = Math.max(0, Math.floor(y - reach)), y1 = Math.min(height - 1, Math.ceil(y + reach));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const dx = px + 0.5 - x, dy = py + 0.5 - y;
      const k = Math.exp(-(dx * dx + dy * dy) / (radius * radius)) - edge;
      if (k <= 0) continue;
      const i = (py * width + px) * 3;
      sharp[i] += cool * k; sharp[i + 1] += white * k; sharp[i + 2] += warm * k;
    }
  }
}

function splat(px, w, h, x, y, a, b, c) {
  x -= 0.5;
  y -= 0.5;
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= w - 1 || yi >= h - 1) return;
  const fx = x - xi, fy = y - yi;
  let i = (yi * w + xi) * 3;
  let k = (1 - fx) * (1 - fy);
  px[i] += a * k; px[i + 1] += b * k; px[i + 2] += c * k;
  k = fx * (1 - fy);
  px[i + 3] += a * k; px[i + 4] += b * k; px[i + 5] += c * k;
  i += w * 3;
  k = (1 - fx) * fy;
  px[i] += a * k; px[i + 1] += b * k; px[i + 2] += c * k;
  k = fx * fy;
  px[i + 3] += a * k; px[i + 4] += b * k; px[i + 5] += c * k;
}

function shrink(src, w, h) {
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2);
  const mid = new Float32Array(W * h * 3), out = new Float32Array(W * H * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < W; x++) {
      const a = Math.max(0, 2 * x - 1), b = 2 * x, c = Math.min(w - 1, 2 * x + 1), d = Math.min(w - 1, 2 * x + 2);
      const o = (y * W + x) * 3, r = y * w;
      for (let k = 0; k < 3; k++) mid[o + k] = (src[(r + a) * 3 + k] + 3 * src[(r + b) * 3 + k] + 3 * src[(r + c) * 3 + k] + src[(r + d) * 3 + k]) / 8;
    }
  }
  for (let y = 0; y < H; y++) {
    const a = Math.max(0, 2 * y - 1) * W * 3, b = Math.min(h - 1, 2 * y) * W * 3, c = Math.min(h - 1, 2 * y + 1) * W * 3, d = Math.min(h - 1, 2 * y + 2) * W * 3;
    const o = y * W * 3;
    for (let i = 0; i < W * 3; i++) out[o + i] = (mid[a + i] + 3 * mid[b + i] + 3 * mid[c + i] + mid[d + i]) / 8;
  }
  return out;
}

function grow(src, w, h, W, H, out, gain) {
  const mid = new Float32Array(W * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < W; x++) {
      const near = x >> 1, far = Math.min(w - 1, Math.max(0, near + (x & 1 ? 1 : -1)));
      const o = (y * W + x) * 3, n = (y * w + near) * 3, f = (y * w + far) * 3;
      for (let k = 0; k < 3; k++) mid[o + k] = 0.75 * src[n + k] + 0.25 * src[f + k];
    }
  }
  for (let y = 0; y < H; y++) {
    const near = y >> 1, far = Math.min(h - 1, Math.max(0, near + (y & 1 ? 1 : -1)));
    const o = y * W * 3, n = near * W * 3, f = far * W * 3;
    for (let i = 0; i < W * 3; i++) out[o + i] += gain * (0.75 * mid[n + i] + 0.25 * mid[f + i]);
  }
}

function pyramid(film) {
  const sizes = [[film.halfWidth, film.halfHeight]];
  const levels = [shrink(film.sharp, film.width, film.height)];

  for (let k = 1; k < 6; k++) {
    const [w, h] = sizes[k - 1];
    levels.push(shrink(levels[k - 1], w, h));
    sizes.push([Math.ceil(w / 2), Math.ceil(h / 2)]);
  }
  return { levels, sizes };
}

function halo({ levels, sizes }, weights) {
  let k = levels.length - 1;
  let acc = levels[k].map(v => v * weights[k]);
  while (k-- > 0) {
    const next = levels[k].map(v => v * weights[k]);
    grow(acc, sizes[k + 1][0], sizes[k + 1][1], sizes[k][0], sizes[k][1], next, 1);
    acc = next;
  }
  return acc;
}

const STEPS = 4096, REACH = 12;

function curveTable(fn) {
  const t = new Float32Array(STEPS + 1);
  for (let i = 0; i <= STEPS; i++) t[i] = fn(i / STEPS * REACH);
  return t;
}

const light = curveTable(v => Math.pow(1 - Math.exp(-v), 1 / 1.55));
// The faintest wash stays bare paper, or the encoder turns it into tinted blocks.
const ink = curveTable(v => Math.exp(-Math.max(0, v - 0.014)));

// Fades the outermost pixels into the page so the picture has no border.
export function vignette(width, height, { left = 0, right = 0, top = 0, bottom = 0 }) {
  const cols = Float32Array.from({ length: width }, (_, x) => (left ? smooth(x / left) : 1) * (right ? smooth((width - 1 - x) / right) : 1));
  const rows = Float32Array.from({ length: height }, (_, y) => (top ? smooth(y / top) : 1) * (bottom ? smooth((height - 1 - y) / bottom) : 1));
  return { cols, rows };
}

export function develop(film, looks, fade, captions = []) {
  const { width, height, sharp, halfWidth, halfHeight } = film;
  const stack = pyramid(film);
  return looks.map(({ mode, page, inks, exposure, glow, text }) => {
    const out = new Uint16Array(width * height * 3);
    const wash = halo(stack, glow);
    const table = mode === 'light' ? light : ink;
    const [c, n, w] = inks;
    const scale = STEPS / REACH;
    for (let y = 0; y < height; y++) {
      const ny = y >> 1, fy = Math.min(halfHeight - 1, Math.max(0, ny + (y & 1 ? 1 : -1)));
      for (let x = 0; x < width; x++) {
        const nx = x >> 1, fx = Math.min(halfWidth - 1, Math.max(0, nx + (x & 1 ? 1 : -1)));
        const a = (ny * halfWidth + nx) * 3, b = (ny * halfWidth + fx) * 3, d = (fy * halfWidth + nx) * 3, e = (fy * halfWidth + fx) * 3;
        const i = (y * width + x) * 3;
        const k = exposure * fade.cols[x] * fade.rows[y];
        const v0 = k * (sharp[i] + 0.5625 * wash[a] + 0.1875 * (wash[b] + wash[d]) + 0.0625 * wash[e]);
        const v1 = k * (sharp[i + 1] + 0.5625 * wash[a + 1] + 0.1875 * (wash[b + 1] + wash[d + 1]) + 0.0625 * wash[e + 1]);
        const v2 = k * (sharp[i + 2] + 0.5625 * wash[a + 2] + 0.1875 * (wash[b + 2] + wash[d + 2]) + 0.0625 * wash[e + 2]);
        for (let q = 0; q < 3; q++) {
          const s = Math.min(STEPS - 1, (v0 * c[q] + v1 * n[q] + v2 * w[q]) * scale);
          const j = s | 0, t = table[j] + (table[j + 1] - table[j]) * (s - j);
          const value = mode === 'light' ? page[q] + (255 - page[q]) * t : page[q] * t;
          out[i + q] = Math.min(65535, value * 257);
        }
      }
    }
    for (const { cover, tone } of captions) {
      for (let i = 0; i < cover.length; i++) {
        const a = cover[i];
        if (a) for (let q = 0; q < 3; q++) out[i * 3 + q] += (text[tone][q] * 257 - out[i * 3 + q]) * a;
      }
    }
    return out;
  });
}

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
