// node film.js <folder with the frames> [scene ...]
// Turns the rendered frames into animated AVIFs with round corners, and one still each for browsers that cannot play them.
// The name of an app is set over its film here, so changing it does not need a new render.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows } from './projects.js';
import { outline, rasterize } from './type.js';

const SCALE = 2, FPS = 30, RADIUS = 14, IVORY = [255, 243, 223], NIGHT = '0x070d3a';
const assets = fileURLToPath(new URL('../assets/', import.meta.url));
// Two keys in one row take half a page each. The gap between them is part of their pictures, as clear space.
const shapes = {
  page: { width: 846, across: 846, left: 0 },
  left: { width: 406, across: 423, left: 0 },
  right: { width: 406, across: 423, left: 17 },
};
const scenes = [
  { scene: 'keyboard', height: 490, crf: 24, ...shapes.page },
  ...rows.flatMap(row => row.map(({ scene, name, wide }, i) => ({ scene, name, height: wide ? 330 : 300, crf: 20, ...shapes[wide ? 'page' : ['left', 'right'][i]] }))),
];

const [frames, ...only] = process.argv.slice(2);
const work = mkdtempSync(join(tmpdir(), 'film-'));
mkdirSync(assets, { recursive: true });

function ffmpeg(args) {
  const { status } = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (status) throw new Error(`ffmpeg left with ${status}`);
}

// The name on the left, and on the right the arrow that says the picture is a link.
function title(name, width, height) {
  const w = width * SCALE, h = height * SCALE, pixels = Buffer.alloc(w * h * 4);
  if (name) {
    const x = width - 34, y = 34;
    const arrow = [[0, 0], [8.4, -8.4], [1.9, -8.4], [1.9, -10.4], [12, -10.4], [12, -0.3], [10, -0.3], [10, -6.8], [1.5, 1.7]];
    const lines = [...outline(name, { size: 25, weight: 640, stretch: 114, x: 20, y: 38 }),
      ...arrow.map(([dx, dy], i) => [i ? 'lineTo' : 'moveTo', x + dx, y + dy]), ['closePath']];
    rasterize(lines, w, h, SCALE).forEach((cover, i) => pixels.set([...IVORY, Math.round(cover * 255)], i * 4));
  }
  return pixels;
}

function corners(width, height, across, left) {
  const [w, h, all, from, r] = [width, height, across, left, RADIUS].map(v => v * SCALE), mask = Buffer.alloc(all * h);
  for (let y = 0; y < h; y++) mask.fill(255, y * all + from, y * all + from + w);
  for (let y = 0; y < r; y++) for (let x = 0; x < r; x++) {
    const cover = Math.round(255 * Math.min(1, Math.max(0, r - Math.hypot(r - x - 0.5, r - y - 0.5) + 0.5)));
    for (const [a, b] of [[x, y], [w - 1 - x, y], [x, h - 1 - y], [w - 1 - x, h - 1 - y]]) mask[b * all + from + a] = cover;
  }
  return mask;
}

for (const { scene, name, width, height, across, left, crf } of scenes) {
  if (only.length && !only.includes(scene)) continue;
  const folder = join(frames, scene), count = readdirSync(folder).filter(file => /^\d+\.png$/.test(file)).length;
  const text = join(work, 'text.raw'), mask = join(work, 'mask.raw');
  const [w, h, all, from] = [width, height, across, left].map(v => v * SCALE);
  writeFileSync(text, title(name, width, height));
  writeFileSync(mask, corners(width, height, across, left));

  const raw = (file, format, size) => ['-f', 'rawvideo', '-pix_fmt', format, '-s', size, '-r', String(FPS), '-i', file];
  const inputs = [...raw(text, 'rgba', `${w}x${h}`), ...raw(mask, 'gray', `${all}x${h}`)];
  const named = `[0]format=gbrp[f];[f][1]overlay=format=gbrp,pad=${all}:${h}:${from}:0:color=${NIGHT}[n]`;
  const toYuv = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+lanczos,format=yuv420p10le';
  ffmpeg(['-framerate', String(FPS), '-i', join(folder, '%04d.png'), ...inputs,
    '-filter_complex', `${named};[n]${toYuv}[v];[2]loop=loop=-1:size=1,setpts=N/${FPS}/TB,format=gray10le[a]`,
    '-map', '[v]', '-map', '[a]', '-frames:v', String(count),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv',
    '-c:v', 'libaom-av1', '-crf', String(crf), '-b:v', '0', '-cpu-used', '5', '-row-mt', '1', '-tiles', '2x1', '-threads', '8',
    '-lag-in-frames', '25', '-g', String(count), '-loop', '0', join(assets, `${scene}.avif`)]);
  ffmpeg(['-i', join(folder, '0000.png'), ...inputs, '-filter_complex', `${named};[n][2]alphamerge,format=rgba`,
    '-frames:v', '1', '-c:v', 'libwebp', '-quality', '88', join(assets, `${scene}.webp`)]);
}
rmSync(work, { recursive: true });
