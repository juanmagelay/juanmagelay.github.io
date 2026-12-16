// Rules for the built site. Each check takes the HTML of one page and returns
// the problems it finds, so tests can run them on dist/ and on small examples.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DASHES = /[\u2013\u2014]|&(?:mdash|ndash);|&#(?:8211|8212);|&#x(?:2013|2014);/gi;

// The clients the site never names, his call of 2026-12-15: only the CV PDFs do. The repo is public, so the names are
// never written in it: this is the SHA-256 of each one, in lowercase and without accents. The list of names and how to
// reveal one live in material/revelar-cliente.md, which is local only.
const CLIENT_FINGERPRINTS = new Set([
  'd172a96c707b6b130b3174498ba041ec2b8dc744a389f3a97ba33514fb4f6568',
  'ce81d6a44a892e805b5fc0013286ce9ac9707d8ad4679d5bdaa087649788524e',
]);
const fingerprint = (word) => createHash('sha256').update(word).digest('hex');

/**
 * How many times the text names a client, word by word, case and accents aside. It never returns the name, so a
 * failing test does not print it in a public log.
 * @param {string} text
 */
export function countClientNames(text) {
  const words = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/\p{L}+/gu) ?? [];
  const seen = new Map();
  let count = 0;
  for (const word of words) {
    if (!seen.has(word)) seen.set(word, CLIENT_FINGERPRINTS.has(fingerprint(word)));
    if (seen.get(word)) count += 1;
  }
  return count;
}

// The full text of a locked case is only on Juanma's computer and, sealed, in src/encrypted/. These are the SHA-256 of
// a few passages of it, of PHRASE_WORDS words each, as an alarm in case the text ends up in the repo or in the site.
// Never a figure alone or a short phrase, since its SHA-256 could be guessed by trying them all, nor passages that
// overlap, since one would help to guess the next. The complete check, with every sentence and figure, runs on
// Juanma's computer: npm run case:test.
export const PHRASE_WORDS = 12;
const PRIVATE_FINGERPRINTS = new Set([
  '03b957f3a37b6a75816ac0441796c79f1e34e70b9f94f9ab3ad6338599f2b836',
  '0b798d367b0f22e743f88fddb987df4f95f19e9418d3f88b3df8ecb49eef88a1',
  '118982e63310bd4ab551a137d5b30c490abadbce7e504852210ec9d91750a575',
  '1515b551b0b17020622fc60d598f0eb2153cc5ac6c70e37dcbeda0f5d8e839a8',
  '1d1ebc10688f66737dd90250c0fa4b0316c88ef301c0986ba5c026b5629ac6eb',
  '1f801654db9e347248398da0a3ec6406a9afd73af26ea3cde8b67cfb69c3937a',
  '30e1f14bf9b671713179525b32cb220f93306f018c52da16e52b25cf1e559700',
  '328aaa390aec246167ef881b6b41f1da53dc6ae9d138bac90d14476e6291d6ea',
  '3d50b3552dadfb1ed0d1c3362825282ba462bb676ecdccaf39ca8d5f2c1e6e41',
  '3fcd5c4070c78d74177f88a7fee0c34c6e3e14f4c39cdc49af51d64551133078',
  '4a01b3e207880cd49642752564acb5eb044e48b71febc37ebb02c80f636c9265',
  '5072831ef0134c48b4a84075a53f3a9d1d3015b664d12f0a7dc26ca760ac72f5',
  '54633bb07509c736fbdc9f091bb233638f4f83bb4c773e993dcba8b1fa0dd859',
  '559f86d42fd4133f33ce9a3b99311da15c4d841e4e9c35c32a610a96b0694608',
  '5bf7185b12dd7940ac6b783cf2cf86f2f631cc0556d8a21ea4e127dd49a8e8c6',
  '64ba467ac5d5b8144b07033f326a8ef6680ee7a540851744876180be586ddd52',
  '68eff5a9a6cf4810a44ec6b4b4ba6d9b0645c4ed84139bd99b87e9862796112f',
  '75f1510f1005ed7bfb546c63a0d028195e18841e2874bcbaca68d17de6307399',
  '7692c019a0f3985af5c57d37f8ae275a1eb8c75567d0c9cc2e76d7d0625da7f6',
  '7c397ad82b3655e2a4f48c0ac4d0510e9f5ac585d9eb065a36c3810b3c389761',
  '8df37743a4d9cd7b27d3a6474bc97228760275cdd1cb245ab8e8122b28677e3f',
  '8fdb1f60ae06c8a45e7dfd4636b2a4541bbcfedf5092a3a3394e339d69313fd6',
  '9e1043e0f2b416d1c4f3dada69135c4fdb37d25dd63ae04340666b8b018884a1',
  'a419e74b0745a28952f8624b216c1dcb86a85c5e7ff1c08c795e66c2709d7913',
  'ae07d57ae96a5359904bdf7e820b6318a4affbcd191fbe1ddf715b43e21767ea',
  'b6a9c2572cea6374b4d1c6820c2b126f838261449b977ba2a1b7fc5573efb13a',
  'c811c2779a5a3d818ca191aaebfdc646d1b4152a3ba2e4084cd51b89456b76b8',
  'cde27e68358c7addf0e0f6438d0e7326f9f6873f361bca0e0d15191056dc7063',
  'e3ba567c6d04c9ff53996ae4d9ed0db640363048c5e7d6b9e82e1743110d2fbc',
  'e4c1d3c561796421c409e6abf87c70e24e9f2606537519a09fbda7719577dc39',
  'e6d7965b4dc8248f675d8ced5ec5e53fd57d786d94f579eefec2f81732e69808',
  'f4ea14f83ce7d8cbd2c1c3cb7cbc256555bd81cf784d16e35e3ff3951a650fcb',
  'f5dd7b950a4ef2900127853ce105702d12d37181bee954232ca3be11fcb1dff8',
  'f7b353e312c8d6b1d02ce7cbdb0ee1a4bc48ba761d81bbf9dbebe331f0e7b545',
  'ff847a5fe2760c459838c55cde9b31f9b9b433887afcad3658720ea7c757a732',
]);

