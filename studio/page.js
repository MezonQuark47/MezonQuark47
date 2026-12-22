// node page.js
// Sets the words as outlines, light and dark, and writes the README around them.

import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contact, contracts, rows, user } from './projects.js';
import { measure, place, toSvg } from './type.js';

const folder = fileURLToPath(new URL('../', import.meta.url));
const profile = `https://github.com/${user}`;
const tones = {
  dark: { strong: '#f0f6fc', quiet: '#9198a1', link: '#4493f8', rule: '#262c35' },
  light: { strong: '#1f2328', quiet: '#59636e', link: '#0969da', rule: '#dfe4e9' },
};

// GitHub sets a README 846 px wide. Two keys next to each other take half of it each, with a gap in the middle.
const WIDE = 846, HALF = WIDE / 2, GAP = 34, LEADING = 25;

const headline = { size: 29, weight: 640, stretch: 112 };
const heading = { size: 23, weight: 600, stretch: 110 };
const body = { size: 16, weight: 400 };
const link = { size: 14, weight: 560 };
const code = { face: 'mono', size: 12 };

const written = new Set();
const round = v => String(Math.round(v * 1000) / 1000);
const set = (tone, text, style, x, y) => ({ tone, glyphs: place(text, { ...style, x, y }) });
const arrow = (x, y) => ({ tone: 'link', d: `M${round(x)} ${y}l6.6-6.6h-5.2v-1.5h7.8v7.8h-1.5v-5.2l-6.6 6.6z` });
const short = address => address.length > 20 ? `${address.slice(0, address.startsWith('0x') ? 6 : 4)}…${address.slice(-4)}` : address;

function wrap(text, width, style) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = (lines.at(-1) + ' ' + word).trim();
    if (measure(longer, style) > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

function mark(tone, name, x, y, size) {
  const svg = readFileSync(new URL(`marks/${name}.svg`, import.meta.url), 'utf8');
  const [left, top, width, height] = svg.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number), scale = size / Math.max(width, height);
  const d = [...svg.matchAll(/<path[^>]*?\sd="([^"]+)"/g)].map(m => m[1]).join('');
  return { tone, d, attrs: ` fill-rule="evenodd" transform="matrix(${round(scale)} 0 0 ${round(scale)} ${round(x - left * scale)} ${round(y - top * scale)})"` };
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
  const drawn = parts.map(({ tone, glyphs, d, attrs = '' }) => ({
    tone, svg: d ? `<path${attrs} d="${d}"/>` : glyphs.filter(g => g.commands.length).map(use).join(''),
  }));
  for (const [theme, tints] of Object.entries(tones)) {
    const groups = drawn.map(({ tone, svg }) => `<g fill="${tints[tone]}">${svg}</g>`).join('');
    writeFileSync(`${folder}assets/${name}-${theme}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}"><defs>${shapes.join('')}</defs>${groups}</svg>\n`);
    written.add(`${name}-${theme}.svg`);
  }
}

const share = width => `width="${round(width / WIDE * 100)}%" align="top"`;
const words = (name, width, alt) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${name}-dark.svg"><img src="assets/${name}-light.svg" ${share(width)} alt="${alt}"></picture>`;
const film = (scene, width, alt) =>
  `<picture><source type="image/avif" srcset="assets/${scene}.avif"><img src="assets/${scene}.webp" ${share(width)} alt="${alt}"></picture>`;
const to = (url, picture) => `<a href="${url}">${picture}</a>`;
const paragraph = (...rows) => `<p>\n${rows.join('\n')}\n</p>`;

function hello() {
  const name = 'I’m MezonQuark, a web3 full-stack developer.', ask = 'Write to me on X';
  const lines = wrap('I build the whole app: the contracts, the backend and the interface. So far I have written contracts in Rust, Solidity, Cairo, Daml, C and Leo, on seven chains.', 760, body);
  sheet('hello', WIDE, 74 + lines.length * LEADING, [
    set('strong', name, headline, 1, 53),
    ...lines.map((line, k) => set('quiet', line, body, 1, 90 + k * LEADING)),
  ]);
  sheet('write', WIDE, 40, [set('link', ask, link, 1, 24), arrow(measure(ask, link) + 7, 23.4)]);
  return paragraph(
    to(`${profile}?tab=repositories`, film('keyboard', WIDE, 'A keyboard in the dark. The keys spell MEZON QUARK, and the space bar says web3 full-stack developer.')),
    to(profile, words('hello', WIDE, `${name} ${lines.join(' ')}`)),
    to(contact, words('write', WIDE, ask)),
  );
}

function heads(name, first, then, url = profile) {
  sheet(name, WIDE, 64, [set('strong', first, heading, 1, 44), set('quiet', then, heading, 1 + measure(first + ' ', heading), 44)]);
  return paragraph(to(url, words(name, WIDE, `${first} ${then}`)));
}

