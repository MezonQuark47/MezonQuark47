// node legends.js
// Turns the letters and logos on the keys into plain outlines that Blender can read.
// Letters are one unit high, logos fit a box of one unit, both are centred.

import { readFileSync, writeFileSync } from 'node:fs';
import clipper from 'clipper-lib';
import svgpath from 'svgpath';
import { measure, outline } from './type.js';

const here = file => new URL(file, import.meta.url);
const short = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' };
const legends = {};

const bezier = (p, t) => p.length === 1 ? p[0] : bezier(p.slice(1).map((v, i) => p[i] + (v - p[i]) * t), t);

function flatten(commands, steps) {
  const rings = [];
  let ring = [];
  const close = () => { if (ring.length > 2) rings.push(ring); };
  for (const [command, ...values] of commands) {
    const [x, y] = ring.at(-1) ?? [0, 0];
    if (command === 'M') { close(); ring = [values]; }
    else if (command === 'Z') { close(); ring = [ring[0]]; }
    else if (command === 'H') ring.push([values[0], y]);
    else if (command === 'V') ring.push([x, values[0]]);
    else if (command === 'L') ring.push(values);
    else {
      const along = k => [k ? y : x, ...values.filter((_, i) => i % 2 === k)];
      for (let i = 1; i <= steps; i++) ring.push([bezier(along(0), i / steps), bezier(along(1), i / steps)]);
    }
  }
  close();
  return rings.map(r => r.filter(([x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return Math.hypot(x - a, y - b) > 1e-4; })).filter(r => r.length > 2);
}

// The letters of a variable font are made of overlapping strokes. Blender wants one outline.
function union(rings) {
  const whole = rings.map(r => r.map(([x, y]) => ({ X: Math.round(x * 1e6), Y: Math.round(y * 1e6) })));
  const merged = clipper.Clipper.SimplifyPolygons(whole, clipper.PolyFillType.pftNonZero);
  return clipper.Clipper.CleanPolygons(merged, 200).filter(r => r.length > 2).map(r => r.map(p => [p.X / 1e6, p.Y / 1e6]));
}

function grow(rings, step) {
  const offset = new clipper.ClipperOffset(2, 1e3), grown = [];
  offset.AddPaths(rings.map(r => r.map(([x, y]) => ({ X: Math.round(x * 1e6), Y: Math.round(y * 1e6) }))), clipper.JoinType.jtRound, clipper.EndType.etClosedPolygon);
  offset.Execute(grown, step * 1e6);
  return grown.map(r => r.map(p => [p.X / 1e6, p.Y / 1e6]));
}

function text(name, value, weight, stretch) {
  const style = { size: 1 / 0.729, weight, stretch }, width = measure(value, style);
  const commands = outline(value, { ...style, x: -width / 2, y: 0.5 }).map(([command, ...v]) => [short[command], ...v]);
  legends[name] = { width, rings: union(flatten(commands, 10)).map(r => r.map(([x, y]) => [x, -y])) };
}

// 'closed' fills the hairlines of a mark that would only be noise at the size of a key.
function logo(name, closed = 0) {
  const commands = [];
  for (const [, d] of readFileSync(here(`marks/${name}.svg`), 'utf8').matchAll(/<path[^>]*?\sd="([^"]+)"/g))
    svgpath(d).abs().unshort().unarc().iterate(segment => { commands.push([...segment]); });
  let rings = flatten(commands, 8);
  if (closed) for (const step of [closed, -closed]) rings = grow(rings, step);
  const [xs, ys] = [0, 1].map(k => rings.flat().map(p => p[k]));
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], size = Math.max(right - left, bottom - top);
  legends[name] = { width: (right - left) / size, rings: rings.map(r => r.map(([x, y]) => [(x - (left + right) / 2) / size, ((top + bottom) / 2 - y) / size])) };
}

for (const letter of new Set('MEZONQUARK0123456789xBC')) text(letter, letter, 720, 112);
text('dollar', '$', 720, 112);
for (const [name, value] of Object.entries({ role: 'web3 full-stack developer', zk: 'ZK', fhe: 'FHE', mpc: 'MPC', sign: 'sign', deploy: 'deploy', tab: 'tab', braces: '{ }', yes: 'yes', no: 'no' })) text(name, value, 640, 108);
for (const name of ['ethereum', 'solana', 'starknet', 'aleo', 'pharos', 'thru', 'rust', 'solidity', 'react']) logo(name);
logo('swap');
logo('canton', 0.35);
logo('c');

writeFileSync(here('legends.json'), JSON.stringify(legends, (_, v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v) + '\n');
