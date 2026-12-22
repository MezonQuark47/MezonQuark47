// node page.js
// Sets the words as outlines, light and dark, and writes the README around them.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { measure, place, toSvg } from './type.js';
import { captions as intro } from './scenes/signature.js';
import { flavors, projects, user } from './projects.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const tones = {
  dark: { strong: '#f0f6fc', quiet: '#9198a1', link: '#4493f8' },
  light: { strong: '#1f2328', quiet: '#59636e', link: '#0969da' },
};

// GitHub sets a README 846 px wide and pads a floated image by 20 px, so the art
// takes 47% of a row and the words 46%.
const WIDE = 846, COLUMN = 389, ROW = 204, LEADING = 25;

const title = { size: 33, weight: 640, stretch: 116, tracking: -0.2 };
const heading = { size: 24, weight: 560, stretch: 108 };
const body = { size: 16, weight: 400 };
const small = { size: 13.5, weight: 420 };
const link = { size: 13.5, weight: 560 };

function wrap(text, width, style) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = (lines.at(-1) + ' ' + word).trim();
    if (measure(longer, style) > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

const round = v => String(Math.round(v * 1000) / 1000);
const set = (tone, text, style, x, y) => ({ tone, glyphs: place(text, { ...style, x, y }) });
const centered = (tone, text, style, middle, y) => set(tone, text, style, middle - measure(text, style) / 2, y);
const arrow = (x, y) => ({ tone: 'link', d: `M${round(x)} ${y}l6.6-6.6h-5.2v-1.5h7.8v7.8h-1.5v-5.2l-6.6 6.6z` });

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
    writeFileSync(`${root}assets/${name}-${theme}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${shapes.join('')}</defs>${groups}</svg>\n`);
  }
}

const source = (theme, file, type = '') => `<source media="(prefers-color-scheme: ${theme})" ${type}srcset="assets/${file}">`;

const words = (name, attrs) =>
  `<picture>${source('dark', `${name}-dark.svg`)}<img src="assets/${name}-light.svg" ${attrs}></picture>`;

const film = (name, attrs) => {
  const moving = theme => source(theme, `${name}-${theme}.avif`, 'type="image/avif" ');
  return `<picture>${moving('dark')}${moving('light')}${source('dark', `${name}-dark.webp`)}<img src="assets/${name}-light.webp" ${attrs}></picture>`;
};

const across = alt => `width="100%" align="top" alt="${alt}"`;
const paragraph = links => `<p>\n${links.map(([url, picture]) => `<a href="${url}">${picture}</a>`).join('\n')}\n</p>`;

function project({ scene, name, repo, site, about, made }, i) {
  const lines = wrap(about, COLUMN - 6, body), drop = (lines.length - 1) * LEADING;
  const top = 90 - (96 + drop) / 2, fold = Math.round(top + 62 + drop) + 14;
  sheet(`${scene}-words`, COLUMN, fold, [
    set('strong', name, title, 1, top + 26),
    ...lines.map((line, k) => set('quiet', line, body, 1, top + 62 + k * LEADING)),
  ]);

  const parts = [];
  let x = 1;
  if (site) {
    parts.push(set('link', site, link, x, 20), arrow(x + measure(site, link) + 5, 19.2));
    x += measure(site, link) + 36;
  }
  sheet(`${scene}-links`, COLUMN, ROW - fold, [...parts, set('quiet', made, small, x, 20)]);

  const code = `https://github.com/${user}/${repo}`, side = i % 2 ? 'left' : 'right';
  return paragraph([
    [code, film(scene, `width="47%" align="${side}" alt=""`)],
    [code, words(`${scene}-words`, `width="46%" align="top" alt="${name}. ${about}"`)],
    [site ? `https://${site}` : code, words(`${scene}-links`, `width="46%" align="top" alt="${site ? `${site}. ` : ''}${made}."`)],
  ]);
}

function flavorStrip() {
  const line = 'Quarks come in six flavors. So do my contracts.', repos = `https://github.com/${user}?tab=repositories`;
  sheet('flavors-words', WIDE, 62, [set('strong', line, heading, 1, 32)]);
  sheet('flavors-names', WIDE, 82, flavors.flatMap(({ flavor, language, used }, k) => {
    const middle = 70.5 + 141 * k;
    return [
      centered('quiet', flavor, small, middle, 14),
      centered('strong', language, { size: 20, weight: 620, stretch: 110 }, middle, 39),
      centered('quiet', used, small, middle, 62),
    ];
  }));
  return paragraph([
    [repos, words('flavors-words', across(line))],
    [repos, film('flavors', across(''))],
    [repos, words('flavors-names', across(flavors.map(f => `${f.flavor}: ${f.language}, ${f.used}.`).join(' ')))],
  ]);
}

function footer() {
  const line = 'The first meson was found in 1947, as a line of silver grains on a photographic plate. Silver is element 47.';
  const source = 'https://en.wikipedia.org/wiki/Pion';
  sheet('emulsion-words', WIDE, 58, wrap(line, 620, body).map((text, k) => set('quiet', text, body, 1, 20 + k * LEADING)));
  return paragraph([[source, film('emulsion', across(''))], [source, words('emulsion-words', across(line))]]);
}

const signature = film('signature', across(`burak. ${intro.map(c => c.text).join(' ')}`));

writeFileSync(`${root}README.md`, [
  paragraph([[`https://github.com/${user}`, signature]]),
  ...projects.map(project),
  flavorStrip(),
  footer(),
].join('\n\n') + '\n');
