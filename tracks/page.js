// node page.js
// Sets the words as outlines, light and dark, and writes the README around them.

import { readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { measure, place, toSvg } from './type.js';
import { contracts, languages, promises, secrets, user } from './projects.js';
import { hex, levels, short } from './root.js';

const folder = fileURLToPath(new URL('../', import.meta.url));
const profile = `https://github.com/${user}`, script = `${profile}/${user}/blob/main/tracks/root.js`;
const tones = {
  dark: { strong: '#f0f6fc', quiet: '#9198a1', link: '#4493f8', rule: '#262c35' },
  light: { strong: '#1f2328', quiet: '#59636e', link: '#0969da', rule: '#dfe4e9' },
};

// GitHub sets a README 846 px wide and pads a floated image by 20 px, so a row is
// 47% film and 46% words. Two films next to each other get 48% each.
const WIDE = 846, COLUMN = 389, HALF = 406, LEADING = 24;

const headline = { size: 27, weight: 620, stretch: 110 };
const heading = { size: 23, weight: 580, stretch: 108 };
const title = { size: 32, weight: 640, stretch: 116, tracking: -0.2 };
const body = { size: 15.5, weight: 400 };
const link = { size: 13.5, weight: 560 };
const code = { face: 'mono', size: 12 };

const written = new Set();
const round = v => String(Math.round(v * 1000) / 1000);
const set = (tone, text, style, x, y) => ({ tone, glyphs: place(text, { ...style, x, y }) });
const centered = (tone, text, style, middle, y) => set(tone, text, style, middle - measure(text, style) / 2, y);
const arrow = (x, y) => ({ tone: 'link', d: `M${round(x)} ${y}l6.6-6.6h-5.2v-1.5h7.8v7.8h-1.5v-5.2l-6.6 6.6z` });

function wrap(text, width, style) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = (lines.at(-1) + ' ' + word).trim();
    if (measure(longer, style) > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

function sheet(name, width, height, parts) {
  const ids = new Map(), shapes = [];
  const use = ({ key, commands, scale, x, y }) => {
    if (!ids.has(key)) {
      ids.set(key, 'g' + ids.size);
      shapes.push(`<path id="${ids.get(key)}" d="${toSvg(commands)}"/>`);
    }
    return `<use href="#${ids.get(key)}" transform="matrix(${round(scale)} 0 0 ${round(scale)} ${round(x)} ${round(y)})"/>`;
  };
  const drawn = parts.map(({ tone, glyphs, d }) => ({
    tone, svg: d ? `<path d="${d}"/>` : glyphs.filter(g => g.commands.length).map(use).join(''),
  }));
  for (const [theme, tints] of Object.entries(tones)) {
    const groups = drawn.map(({ tone, svg }) => `<g fill="${tints[tone]}">${svg}</g>`).join('');
    writeFileSync(`${folder}assets/${name}-${theme}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}"><defs>${shapes.join('')}</defs>${groups}</svg>\n`);
    written.add(`${name}-${theme}.svg`);
  }
}

const source = (theme, file, type = '') => `<source media="(prefers-color-scheme: ${theme})" ${type}srcset="assets/${file}">`;
const share = width => `width="${round(width / WIDE * 100)}%" align="top"`;

const words = (name, attrs) =>
  `<picture>${source('dark', `${name}-dark.svg`)}<img src="assets/${name}-light.svg" ${attrs}></picture>`;

const film = (name, attrs) => {
  const moving = theme => source(theme, `${name}-${theme}.avif`, 'type="image/avif" ');
  return `<picture>${moving('dark')}${moving('light')}${source('dark', `${name}-dark.webp`)}<img src="assets/${name}-light.webp" ${attrs}></picture>`;
};

const to = (url, picture) => `<a href="${url}">${picture}</a>`;
const paragraph = parts => `<p>\n${parts.join('\n')}\n</p>`;
const across = (name, alt) => to(profile, words(name, `${share(WIDE)} alt="${alt}"`));

function heads(name, text) {
  sheet(name, WIDE, 54, [set('strong', text, heading, 1, 36)]);
  return paragraph([across(name, text)]);
}

// A few lines of text, with a link after the last word if there is one.
function note(name, text, more, url) {
  const style = { ...body, size: 16 }, lines = wrap(text, 720, style), end = measure(lines.at(-1) + '  ', style), y = 18 + (lines.length - 1) * LEADING;
  sheet(name, WIDE, y + 12, [
    ...lines.map((line, k) => set('quiet', line, style, 1, 18 + k * LEADING)),
    ...(more ? [set('link', more, link, end, y), arrow(end + measure(more, link) + 5, y - 0.6)] : []),
  ]);
  return paragraph([to(url, words(name, `${share(WIDE)} alt="${text}${more ? ` ${more}` : ''}"`))]);
}

// One picture per link, side by side. The last one may be stretched to fill the row.
function linksOf({ scene, name, repo, site }, height, fill) {
  const contract = contracts.findLast(c => c.app === name);
  const links = [
    site && { key: 'site', text: site, style: link, url: `https://${site}` },
    contract && { key: 'contract', text: short(contract.address), style: code, url: contract.explorer, alt: `${name} on ${contract.chain}` },
    { key: 'code', text: 'Code', style: link, url: `${profile}/${repo}`, alt: `${name} source code` },
  ].filter(Boolean);
  let left = fill;
  return links.map(({ key, text, style, url, alt = text }, i) => {
    const wide = measure(text, style), width = fill && i === links.length - 1 ? left : Math.ceil(wide + 34);
    left -= width;
    sheet(`${scene}-${key}`, width, height, [set('link', text, style, 1, 19), arrow(wide + 6, 18.4)]);
    return to(url, words(`${scene}-${key}`, `${share(width)} alt="${alt}"`));
  }).join('');
}

function blurb({ how, name, made }, lines, top) {
  const start = how ? measure(how, code) + 16 : 1;
  return [
    ...(how ? [set('strong', how, code, 1, top + 11)] : []),
    set('quiet', made, code, start, top + 11),
    set('strong', name, title, 1, top + 47),
    ...lines.map((line, k) => set('quiet', line, body, 1, top + 78 + k * LEADING)),
  ];
}

const tall = lines => 78 + (lines.length - 1) * LEADING + 12;
const said = ({ how, name, made, about }) => `${name}. ${how ? `${how}, ` : ''}${made}. ${about}`;

function row(project, i) {
  const lines = wrap(project.about, COLUMN - 4, body), all = tall(lines) + 28;
  const top = Math.max(2, (178 - all) / 2), fold = Math.round(top + tall(lines));
  sheet(`${project.scene}-words`, COLUMN, fold, blurb(project, lines, top));
  const url = `${profile}/${project.repo}`, side = i % 2 ? 'left' : 'right';
  return paragraph([
    to(url, film(project.scene, `width="47%" align="${side}" alt=""`)),
    to(url, words(`${project.scene}-words`, `${share(COLUMN)} alt="${said(project)}"`)),
    linksOf(project, 208 - fold),
  ]);
}

function pair(...two) {
  const texts = two.map(p => wrap(p.about, HALF - 34, body)), height = Math.max(...texts.map(tall)) + 6;
  two.forEach((p, i) => sheet(`${p.scene}-words`, HALF, height, blurb(p, texts[i], 6)));
  const url = p => `${profile}/${p.repo}`;
  return paragraph([
    ...two.map(p => to(url(p), film(p.scene, `${share(HALF)} alt=""`))),
    ...two.map(p => to(url(p), words(`${p.scene}-words`, `${share(HALF)} alt="${said(p)}"`))),
    ...two.map(p => linksOf(p, 44, HALF)),
  ]);
}

function hello() {
  const lines = ['I’m burak, a web3 developer.', 'I build onchain apps that keep secrets and keep promises.'], text = { ...body, size: 16 };
  const more = wrap(`I write contracts in ${languages.slice(0, -1).map(l => l.language).join(', ')} and ${languages.at(-1).language}, on seven chains so far. Everything onchain starts with a signature. This one is mine, on its way through the hashes of eight contracts and into the next block.`, 700, text);
  sheet('hello', WIDE, 96 + more.length * LEADING, [
    ...lines.map((line, k) => set('strong', line, headline, 1, 32 + k * 35)),
    ...more.map((line, k) => set('quiet', line, text, 1, 101 + k * LEADING)),
  ]);
  const picture = 'The name burak, written as a ribbon of light. It splits into eight strands, folds in pairs into one root, and signs the next block of a chain.';
  return paragraph([to(profile, film('signature', `${share(WIDE)} alt="${picture}"`)), across('hello', [...lines, ...more].join(' '))]);
}

// The rows are as tall as the leaves are apart in the film, so every row runs into its own strand.
function ledger() {
  const wide = 560, tall = 34, cell = { size: 13.2, weight: 400 }, mono = { face: 'mono', size: 11.3 };
  const rule = { tone: 'rule', d: `M1 ${tall - 1}h${wide - 1}v1H1z` };
  const right = (tone, text, x, y) => set(tone, text, mono, x - measure(text, mono), y);
  const columns = { chain: 130, address: 253, block: 434, date: 448 };
  sheet('ledger-head', WIDE, 26, [
    set('quiet', 'contract', mono, 1, 14), set('quiet', 'chain', mono, columns.chain, 14), set('quiet', 'address', mono, columns.address, 14),
    right('quiet', 'block', columns.block, 14), set('quiet', 'deployed', mono, columns.date, 14), right('quiet', 'hash', wide, 14),
    { tone: 'rule', d: `M1 25h${wide - 1}v1H1z` },
  ]);
  const rows = contracts.map(({ app, part, chain, address, explorer, block, date }, i) => {
    const name = { size: 14, weight: 600 }, number = block.toLocaleString('en-US'), at = short(address);
    sheet(`ledger-${i + 1}`, wide, tall, [
      set('strong', app, name, 1, 22),
      ...(part ? [set('quiet', part, cell, 1 + measure(app + ' ', name), 22)] : []),
      set('quiet', chain, cell, columns.chain, 22),
      set('link', at, mono, columns.address, 22), arrow(columns.address + measure(at, mono) + 5, 21.6),
      right('quiet', number, columns.block, 22),
      set('quiet', date, mono, columns.date, 22),
      right('strong', hex(levels[0][i]).slice(0, 4), wide, 22),
      ...(i < contracts.length - 1 ? [rule] : []),
    ]);
    return to(explorer, words(`ledger-${i + 1}`, `${share(wide)} alt="${app}${part ? ` ${part}` : ''} on ${chain}, ${address}, block ${number}, ${date}"`));
  });
  return paragraph([
    to(script, words('ledger-head', `${share(WIDE)} alt=""`)),
    to(script, film('ledger', `width="${round(264 / WIDE * 100)}%" align="right" alt="The hashes of the eight contracts, folded in pairs into one root."`)),
    ...rows,
  ]);
}

function strip() {
  const cell = WIDE / languages.length;
  sheet('languages-names', WIDE, 58, languages.flatMap(({ language, chains }, k) => [
    centered('strong', language, { size: 19, weight: 620, stretch: 110 }, cell * (k + 0.5), 22),
    centered('quiet', chains, code, cell * (k + 0.5), 44),
  ]));
  return paragraph([
    to(`${profile}?tab=repositories`, film('languages', `${share(WIDE)} alt=""`)),
    across('languages-names', languages.map(l => `${l.language} on ${l.chains}`).join('. ') + '.'),
  ]);
}

const village = contracts.find(c => c.app === 'Ciphervale');

writeFileSync(`${folder}README.md`, [
  hello(),
  heads('secrets', 'Three keep a secret, each with a different kind of cryptography.'),
  ...secrets.map(row),
  heads('promises', 'Four keep a promise, and the contract makes sure of it.'),
  pair(promises[0], promises[1]),
  pair(promises[2], promises[3]),
  heads('contracts', 'Eight contracts you can look up right now.'),
  ledger(),
  note('ledger-note', 'Orvane has no row, because Canton only shows a contract to the parties in it. A hash is the keccak256 of the chain and the address. Hash those in pairs until one is left, and you have the root in the picture at the top.', 'root.js', script),
  heads('ask', 'Try to get a secret out of one.'),
  note('ask-before', 'Ciphervale holds the role of every player, killers included. Ask it about seat 0 in game 7:', null, village.explorer),
  '```sh\n' + `cast call ${village.address} \\\n  "roleHandle(uint256,uint8)(bytes32)" 7 0 \\\n  --rpc-url https://ethereum-sepolia-rpc.publicnode.com\n\n# 0x761de0807016110e2f23388d474f4daf5618f4e8c3ff0000000000aa36a70200\n` + '```',
  note('ask-after', 'That is the real answer, still encrypted. Until a game ends, only the player in that seat can open it.', null, village.explorer),
  heads('languages', 'Six contract languages so far.'),
  strip(),
].join('\n\n') + '\n');

for (const file of readdirSync(`${folder}assets`)) if (file.endsWith('.svg') && !written.has(file)) unlinkSync(`${folder}assets/${file}`);
