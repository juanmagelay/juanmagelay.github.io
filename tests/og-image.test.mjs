// The image each page shows when it is shared: og:image with its size and alt text, the large card on X, and
// og:locale with the other two languages as alternates. Pages without an image of their own share public/og/home.jpg.
// The checks on dist/ need npm run build first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../astro.config.mjs';
import { assertBuilt, isRedirect, pathForFile, unlistedCaseStudies } from './site-checks.mjs';
import { LANGS, languages, langFromPath, localizePath } from '../src/i18n.mjs';
import { site } from '../src/site.config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const origin = new URL(config.site).origin;
const DEFAULT_IMAGE = new URL('/og/home.jpg', config.site).href;
const DEFAULT_ALTS = Object.values(site.ogImageAlt);

// The pixel size of a JPEG file, read from its frame header (SOF). Anything else returns undefined.
function jpegSize(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return undefined;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) return undefined;
    const marker = buffer[offset + 1];
    // Markers without a length: fill bytes, TEM and the restart markers.
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    // SOF0 to SOF15, except DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
    }
    offset += 2 + buffer.readUInt16BE(offset + 2);
  }
  return undefined;
}

// Each rule must fail on an example that breaks it.

test('the size of a JPEG comes from its frame header, after the segments before it', () => {
  const app0 = [0xff, 0xe0, 0x00, 0x04, 0x00, 0x00];
  const sof0 = [0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x73, 0x04, 0xb0, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  assert.deepEqual(jpegSize(Buffer.from([0xff, 0xd8, ...app0, ...sof0])), { width: 1200, height: 627 });
});

test('a file that is not a JPEG has no JPEG size', () => {
  assert.equal(jpegSize(Buffer.from('RIFF0000WEBPVP8 0000000000000000')), undefined);
});

// Checks on the built site.
test('the site is built', () => {
  assertBuilt(dist);
});

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const attribute = (tag, name) => {
  const value = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return value === undefined ? undefined : decode(value);
};
const headOf = (html) => html.slice(0, html.indexOf('</head>'));
// The content of every meta tag in the head with this property (Open Graph) or name (X).
const metas = (head, key) =>
  [...head.matchAll(/<meta\b[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => attribute(tag, 'property') === key || attribute(tag, 'name') === key)
    .map((tag) => attribute(tag, 'content'));

const pages = (existsSync(dist) ? htmlFiles(dist) : [])
  .map((file) => ({ path: pathForFile(relative(dist, file)), html: readFileSync(file, 'utf8') }))
  .filter((page) => !isRedirect(page.html));
const byPath = new Map(pages.map((page) => [page.path, headOf(page.html)]));

// Scenario: la home y las listas comparten la imagen por defecto.
for (const path of ['/', '/case-studies/', '/writing/', '/games/'].flatMap((path) => LANGS.map((lang) => localizePath(path, lang)))) {
  test(`${path}: shares the default image`, () => {
    assert.ok(byPath.has(path), `${path} is not in the build`);
    assert.deepEqual(metas(byPath.get(path), 'og:image'), [DEFAULT_IMAGE]);
  });
}

// Scenario: los posts, los casos y los juegos comparten su propia imagen.
// An unlisted case study, such as a summary waiting for its full case, may share the default image until it has its
// own: only a link reaches it.
const DETAIL = /^(?:\/(?:es|pt))?\/(?:writing|case-studies|games)\/[^/]+\/$/;
const UNLISTED = unlistedCaseStudies(join(root, 'src/content/case-studies')).flatMap((slug) =>
  LANGS.map((lang) => localizePath(`/case-studies/${slug}/`, lang))
);
test('posts, case studies and games share an image of their own', () => {
  const details = pages.filter((page) => DETAIL.test(page.path) && !UNLISTED.includes(page.path));
  assert.ok(details.length > 0, 'No posts, case studies or games in the build');
  const withDefault = details.filter((page) => metas(headOf(page.html), 'og:image')[0] === DEFAULT_IMAGE).map((page) => page.path);
  assert.deepEqual(withDefault, []);
});

for (const { path, html } of pages) {
  const lang = langFromPath(path);
  const head = headOf(html);
  const image = metas(head, 'og:image')[0];

  // Scenario: cada página declara una imagen que existe, con su tamaño real.
  test(`${path}: the shared image is in the build and declares its real size`, () => {
    assert.ok(image?.startsWith(`${origin}/`), `og:image is ${image}`);
    const file = join(dist, decodeURI(new URL(image).pathname));
    assert.ok(existsSync(file), `og:image not in the build: ${image}`);
    const size = jpegSize(readFileSync(file));
    assert.ok(size, `og:image is not a JPEG: ${image}`);
    const declared = { width: Number(metas(head, 'og:image:width')[0]), height: Number(metas(head, 'og:image:height')[0]) };
    assert.deepEqual(declared, size);
  });

  // Scenario: en X se ve la tarjeta grande con la misma imagen.
  test(`${path}: X shows the large card with the same image`, () => {
    assert.deepEqual(metas(head, 'twitter:card'), ['summary_large_image']);
    assert.deepEqual(metas(head, 'twitter:image'), [image]);
  });

  // Scenario: la imagen por defecto tiene su alt en el idioma de la página, y ninguna otra imagen lo usa.
  test(`${path}: the alt text belongs to the image and is in the page's language`, () => {
    const alts = [...metas(head, 'og:image:alt'), ...metas(head, 'twitter:image:alt')];
    if (image === DEFAULT_IMAGE) {
      assert.deepEqual(alts, [site.ogImageAlt[lang], site.ogImageAlt[lang]]);
    } else {
      assert.deepEqual(alts.filter((alt) => DEFAULT_ALTS.includes(alt)), []);
    }
  });

  // Scenario: og:locale es el idioma de la página y los alternates son los otros dos.
  test(`${path}: og:locale is the page's language and the other two are its alternates`, () => {
    assert.deepEqual(metas(head, 'og:locale'), [languages[lang].ogLocale]);
    const others = LANGS.filter((other) => other !== lang).map((other) => languages[other].ogLocale);
    assert.deepEqual(metas(head, 'og:locale:alternate').sort(), others.sort());
  });
}
