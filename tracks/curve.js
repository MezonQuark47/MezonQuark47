// Hobby's splines, the ones METAFONT draws letters with.

const RAD = Math.PI / 180;

function wrap(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
}

function velocity(a, b) {
  const sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b);
  const top = 2 + Math.SQRT2 * (sa - sb / 16) * (sb - sa / 16) * (ca - cb);
  const bottom = 3 * (1 + 0.5 * (Math.sqrt(5) - 1) * ca + 0.5 * (3 - Math.sqrt(5)) * cb);
  return top / bottom;
}

function solve(points, startDir, endDir) {
  const n = points.length - 1;
  const dist = [], chord = [];
  for (let k = 0; k < n; k++) {
    const dx = points[k + 1][0] - points[k][0], dy = points[k + 1][1] - points[k][1];
    dist.push(Math.hypot(dx, dy));
    chord.push(Math.atan2(dy, dx));
  }
  const turn = new Array(n + 1).fill(0);
  for (let k = 1; k < n; k++) turn[k] = wrap(chord[k] - chord[k - 1]);

  const a = new Array(n + 1).fill(0), b = new Array(n + 1).fill(1), c = new Array(n + 1).fill(0), r = new Array(n + 1).fill(0);
  if (startDir == null) { c[0] = 1; r[0] = -turn[1]; }
  else r[0] = wrap(startDir * RAD - chord[0]);
  for (let k = 1; k < n; k++) {
    a[k] = 1 / dist[k - 1];
    b[k] = 2 * (1 / dist[k - 1] + 1 / dist[k]);
    c[k] = 1 / dist[k];
    r[k] = -(2 * turn[k] / dist[k - 1] + turn[k + 1] / dist[k]);
  }
  if (endDir == null) { a[n] = 1; r[n] = 0; }
  else r[n] = wrap(endDir * RAD - chord[n - 1]);

  for (let k = 1; k <= n; k++) {
    const m = a[k] / b[k - 1];
    b[k] -= m * c[k - 1];
    r[k] -= m * r[k - 1];
  }
  const theta = new Array(n + 1);
  theta[n] = r[n] / b[n];
  for (let k = n - 1; k >= 0; k--) theta[k] = (r[k] - c[k] * theta[k + 1]) / b[k];

  const out = [];
  for (let k = 0; k < n; k++) {
    const t = theta[k];
    const f = k + 1 === n ? -theta[n] : -turn[k + 1] - theta[k + 1];
    const u = velocity(t, f) * dist[k], v = velocity(f, t) * dist[k];
    out.push([
      points[k],
      [points[k][0] + u * Math.cos(chord[k] + t), points[k][1] + u * Math.sin(chord[k] + t)],
      [points[k + 1][0] - v * Math.cos(chord[k] - f), points[k + 1][1] - v * Math.sin(chord[k] - f)],
      points[k + 1],
    ]);
  }
  return out;
}

// Each knot is [x, y], [x, y, direction] or [x, y, directionIn, directionOut].
export function hobby(knots) {
  const beziers = [];
  let from = 0;
  for (let k = 1; k < knots.length; k++) {
    if (k < knots.length - 1 && knots[k].length < 3) continue;
    const run = knots.slice(from, k + 1);
    beziers.push(...solve(run, run[0][3] ?? run[0][2], run[run.length - 1][2]));
    from = k;
  }
  return beziers;
}

export function sample(beziers, step) {
  const dense = [];
  for (const [p, q, r, s] of beziers) {
    for (let i = 0; i < 400; i++) {
      const t = i / 400, w = 1 - t;
      const a = w * w * w, b = 3 * w * w * t, c = 3 * w * t * t, d = t * t * t;
      dense.push([a * p[0] + b * q[0] + c * r[0] + d * s[0], a * p[1] + b * q[1] + c * r[1] + d * s[1]]);
    }
  }
  dense.push(beziers[beziers.length - 1][3]);
  const out = [dense[0]];
  let need = step;
  for (let i = 1; i < dense.length; i++) {
    let [x0, y0] = dense[i - 1];
    const [x1, y1] = dense[i];
    let left = Math.hypot(x1 - x0, y1 - y0);
    while (left >= need) {
      const f = need / left;
      x0 += (x1 - x0) * f;
      y0 += (y1 - y0) * f;
      out.push([x0, y0]);
      left -= need;
      need = step;
    }
    need -= left;
  }
  return out;
}

// A cubic, cut into pieces of the same length.
export function sweep(a, b, c, d, step) {
  const dense = Array.from({ length: 201 }, (_, i) => {
    const t = i / 200, w = 1 - t;
    return [0, 1].map(k => w * w * w * a[k] + 3 * w * w * t * b[k] + 3 * w * t * t * c[k] + t * t * t * d[k]);
  });
  const reach = [0];
  for (let i = 1; i < dense.length; i++) reach.push(reach[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const count = Math.max(2, Math.round(reach.at(-1) / step));
  let k = 1;
  return Array.from({ length: count }, (_, i) => {
    const want = reach.at(-1) * i / count;
    while (reach[k] < want) k++;
    const f = (want - reach[k - 1]) / (reach[k] - reach[k - 1]);
    return [0, 1].map(j => dense[k - 1][j] + (dense[k][j] - dense[k - 1][j]) * f);
  });
}
