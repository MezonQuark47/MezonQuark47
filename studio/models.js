// node models.js
// Fetches the bust. It is from Poly Haven and free to use (CC0).

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

const get = async url => {
  const answer = await fetch(url, { headers: { 'user-agent': 'keycap-studio/1.0' } });
  if (!answer.ok) throw new Error(`${answer.status} ${url}`);
  return Buffer.from(await answer.arrayBuffer());
};

for (const name of ['marble_bust_01']) {
  const { gltf } = JSON.parse(await get(`https://api.polyhaven.com/files/${name}`)).gltf['2k'];
  const files = { [`${name}.gltf`]: gltf, ...gltf.include };
  for (const [path, { url, md5 }] of Object.entries(files)) {
    const target = new URL(`models/${name}/${path}`, import.meta.url), data = await get(url);
    if (!target.pathname.includes(`/models/${name}/`) || createHash('md5').update(data).digest('hex') !== md5) throw new Error(`bad file ${path}`);
    mkdirSync(new URL('.', target), { recursive: true });
    writeFileSync(target, data);
  }
}
