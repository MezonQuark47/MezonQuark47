// node root.js
// The root of the tree in the picture. A leaf is the keccak256 of "<chain> <address>",
// and pairs are sorted before hashing, the way OpenZeppelin's MerkleProof expects them.

import { pathToFileURL } from 'node:url';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, concatBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { contracts } from './projects.js';

const join = (a, b) => keccak_256(concatBytes(...[a, b].sort(Buffer.compare)));

export const levels = [contracts.map(({ chain, address }) => keccak_256(utf8ToBytes(`${chain} ${address}`)))];
while (levels.at(-1).length > 1) {
  const below = levels.at(-1);
  levels.push(Array.from({ length: below.length / 2 }, (_, i) => join(below[2 * i], below[2 * i + 1])));
}

export const hex = bytesToHex;
export const root = '0x' + hex(levels.at(-1)[0]);
export const short = (text, head = 6, tail = 4) => text.length > head + tail + 4 ? `${text.slice(0, head)}…${text.slice(-tail)}` : text;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  contracts.forEach(({ app, chain, address }, i) => console.log(`0x${hex(levels[0][i])}  ${app}, ${chain} ${address}`));
  console.log(`\n${root}  root`);
}
