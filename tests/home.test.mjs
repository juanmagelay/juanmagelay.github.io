// The home: /, /es/ and /pt/. Issue #8.
// The checks on dist/ need npm run build first. The copy and the design against Figma are approved by the PO.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../astro.config.mjs';
import { assertBuilt, checkCanonical, isRedirect } from './site-checks.mjs';
import { LANGS, cvFor, languages, localizePath, ui } from '../src/i18n.mjs';
import { site } from '../src/site.config.mjs';
import { home, recommendationsUrl } from '../src/data/home.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');

const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const stripTags = (fragment) => decode(fragment.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const attribute = (tag, name) => {
  const value = tag?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return value === undefined ? undefined : decode(value);
};

// The built page of a site path, without its <style> blocks and the cover's SVG, so only content is searched.
function readBuilt(sitePath) {
  const file = sitePath.endsWith('/404/') && sitePath.length === 5 ? join(dist, '404.html') : join(dist, sitePath, 'index.html');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}
const content = (html) => html.replace(/<style\b[\s\S]*?<\/style>/g, '').replace(/<svg\b[\s\S]*?<\/svg>/g, '');

// The inner HTML of the first element with this class, matching its closing tag by nesting depth.
function block(html, className, from = 0) {
  const open = new RegExp(`<(\\w+)\\b[^>]*\\bclass="(?:[^"]*\\s)?${className}(?:\\s[^"]*)?"[^>]*>`, 'g');
  open.lastIndex = from;
  const match = open.exec(html);
  if (!match) return undefined;
  const tag = match[1];
  const pattern = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  pattern.lastIndex = match.index + match[0].length;
  let depth = 1;
  for (let next = pattern.exec(html); next; next = pattern.exec(html)) {
    depth += next[1] ? -1 : 1;
    if (depth === 0) return { tag: match[0], inner: html.slice(match.index + match[0].length, next.index), index: match.index };
  }
  return undefined;
}

// Every element with this class, in order.
function blocks(html, className) {
  const found = [];
  for (let item = block(html, className); item; item = block(html, className, item.index + item.tag.length)) found.push(item);
  return found;
}

const text = (html, className) => stripTags(block(html, className)?.inner ?? '');
const links = (fragment) => [...fragment.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(([tag, inner]) => ({ tag, label: stripTags(inner), href: attribute(tag, 'href') }));
// The section whose title has this id.
const section = (html, id) => {
  const start = html.indexOf(`aria-labelledby="${id}"`);
  return start < 0 ? '' : html.slice(start, html.indexOf('</section>', start));
};
// The links of the row titles in a row list, such as /writing/.
const rowLinks = (html) => blocks(html, 'row-title').flatMap((row) => links(row.inner));

test('the site is built', () => {
  assertBuilt(dist);
});

for (const lang of LANGS) {
  const path = localizePath('/', lang);
  const html = content(readBuilt(path));
  const copy = home[lang];
  const t = ui[lang];
  const cv = cvFor(lang);

  // Scenario: La raíz de cada idioma muestra la home.
  test(`${path} is the home in its language, with itself as canonical`, () => {
    assert.ok(html, `No page at ${path}`);
    assert.ok(!isRedirect(html), `${path} redirects`);
    assert.equal(html.match(/<html\b[^>]*\slang="([^"]*)"/)?.[1], languages[lang].htmlLang);
    assert.deepEqual(checkCanonical(html, new URL(path, config.site).href), []);
    assert.equal(stripTags(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''), `${site.name} | ${site.role[lang]}`);
  });

  // Scenario: La primera pantalla dice quién soy y qué hacer.
  test(`${path}: the first screen shows my photo, role, headline, intro and two actions, in that order`, () => {
    const hero = block(html, 'hero')?.inner ?? '';
    const photo = hero.match(/<img\b[^>]*class="hero-photo"[^>]*>/)?.[0];
    assert.equal(attribute(photo, 'alt'), site.photoAlt[lang]);
    assert.equal(text(hero, 'hero-tagline'), copy.tagline);
    assert.equal(text(hero, 'hero-place'), site.location[lang]);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, 'The home has more than one h1');
    assert.equal(stripTags(hero.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''), copy.headline);
    assert.equal(text(hero, 'hero-text'), copy.intro.replaceAll('**', ''));
    const order = ['hero-photo', 'hero-tagline', 'hero-headline', 'hero-text', 'hero-actions'].map((name) => hero.indexOf(`class="${name}"`));
    assert.ok(order.every((index, i) => index >= 0 && (i === 0 || index > order[i - 1])), `First screen out of order: ${order}`);
  });

  test(`${path}: "${copy.seeMyWork}" leads to the case studies and the CV downloads in the page's language`, () => {
    const actions = links(block(html, 'hero-actions')?.inner ?? '');
    assert.deepEqual(
      actions.map((link) => [link.label, link.href]),
      [
        [copy.seeMyWork, localizePath('/case-studies/', lang)],
        [t.downloadCv, cv.href],
      ]
    );
    assert.equal(attribute(actions[1].tag, 'download'), cv.download);
    assert.equal(attribute(actions[1].tag, 'hreflang'), cv.language);
  });

  // Scenario: Cada cifra dice qué mide, de dónde sale y cuándo.
  test(`${path}: each proof card shows the number, what it measures, its source and its period`, () => {
    const cards = blocks(html, 'proof-card');
    assert.equal(cards.length, copy.proof.length);
    assert.ok(cards.length >= 3, 'Fewer than 3 proof cards');
    for (const card of cards) {
      const [number, label, context] = ['proof-number', 'proof-label', 'proof-context'].map((name) => text(card.inner, name));
      assert.match(number, /\d/, `A card without a number: ${label}`);
      assert.ok(label, `A card without a label: ${number}`);
      const [source, period] = context.split(' · ');
      assert.ok(source && period, `"${context}" does not say its source and its period`);
      assert.match(period, /\b20\d\d\b/, `"${context}" has no year`);
    }
  });

  // No proof card names a client (his call of 2026-12-15); dist.test.mjs checks the whole site, the CV PDFs aside.
  // Scenario: la tarjeta de cobranza lleva al caso, en el idioma de la página.
  test(`${path}: a proof card with a link opens its case study, in the page's language`, () => {
    const linked = copy.proof.filter((item) => item.href);
    assert.ok(linked.length > 0, 'No proof card links to a case study');
    const cards = blocks(html, 'proof-card');
    for (const item of linked) {
      const card = cards.find((candidate) => text(candidate.inner, 'proof-label') === item.label);
      assert.ok(card, `No card for "${item.label}"`);
      const found = links(card.inner);
      assert.equal(found.length, 1, 'The card is not one link');
      assert.equal(found[0].href, localizePath(item.href, lang));
      assert.ok(found[0].label.startsWith(text(card.inner, 'proof-number')), 'The link is not named by the number first');
      assert.ok(readBuilt(found[0].href), `No page at ${found[0].href}`);
    }
  });

  test(`${path}: a before and after reads with a word instead of the arrow`, () => {
    const withArrow = blocks(html, 'proof-card').filter((card) => card.inner.includes('→'));
    assert.ok(withArrow.length > 0, 'No before and after card');
    for (const card of withArrow) {
      assert.match(card.inner, /<span aria-hidden="true"[^>]*>→<\/span>/);
      assert.equal(text(card.inner, 'visually-hidden'), copy.arrowWord);
    }
  });

  // Scenario: Las secciones muestran lo más nuevo y llevan a su lista.
  test(`${path}: the sections come in the order of the design, each with its title`, () => {
    const ids = ['home-case-studies', 'home-lead', 'home-recommendations', 'home-games', 'home-writing'];
    const positions = ids.map((id) => html.indexOf(`aria-labelledby="${id}"`));
    assert.ok(html.indexOf('class="home-proof"') < positions[0], 'The proof cards do not come first');
    assert.ok(positions.every((index, i) => index >= 0 && (i === 0 || index > positions[i - 1])), `Sections out of order: ${positions}`);
    const titles = ids.map((id) => stripTags(html.match(new RegExp(`<h2\\b[^>]*id="${id}"[^>]*>([\\s\\S]*?)</h2>`))?.[1] ?? ''));
    assert.deepEqual(titles, [t.caseStudiesTitle, copy.leadTitle, copy.recommendationsTitle, t.gamesTitle, t.writingTitle]);
  });

  // Scenario: la home muestra los 2 casos más nuevos, uno al lado del otro, con poco contenido. His call of 2026-12-15.
  // That they sit side by side from 48rem and take at most 70% of a phone's screen is PO validation.
  test(`${path}: the 2 newest case studies come in the list's order, each card a picture, its title as the link, its summary and its context`, () => {
    const cases = section(html, 'home-case-studies');
    const newest = rowLinks(content(readBuilt(localizePath('/case-studies/', lang)))).slice(0, 2);
    assert.equal(newest.length, 2, 'Fewer than 2 case studies in the list');
    const cards = blocks(cases, 'case-card');
    assert.deepEqual(
      cards.map((card) => links(card.inner).map((link) => [link.label, link.href])),
      newest.map((row) => [[row.label, row.href]])
    );
    for (const card of cards) {
      assert.match(card.tag, /\bis-default\b/, 'Not the default layout');
      assert.ok(attribute(card.inner.match(/<img\b[^>]*>/)?.[0], 'alt')?.length > 20, 'No picture with alt text');
      assert.equal(stripTags(block(card.inner, 'case-card-title')?.inner ?? ''), links(card.inner)[0]?.label, 'The title is not the link');
      assert.ok(text(card.inner, 'case-card-summary'), 'No summary');
      assert.match(text(card.inner, 'case-card-meta'), /\b20\d\d\b/, 'No context and year');
      for (const left of ['tag-list', 'case-card-highlights', 'case-card-link']) assert.ok(!block(card.inner, left), `The card still has ${left}`);
    }
    assert.deepEqual(
      links(block(cases, 'section-head')?.inner ?? '').map((link) => [link.label, link.href]),
      [[copy.allCaseStudies, localizePath('/case-studies/', lang)]]
    );
  });

  test(`${path}: every game is there, Play opens it in a new tab, and the section links to all games`, () => {
    const games = section(html, 'home-games');
    const all = rowLinks(content(readBuilt(localizePath('/games/', lang))));
    const cards = blocks(games, 'game-card');
    assert.ok(cards.length > 0, 'No games on the home');
    assert.deepEqual(
      cards.map((card) => text(card.inner, 'game-card-title')),
      all.map((game) => game.label)
    );
    cards.forEach((card, index) => {
      const [play, page] = links(card.inner);
      assert.equal(attribute(play.tag, 'target'), '_blank');
      assert.match(attribute(play.tag, 'rel') ?? '', /\bnoopener\b/);
      assert.ok(play.label.endsWith(t.opensInNewTab), `Play does not say it opens a new tab: ${play.label}`);
      assert.deepEqual([page.label, page.href], [copy.howItWorks, all[index].href]);
      assert.ok(attribute(card.inner.match(/<img\b[^>]*>/)?.[0], 'alt'), 'A game image without alt text');
    });
    assert.deepEqual(
      links(block(games, 'section-head')?.inner ?? '').map((link) => [link.label, link.href]),
      [[copy.allGames, localizePath('/games/', lang)]]
    );
  });

  test(`${path}: the 3 newest posts are there, and the section links to all of them`, () => {
    const writing = section(html, 'home-writing');
    const newest = rowLinks(content(readBuilt(localizePath('/writing/', lang)))).slice(0, 3);
    assert.equal(newest.length, 3);
    assert.deepEqual(
      rowLinks(writing).map((link) => [link.label, link.href]),
      newest.map((link) => [link.label, link.href])
    );
    assert.deepEqual(
      links(block(writing, 'section-head')?.inner ?? '').map((link) => [link.label, link.href]),
      [[copy.allWriting, localizePath('/writing/', lang)]]
    );
  });

  // Scenario: Las recomendaciones citan con fuente.
  test(`${path}: 3 recommendations, each with its name, the role and company of then, and the year`, () => {
    const items = blocks(section(html, 'home-recommendations'), 'recommendation');
    assert.equal(items.length, 3);
    items.forEach((item, index) => {
      const person = copy.recommendations[index];
      assert.equal(text(item.inner, 'recommendation-name'), person.name);
      const about = text(item.inner, 'recommendation-about');
      assert.ok(about.startsWith(`${person.role}, ${person.company}`), `"${about}" does not start with the role and company`);
      assert.match(about, /· (19|20)\d\d$/, `"${about}" does not end with the year`);
      assert.match(stripTags(item.inner.match(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/)?.[1] ?? ''), /^“.+”$/);
    });
  });

  test(`${path}: the same people, roles and years in every language`, () => {
    const facts = (people) => people.map(({ name, role, company, year }) => [name, role, company, year]);
    assert.deepEqual(facts(copy.recommendations), facts(home.en.recommendations));
  });

  test(`${path}: ${lang === 'es' ? 'the quotes are the originals, with no translation note' : 'the quotes say they are our own translation'}`, () => {
    const recommendations = section(html, 'home-recommendations');
    const note = text(recommendations, 'home-note');
    if (lang === 'es') assert.equal(note, '');
    else assert.match(note, lang === 'en' ? /^Translated from Spanish\.$/ : /^Traduzidas do espanhol\.$/);
    assert.deepEqual(
      links(block(recommendations, 'section-head')?.inner ?? '').map((link) => [link.label, link.href]),
      [[copy.allRecommendations, recommendationsUrl]]
    );
  });

  // Scenario: Los clics que convierten se miden con su ubicación.
  test(`${path}: clicks that convert send their event, with "home", or "hero" for the CV of the first screen`, () => {
    const event = (link) => [attribute(link.tag, 'data-umami-event'), attribute(link.tag, 'data-umami-event-location')];
    const hero = links(block(html, 'hero-actions')?.inner ?? '');
    assert.deepEqual(hero.map(event), [
      ['see-my-work', 'hero'],
      ['cv-download', 'hero'],
    ]);
    assert.equal(attribute(hero[1].tag, 'data-umami-event-language'), cv.language);
    for (const card of blocks(section(html, 'home-case-studies'), 'case-card')) {
      assert.deepEqual(links(card.inner).map(event), [['case-open', 'home']]);
    }
    for (const card of blocks(section(html, 'home-games'), 'game-card')) {
      assert.deepEqual(links(card.inner).map(event), [
        ['game-play', 'home'],
        ['game-open', 'home'],
      ]);
    }
    assert.deepEqual(
      rowLinks(section(html, 'home-writing')).map(event),
      [0, 1, 2].map(() => ['post-open', 'home'])
    );
    // The email: the footer's copy button sends email-copy, and Umami records the page it was clicked on.
    assert.match(html, /<button\b[^>]*data-copy-email=/);
  });

  test(`${path}: search engines get who the site is about`, () => {
    const json = readBuilt(path).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(json, 'No structured data');
    const person = JSON.parse(json);
    assert.equal(person['@type'], 'Person');
    assert.equal(person.name, site.name);
    assert.equal(person.jobTitle, site.role[lang]);
    assert.equal(person.worksFor?.name, site.company.name);
    assert.equal(person.url, new URL(path, config.site).href);
    assert.deepEqual(person.sameAs, [site.linkedin, site.github]);
  });
}

// Scenario: Una URL que no existe ofrece volver a la home.
for (const lang of LANGS) {
  const path = localizePath('/404/', lang);
  test(`${path} links to the home in its language`, () => {
    const html = content(readBuilt(path));
    assert.ok(html, `No page at ${path}`);
    const next = links(block(html, 'not-found-next')?.inner ?? '');
    assert.deepEqual(next[0] && [next[0].label, next[0].href], [ui[lang].notFound.home, localizePath('/', lang)]);
  });
}
