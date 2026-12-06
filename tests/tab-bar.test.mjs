// The navigation below 1024px: the tab bar fixed at the bottom of the screen and the menu sheet it opens, in each
// language. Issue #24. The checks on dist/ need npm run build first. How it looks and moves on a phone and a tablet
// (360, 390, 768, 1023 and 1024px, light and dark, opening and closing the sheet) is PO validation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertBuilt, isRedirect, pathForFile } from './site-checks.mjs';
import { classDeclarations, parseTokens } from './design-checks.mjs';
import { LANGS, languages, langFromPath, localizePath, ui } from '../src/i18n.mjs';
import { NAV, TAB_BAR_MAX, navFor } from '../src/lib/nav.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const tokens = parseTokens(readFileSync(join(root, 'src/styles/tokens.css'), 'utf8'));

// Each rule must fail on an example that breaks it.

// Scenario: la tab bar lleva Inicio, Casos, Artículos, Juegos y Menú, y el resto va al menú.
test('the tab bar holds Home, Cases, Writing and Games, and the menu sheet holds Contact', () => {
  assert.deepEqual(navFor('tab-bar', '/').map((item) => [item.label, item.href]), [
    ['Home', '/'],
    ['Cases', '/case-studies/'],
    ['Writing', '/writing/'],
    ['Games', '/games/'],
  ]);
  assert.deepEqual(navFor('tab-bar', '/es/').map((item) => item.label), ['Inicio', 'Casos', 'Artículos', 'Juegos']);
  assert.deepEqual(navFor('tab-bar', '/pt/').map((item) => item.label), ['Início', 'Casos', 'Artigos', 'Jogos']);
  assert.deepEqual(navFor('menu-sheet', '/es/').map((item) => [item.label, item.href]), [['Contacto', '#contact']]);
});

test('the header menu keeps its items, its order and its labels', () => {
  assert.deepEqual(navFor('header', '/').map((item) => [item.label, item.href, item.event]), [
    ['Case studies', '/case-studies/', 'nav-case-studies'],
    ['Writing', '/writing/', 'nav-writing'],
    ['Games', '/games/', 'nav-games'],
    ['Contact', '#contact', 'nav-contact'],
  ]);
});

test('an item is current on its own page and, for a section, on the pages inside it', () => {
  const current = (path) => Object.fromEntries(navFor('tab-bar', path).map((item) => [item.key, item.current]));
  assert.deepEqual(current('/'), { home: 'page', 'case-studies': undefined, writing: undefined, games: undefined });
  assert.deepEqual(current('/es/writing/'), { home: undefined, 'case-studies': undefined, writing: 'page', games: undefined });
  assert.deepEqual(current('/pt/games/hurlinstein3d/'), { home: undefined, 'case-studies': undefined, writing: undefined, games: 'true' });
  assert.equal(navFor('menu-sheet', '/').find((item) => item.key === 'contact').current, undefined);
});

// Apple's Human Interface Guidelines: up to five tabs. Menu is the fifth.
test('the tab bar holds at most four destinations plus Menu', () => {
  assert.equal(TAB_BAR_MAX, 4);
  assert.ok(NAV.filter((item) => item.places.includes('tab-bar')).length <= TAB_BAR_MAX);
});

test('every destination has its label in each language and its icon file', () => {
  for (const lang of LANGS) {
    for (const place of ['header', 'tab-bar', 'menu-sheet']) {
      for (const item of navFor(place, localizePath('/', lang))) {
        assert.ok(item.label, `${item.key} has no ${place} label in ${lang}`);
      }
    }
    for (const key of ['menu', 'closeMenu', 'languageLabel']) assert.ok(ui[lang][key], `ui.${lang}.${key} is missing`);
  }
  for (const item of NAV) assert.ok(existsSync(join(root, 'src/assets/icons', `${item.icon}.svg`)), `No icon file for ${item.icon}`);
  for (const icon of ['menu', 'close', 'chevron_right', 'language']) assert.ok(existsSync(join(root, 'src/assets/icons', `${icon}.svg`)), `No icon file for ${icon}`);
});

