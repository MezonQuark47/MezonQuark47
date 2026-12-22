// node render.js <scene> [dark|light ...]
// Draws every frame of a scene's loop and hands them to ffmpeg as an animated AVIF,
// plus one still for browsers that cannot play it.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { constants, setPriority } from 'node:os';
import { Film, develop, vignette } from './film.js';
import { looks } from './looks.js';
import { outline, rasterize } from './type.js';

const SCALE = 2, FPS = 30, WORKERS = 3, AHEAD = 6;
const assets = fileURLToPath(new URL('../assets/', import.meta.url));

if (isMainThread) {
  setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
  const [name, ...only] = process.argv.slice(2);
  const scene = await import(`./scenes/${name}.js`);
  mkdirSync(assets, { recursive: true });
  for (const theme of only.length ? only : ['dark', 'light']) await render(name, scene, theme);
} else {
  const { name, theme } = workerData;
  const scene = await import(`./scenes/${name}.js`);
  const width = scene.width * SCALE, height = scene.height * SCALE;
  const film = new Film(width, height);
  const draw = scene.scene(SCALE);
  const look = looks(scene)[theme === 'dark' ? 0 : 1];
  const fade = vignette(width, height, Object.fromEntries(Object.entries(scene.fade).map(([side, v]) => [side, v * SCALE])));
  const captions = (scene.captions ?? []).map(c => ({ tone: c.tone, cover: rasterize(outline(c.text, c), width, height, SCALE) }));
  parentPort.on('message', ({ frame, frames }) => {
    film.clear();
    draw(film, frame / frames);
    const [image] = develop(film, [look], fade, captions);
    parentPort.postMessage({ frame, image }, [image.buffer]);
  });
  parentPort.postMessage('ready');
}

function ffmpeg(args) {
  const child = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
  child.done = once(child, 'close').then(([code]) => { if (code) throw new Error(`ffmpeg left with ${code}`); });
  return child;
}

async function render(name, scene, theme) {
  const width = scene.width * SCALE, height = scene.height * SCALE;
  const frames = Math.round(scene.seconds * FPS), still = Math.round((scene.still ?? 0) * frames);
  const input = ['-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', `${width}x${height}`];
  const toYuv = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+lanczos,format=yuv420p10le';
  const film = ffmpeg([...input, '-r', String(FPS), '-i', '-', '-vf', toYuv,
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv',
    '-c:v', 'libaom-av1', '-crf', String(scene.crf ?? 29), '-b:v', '0', '-cpu-used', '5', '-row-mt', '1', '-tiles', '2x1', '-threads', '8',
    '-lag-in-frames', '19', '-g', String(frames), '-aom-params', 'enable-chroma-deltaq=1', '-loop', '0', `${assets}${name}-${theme}.avif`]);

  const waiting = new Map();
  let next = 0, sent = 0, wake;
  const workers = Array.from({ length: WORKERS }, () => new Worker(new URL(import.meta.url), { workerData: { name, theme } }));
  const feed = worker => { if (sent < frames && sent < next + AHEAD) { worker.postMessage({ frame: sent++, frames }); worker.idle = false; } else worker.idle = true; };
  for (const worker of workers) {
    worker.on('error', e => { throw e; });
    worker.on('message', msg => {
      if (msg !== 'ready') { waiting.set(msg.frame, msg.image); wake?.(); }
      feed(worker);
    });
  }
  while (next < frames) {
    if (!waiting.has(next)) { await new Promise(r => { wake = r; }); continue; }
    const image = Buffer.from(waiting.get(next).buffer);
    waiting.delete(next);
    if (next === still) {
      const one = ffmpeg([...input, '-i', '-', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '86', '-preset', 'drawing', `${assets}${name}-${theme}.webp`]);
      one.stdin.end(image);
      await one.done;
    }
    if (!film.stdin.write(image)) await once(film.stdin, 'drain');
    next++;
    for (const worker of workers) if (worker.idle) feed(worker);
  }
  film.stdin.end();
  await Promise.all([film.done, ...workers.map(w => w.terminate())]);
}