// What stands under a key: one sheet for the text, and one per link so each can go somewhere else.
function caption(app, width, left, room) {
  const { scene, name, repo, site, made, about } = app;
  const lines = wrap(about, room, body), contract = contracts.findLast(c => c.app === name), home = `${profile}/${repo}`;
  const links = [
    site && { key: 'site', text: site, style: link, url: `https://${site}` },
    contract && { key: 'contract', text: short(contract.address), style: code, url: contract.explorer, alt: `${name} on ${contract.chain}` },
    { key: 'code', text: 'Code', style: link, url: home, alt: `${name} source code` },
  ].filter(Boolean);
  let rest = width;
  return {
    lines: lines.length,
    text: height => {
      sheet(`${scene}-words`, width, height, [set('strong', made, code, left, 28), ...lines.map((line, k) => set('quiet', line, body, left, 56 + k * LEADING))]);
      return to(home, words(`${scene}-words`, width, `${made}. ${about}`));
    },
    links: links.map(({ key, text, style, url, alt = text }, i) => {
      const x = i ? 1 : left, end = x + measure(text, style), across = i === links.length - 1 ? rest : Math.ceil(end + 32);
      rest -= across;
      sheet(`${scene}-${key}`, across, 56, [set('link', text, style, x, 20), arrow(end + 5, 19.4)]);
      return to(url, words(`${scene}-${key}`, across, alt));
    }).join(''),
  };
}

function keys(row) {
  const open = ({ site, repo }) => site ? `https://${site}` : `${profile}/${repo}`;
  const width = WIDE / row.length;
  const captions = row.map((app, i) => caption(app, width, i ? GAP / 2 + 1 : 1, app.wide ? 700 : HALF - GAP / 2 - 20));
  const height = 56 + Math.max(...captions.map(c => c.lines)) * LEADING - 6;
  return paragraph(
    row.map(app => to(open(app), film(app.scene, width, `${app.name}, open it`))).join(''),
    captions.map(c => c.text(height)).join(''),
    captions.map(c => c.links).join(''),
  );
}

function ledger() {
  const tall = 44, column = { app: 36, chain: 210, address: 392, block: 656, date: 845 };
  const small = { face: 'mono', size: 12.5 }, name = { size: 15.5, weight: 600 };
  const right = (tone, text, style, x, y) => set(tone, text, style, x - measure(text, style), y);
  const rule = y => ({ tone: 'rule', d: `M0 ${y}h${WIDE}v1H0z` });
  sheet('contracts-head', WIDE, 34, [
    set('quiet', 'app', code, column.app, 18), set('quiet', 'chain', code, column.chain, 18), set('quiet', 'address', code, column.address, 18),
    right('quiet', 'block', code, column.block, 18), right('quiet', 'deployed', code, column.date, 18), rule(33),
  ]);
  return paragraph(
    to(`${profile}?tab=repositories`, words('contracts-head', WIDE, '')),
    ...contracts.map(({ app, part, chain, mark: logo, address, explorer, block, date }, i) => {
      const at = short(address), number = block.toLocaleString('en-US'), day = new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      sheet(`contract-${i + 1}`, WIDE, tall, [
        mark('strong', logo, 1, 13, 18),
        set('strong', app, name, column.app, 27),
        ...(part ? [set('quiet', part, body, column.app + measure(app + ' ', name), 27)] : []),
        set('quiet', chain, { size: 15 }, column.chain, 27),
        set('link', at, small, column.address, 27), arrow(column.address + measure(at, small) + 5, 26.4),
        right('quiet', number, small, column.block, 27),
        right('quiet', day, { size: 15 }, column.date, 27),
        ...(i < contracts.length - 1 ? [rule(tall - 1)] : []),
      ]);
      return to(explorer, words(`contract-${i + 1}`, WIDE, `${app}${part ? ` ${part}` : ''} on ${chain}, ${address}, block ${number}, ${day}`));
    }),
  );
}

function note(name, text, url) {
  const lines = wrap(text, 760, body);
  sheet(name, WIDE, 12 + lines.length * LEADING, lines.map((line, k) => set('quiet', line, body, 1, 18 + k * LEADING)));
  return paragraph(to(url, words(name, WIDE, text)));
}

const village = contracts.find(c => c.app === 'Ciphervale');

writeFileSync(`${folder}README.md`, [
  hello(),
  heads('apps', 'Seven apps, one key each.', 'Press a key to open it.', `${profile}?tab=repositories`),
  ...rows.map(keys),
  heads('contracts', 'Eight contracts, all deployed.', 'Look any of them up.'),
  ledger(),
  heads('ask', 'Try to get a secret out of one.', 'It will not tell you.', village.explorer),
  note('ask-before', 'Ciphervale knows the role of every player, killers included. Its address starts with the top row of my keyboard. Ask it who sits in seat 0 of game 7:', village.explorer),
  '```sh\n' + `cast call ${village.address} \\\n  "roleHandle(uint256,uint8)(bytes32)" 7 0 \\\n  --rpc-url https://ethereum-sepolia-rpc.publicnode.com\n\n# 0x761de0807016110e2f23388d474f4daf5618f4e8c3ff0000000000aa36a70200\n` + '```',
  note('ask-after', 'That is the real answer, still encrypted. Until the game ends, only the player in that seat can open it.', village.explorer),
].join('\n\n') + '\n');

for (const file of readdirSync(`${folder}assets`)) if (file.endsWith('.svg') && !written.has(file)) unlinkSync(`${folder}assets/${file}`);