// The icons follow the design system: Material Symbols Rounded, weight 200, as Google publishes them.
test('the new icons are Material Symbols as Google publishes them, with no script or link', () => {
  for (const icon of ['home', 'work', 'article', 'sports_esports', 'menu', 'mail', 'chevron_right', 'language']) {
    const svg = readFileSync(join(root, 'src/assets/icons', `${icon}.svg`), 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" height="24" viewBox="0 -960 960 960" width="24"><path d="[^"]+"\/><\/svg>\s*$/, `${icon}.svg`);
  }
});

test('the scrim is dark ink at 60% in both themes, so the page dims and never lightens', () => {
  assert.equal(tokens.light['--color-scrim'], 'color-mix(in srgb, #14161B 60%, transparent)');
  assert.equal(tokens.dark['--color-scrim'], tokens.light['--color-scrim']);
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
const stripTags = (fragment) => decode(fragment.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const attribute = (tag, name) => {
  const value = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return value === undefined ? undefined : decode(value);
};
const between = (html, start, end) => {
  const from = html.indexOf(start);
  return from === -1 ? '' : html.slice(from, html.indexOf(end, from) + end.length);
};
const links = (html) =>
  [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(([whole, inner]) => {
    const tag = whole.match(/^<a\b[^>]*>/)[0];
    return {
      label: stripTags(inner),
      href: attribute(tag, 'href'),
      current: attribute(tag, 'aria-current'),
      event: attribute(tag, 'data-umami-event'),
      location: attribute(tag, 'data-umami-event-location'),
      tag,
    };
  });

const files = existsSync(dist) ? htmlFiles(dist) : [];
const pages = files
  .map((file) => ({ file, path: pathForFile(relative(dist, file)), html: readFileSync(file, 'utf8') }))
  .filter(({ html }) => !isRedirect(html));

for (const { path, html } of pages) {
  const lang = langFromPath(path);
  const copy = ui[lang];
  const bar = between(html, '<nav class="tab-bar"', '</nav>');
  const sheet = between(html, '<dialog id="menu-sheet"', '</dialog>');

  // Scenario: la navegación de móviles va después del header y antes del contenido.
  test(`${path}: the tab bar and its menu sheet come once, after the header and before the content`, () => {
    assert.equal(html.match(/<nav class="tab-bar"/g)?.length, 1, 'One tab bar');
    assert.equal(html.match(/<dialog id="menu-sheet"/g)?.length, 1, 'One menu sheet');
    const header = html.indexOf('</header>');
    assert.ok(header < html.indexOf('<nav class="tab-bar"'), 'The tab bar comes after the header');
    assert.ok(html.indexOf('</dialog>') < html.indexOf('<main'), 'The menu sheet comes before the content');
    assert.equal(attribute(bar.match(/^<nav\b[^>]*>/)[0], 'aria-label'), copy.navLabel);
  });

  // Scenario: cada tab lleva a su sección en el idioma de la página y marca dónde estoy.
  test(`${path}: each tab goes to its section in the page's language and the current one says so`, () => {
    const expected = navFor('tab-bar', path);
    assert.deepEqual(
      links(bar).map((link) => [link.label, link.href, link.current, link.event, link.location]),
      expected.map((item) => [item.label, item.href, item.current, item.event, 'tab-bar'])
    );
    assert.ok(links(bar).filter((link) => link.current).length <= 1, 'At most one current tab');
  });

  // Scenario: Menú abre el menú y se cierra con su botón.
  test(`${path}: Menu opens the menu sheet, and its close button closes it`, () => {
    const menu = bar.match(/<button\b[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(menu, 'Menu is a button');
    assert.equal(stripTags(menu[1]), copy.menu);
    assert.equal(attribute(menu[0], 'commandfor'), 'menu-sheet');
    assert.equal(attribute(menu[0], 'command'), 'show-modal');
    assert.equal(attribute(menu[0], 'aria-haspopup'), 'dialog');

    const titleId = attribute(sheet.match(/^<dialog\b[^>]*>/)[0], 'aria-labelledby');
    assert.equal(stripTags(sheet.match(new RegExp(`<h2\\b[^>]*id="${titleId}"[^>]*>([\\s\\S]*?)</h2>`))?.[1] ?? ''), copy.menu);
    const close = sheet.match(/<button\b[^>]*>([\s\S]*?)<\/button>/);
    assert.equal(attribute(close[0], 'commandfor'), 'menu-sheet');
    assert.equal(attribute(close[0], 'command'), 'close');
    assert.equal(stripTags(close[1]), copy.closeMenu, 'Screen readers hear the close button');
  });

  // Scenario: el menú lleva a Contacto y cambia el idioma de la misma página.
  test(`${path}: the menu sheet goes to Contact and switches the page's language`, () => {
    const rows = links(between(sheet, '<ul class="menu-sheet-rows"', '</ul>'));
    assert.deepEqual(
      rows.map((row) => [row.label, row.href, row.event, row.location]),
      navFor('menu-sheet', path).map((item) => [item.label, item.href, item.event, 'menu-sheet'])
    );

    const section = between(sheet, '<section class="menu-sheet-section"', '</section>');
    const titleId = attribute(section.match(/^<section\b[^>]*>/)[0], 'aria-labelledby');
    assert.equal(stripTags(section.match(new RegExp(`<h3\\b[^>]*id="${titleId}"[^>]*>([\\s\\S]*?)</h3>`))?.[1] ?? ''), copy.languageLabel);
    const nav = section.match(/<nav\b[^>]*>/)[0];
    assert.equal(attribute(nav, 'aria-labelledby'), titleId);
    assert.deepEqual(
      links(section).map((link) => [link.label, link.href, attribute(link.tag, 'hreflang'), attribute(link.tag, 'lang'), link.current, link.event, attribute(link.tag, 'data-umami-event-language'), link.location]),
      LANGS.map((other) => [
        languages[other].name,
        localizePath(path, other),
        other,
        languages[other].htmlLang,
        other === lang ? 'true' : undefined,
        'language-switch',
        other,
        'menu-sheet',
      ])
    );
  });
}

// Scenario: debajo de 1024px el header deja solo el nombre y el CV, y la tab bar queda fija abajo.
test('below 1024px the tab bar is fixed at the bottom and the header keeps only the name and the CV', () => {
  const page = pages.find(({ path }) => path === '/');
  const css = [...page.html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="(\/[^"]+)"/g)].map(([, href]) => readFileSync(join(dist, href), 'utf8')).join('\n');
  assert.match(classDeclarations(css, 'tab-bar'), /display:none/, 'Hidden from 1024px');
  const bar = classDeclarations(css, 'tab-bar', 'width<64rem');
  assert.match(bar, /display:block/);
  assert.match(bar, /position:fixed/);
  assert.match(bar, /inset:auto 0 0/);
  assert.match(bar, /env\(safe-area-inset-bottom\)/, 'The safe area below the bar');
  assert.match(classDeclarations(css, 'site-nav-wrap', 'width<64rem'), /display:none/, 'The header menu hides below 1024px');
  assert.match(classDeclarations(css, 'site-lang-wrap', 'width<64rem'), /display:none/, 'The header languages hide below 1024px');
  // The page leaves room for the bar at its end, and keyboard focus is scrolled clear of it (WCAG 2.4.11).
  assert.match(css, /@media \(width<64rem\)\{[^@]*body\{padding-bottom:var\(--layout-tab-bar-total\)\}/);
  assert.match(css, /@media \(width<64rem\)\{[^@]*html\{scroll-padding-bottom:var\(--layout-tab-bar-total\)\}/);
  assert.match(css, /\.menu-sheet(?:\[[^\]]*\])?::backdrop\{background:var\(--color-scrim\)\}/);
});