/** A text as the words it says: no tags, no marks, no capitals, no accents. */
export function plainWords(text) {
  return text.replace(/<[^>]*>/g, ' ').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
}

/**
 * How many passages of a locked case the text has. It never returns them, so a failing test prints none.
 * @param {string} text
 * @param {Set<string>} [fingerprints]
 */
export function countPrivatePhrases(text, fingerprints = PRIVATE_FINGERPRINTS) {
  const words = plainWords(text);
  let count = 0;
  for (let index = 0; index + PHRASE_WORDS <= words.length; index += 1) {
    if (fingerprints.has(fingerprint(words.slice(index, index + PHRASE_WORDS).join(' ')))) count += 1;
  }
  return count;
}

export function assertBuilt(dir) {
  if (!existsSync(dir)) {
    throw new Error(`No built site at ${dir}. Run npm run build first.`);
  }
}

// dist/index.html -> /, dist/games/x/index.html -> /games/x/, dist/404.html -> /404/
export function pathForFile(relativePath) {
  const path = relativePath.split('\\').join('/').replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '/');
  return `/${path}`.replace(/\/+/g, '/');
}

export function isRedirect(html) {
  return /<meta\s[^>]*http-equiv="refresh"/i.test(html);
}

// The slugs of the case studies with `unlisted: true` in their frontmatter, from the originals in casesDir
// (src/content/case-studies). They have a page but stay out of the list, the home and Next case.
export function unlistedCaseStudies(casesDir) {
  if (!existsSync(casesDir)) return [];
  return readdirSync(casesDir)
    .filter((name) => /\.mdx?$/.test(name))
    .filter((name) => /^unlisted:\s*true\s*$/m.test(readFileSync(join(casesDir, name), 'utf8').split(/^---\s*$/m)[1] ?? ''))
    .map((name) => name.replace(/\.mdx?$/, ''));
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return match ? (match[1] ?? match[2]) : undefined;
}

function decodeEntities(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export function findImagesWithoutAlt(html) {
  return [...html.matchAll(/<img\b[^>]*>/gi)]
    .filter(([tag]) => !attribute(tag, 'alt')?.trim())
    .map(([tag]) => `Image without alt text: ${attribute(tag, 'src') ?? tag}`);
}

// The pixel size of a WebP file, read from its header: lossy (VP8), lossless (VP8L) or extended (VP8X).
// Anything else returns undefined. Issue #15.
export function webpSize(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return undefined;
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 };
  return undefined;
}

// Script and style blocks are not copy, so dashes there are ignored.
export function findDashes(html) {
  const copy = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
  return [...copy.matchAll(DASHES)].map((match) => {
    const around = copy.slice(Math.max(0, match.index - 40), match.index + 40).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    return `Dash "${match[0]}" near: ${around.trim()}`;
  });
}

export function checkCanonical(html, expectedUrl) {
  const tag = html.match(/<link\b[^>]*rel="canonical"[^>]*>/i)?.[0];
  if (!tag) return ['Missing canonical link'];
  const href = attribute(tag, 'href');
  return href === expectedUrl ? [] : [`Canonical is ${href}, expected ${expectedUrl}`];
}

// Every link with its decoded href, download name, language and the Umami event it sends, if any.
export function findLinks(html) {
  return [...html.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => {
    const download = attribute(tag, 'download');
    return {
      href: decodeURI(decodeEntities(attribute(tag, 'href') ?? '')),
      download: download === undefined ? undefined : decodeEntities(download),
      hreflang: attribute(tag, 'hreflang'),
      event: attribute(tag, 'data-umami-event'),
      location: attribute(tag, 'data-umami-event-location'),
      language: attribute(tag, 'data-umami-event-language'),
    };
  });
}

export function findCvLinks(html) {
  return findLinks(html)
    .map((link) => link.href)
    .filter((href) => href.startsWith('/cv/'));
}

// With a website ID: exactly one Umami script, with that ID, limited to the site's domain.
// Without one: no Umami script at all.
export function checkAnalytics(html, { websiteId, domain }) {
  const scripts = [...html.matchAll(/<script\b[^>]*>/gi)]
    .map(([tag]) => tag)
    .filter((tag) => (attribute(tag, 'src') ?? '').includes('cloud.umami.is/script.js'));

  if (!websiteId) {
    return scripts.length > 0 ? ['Umami script loads without a website ID'] : [];
  }
  if (scripts.length !== 1) return [`Expected 1 Umami script, found ${scripts.length}`];

  const problems = [];
  const id = attribute(scripts[0], 'data-website-id');
  const domains = attribute(scripts[0], 'data-domains');
  if (id !== websiteId) problems.push(`Umami website ID is ${id}, expected ${websiteId}`);
  if (domains !== domain) problems.push(`Umami data-domains is ${domains}, expected ${domain}`);
  return problems;
}

// fileExists receives a site path such as /cv/file.pdf and says if the build has it.
export function findBrokenCvLinks(html, fileExists) {
  return findCvLinks(html)
    .filter((path) => !fileExists(path))
    .map((path) => `CV link points to a missing file: ${path}`);
}
