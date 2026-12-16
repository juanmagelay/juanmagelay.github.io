// Checks for the case study Auronix Portal: from tickets to self-service, and for the pieces it brought to every case:
// the 30-second summary (CaseSummary.astro), Next case and the key facts on the case card, plus its table of request
// types (DataTable.astro), its monthly chart (BarChart.astro) and its before and after map (BeforeAfter.astro).
// The source checks run as they are; the rest read the built site, so run npm run build first.
// Editorial criteria (the text, the translations, the images and their captions) are PO validation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertBuilt, findDashes, unlistedCaseStudies } from './site-checks.mjs';
import { LANGS, localizePath, ui } from '../src/i18n.mjs';
import { site } from '../src/site.config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const casesDir = join(root, 'src/content/case-studies');

const SLUG = 'auronix-portal';
const CASE_PATH = `/case-studies/${SLUG}/`;

// The English page, as the PO's final text gives it. The description is the card's subtitle, which is also the
// meta description.
const CARD = {
  title: 'Auronix Portal: from tickets to self-service',
  dek: 'How at Auronix we let clients handle on their own the most frequent requests they used to send the Delivery team by ticket.',
  description: "How I moved metrics and bot changes from Auronix's backlog to a platform enterprise clients use on their own.",
};
const HIGHLIGHTS = [
  '+4 platforms folded into the Portal',
  'Metrics for every client, up from fewer than 1 in 10',
  '32 bot changes a month made by clients, against a goal of 17',
];
const SUMMARY = { title: 'At a glance', labels: ['Role', 'Team', 'Timeline', 'Problem', 'Key decision', 'Evidence'] };
const SECTIONS = [
  'The problem',
  'Decision 1: metrics before bot editing',
  'Decision 2: let support tickets set the roadmap',
  'Decision 3: set the bar before building, and measure it ourselves',
  'Results',
  "What didn't go as planned",
  'My role',
  'Looking back',
];
// The bold label of each paragraph in the decisions, as the text has them.
const LABELS = [
  ['The brief:', 'What clients needed most:', 'The call, with the VP of Product:', 'What it cost:'],
  ['The question:', 'What I did:', 'The call, with the VP of Product:', 'What it cost:', 'Testing it.', 'A constraint I worked with.'],
  ['The call:'],
];
// Sections with a list, by their place in SECTIONS, and how many items the list has.
const LISTS = [
  { section: 0, items: 3 },
  { section: 4, items: 6 },
  { section: 6, items: 6 },
  { section: 7, items: 3 },
];

const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
// The build turns the text's straight apostrophes into typographic ones; the checks compare them as straight.
const stripTags = (fragment) =>
  decode(fragment.replace(/<[^>]+>/g, ''))
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
const attribute = (tag, name) => {
  const value = tag?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return value === undefined ? undefined : decode(value);
};
// /_astro/portal-home.n-r08oDv_1D3Vyx.webp -> portal-home: the source file, whatever the size or format.
const stem = (src) => (src ?? '').split('/').pop().split('.')[0];
const classOf = (tag) => (tag.match(/\sclass="([^"]*)"/)?.[1] ?? '').split(/\s+/);
// Every <tagName> with the class `name`, from its opening tag to its closing one. For elements that don't nest.
const elements = (html, tagName, name) =>
  [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'g'))]
    .filter(([tag]) => classOf(tag).includes(name))
    .map((match) => html.slice(match.index, html.indexOf(`</${tagName}>`, match.index) + tagName.length + 3));
const builtFile = (sitePath) => join(dist, sitePath, 'index.html');
const read = (sitePath) => (existsSync(builtFile(sitePath)) ? readFileSync(builtFile(sitePath), 'utf8') : '');
// The article body only: from the prose to the end of the article.
const bodyOf = (html) => {
  const start = html.indexOf('class="prose"');
  return start < 0 ? '' : html.slice(start, html.indexOf('</article>', start));
};
// Each h2 section of the body, from its heading to the next one.
const sectionsOf = (body) => {
  const starts = [...body.matchAll(/<h2\b/g)].map((match) => match.index);
  return starts.map((start, index) => {
    const html = body.slice(start, starts[index + 1]);
    return { title: stripTags(html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)[1]), html };
  });
};
// Capitals only at the start and in proper nouns, the pronoun I and acronyms.
const PROPER = new Set(['I', 'AI', 'IA', 'Auronix', 'Portal', 'VP']);
const inSentenceCase = (text) => {
  const [first, ...rest] = text.split(/\s+/);
  return first[0] === first[0].toUpperCase() && rest.every((word) => word[0] === word[0].toLowerCase() || PROPER.has(word.replace(/\W+$/, '')));
};

// Source checks: they need no build.

test('the case study exists', () => {
  assert.ok(existsSync(join(casesDir, `${SLUG}.mdx`)), `Missing src/content/case-studies/${SLUG}.mdx`);
});

test('the case study files have no em or en dashes', () => {
  const files = [`${SLUG}.mdx`, `es/${SLUG}.mdx`, `pt/${SLUG}.mdx`].filter((file) => existsSync(join(casesDir, file)));
  const found = files.flatMap((file) => findDashes(readFileSync(join(casesDir, file), 'utf8')).map((dash) => `${file}: ${dash}`));
  assert.deepEqual(found, []);
});

// Checks on the built site.

test('the site is built', () => {
  assertBuilt(dist);
});

for (const lang of LANGS) {
  const path = localizePath(CASE_PATH, lang);
  const html = read(path);
  const body = bodyOf(html);
  const sections = sectionsOf(body);
  const t = ui[lang];
  // A language is checked once its translation is built; npm test names a missing one in case-studies.test.mjs.
  const skip = !html && lang !== 'en';

  test(`${path} is built`, { skip }, () => {
    assertBuilt(builtFile(path));
  });

  // Scenario: el título es el h1 de la página, y el title y la meta description son el título y la bajada de la tarjeta.
  test(`${path}: the title is the only h1, and the title and meta description are the case's title and card subtitle`, { skip }, () => {
    const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(([, inner]) => stripTags(inner));
    assert.equal(h1s.length, 1, 'Expected one h1');
    const title = decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
    const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
    const dek = stripTags(html.match(/<p\b[^>]*class="dek"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
    assert.equal(title, `${h1s[0]} | ${site.name}`);
    assert.equal(decode(html.match(/<meta property="og:description" content="([^"]*)"/)?.[1] ?? ''), description);
    if (lang === 'en') assert.deepEqual({ title: h1s[0], dek, description }, CARD);
  });

  // Scenario: el resumen "At a glance" se ve distinto del resto y se lee en 30 segundos.
  test(`${path}: At a glance is a box of its own between the head and the body, with its six facts in a list`, { skip }, () => {
    const start = html.indexOf('class="case-summary"');
    assert.ok(start > 0, 'No summary box');
    assert.ok(start > html.indexOf('class="container page-head') && start < html.indexOf('class="prose"'), 'The summary is not between the head and the body');
    const box = html.slice(start, html.indexOf('</section>', start));
    const heading = box.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    assert.ok(heading, 'The summary has no h2');
    const labels = [...box.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>/g)].map(([, label]) => stripTags(label));
    const values = [...box.matchAll(/<dd\b[^>]*>([\s\S]*?)<\/dd>/g)].map(([, value]) => stripTags(value));
    assert.equal(labels.length, 6, 'Expected six facts');
    assert.ok(values.every(Boolean), 'A fact has no value');
    if (lang === 'en') {
      assert.equal(stripTags(heading[1]), SUMMARY.title);
      assert.deepEqual(labels, SUMMARY.labels);
      assert.match(values[5], /^The Portal replaced more than four platforms, in full for the use cases it covers\./);
      assert.ok(values[5].includes('As of December 2026, clients use Auronix Send only for SMS and email'), 'Evidence does not date what is left of Send');
    }
    // Some values carry bold and italics, as in the body: the key idea in bold, the term it defines in italics.
    assert.match(box, /<dd\b[^>]*>[^]*?<strong\b/, 'No bold in the summary');
    assert.match(box, /<dd\b[^>]*>[^]*?<em\b/, 'No italics in the summary');
    assert.doesNotMatch(stripTags(box), /\*/, 'An asterisk shows instead of bold or italics');
  });

  // Scenario: jerarquía semántica: secciones como h2 y listas como listas.
  test(`${path}: the sections are h2, in the text's order and in sentence case`, { skip }, () => {
    assert.deepEqual([...body.matchAll(/<(h[1-6])\b/g)].map(([, tag]) => tag).filter((tag) => tag !== 'h2'), [], 'A heading that is not an h2');
    assert.equal(sections.length, SECTIONS.length, 'Different number of sections');
    assert.deepEqual(sections.map((section) => section.title).filter((title) => !inSentenceCase(title)), []);
    if (lang === 'en') assert.deepEqual(sections.map((section) => section.title), SECTIONS);
  });

  test(`${path}: the lists of the text are lists`, { skip }, () => {
    for (const list of LISTS) {
      const items = [...(sections[list.section]?.html.match(/<ul\b[\s\S]*?<\/ul>/)?.[0] ?? '').matchAll(/<li\b/g)];
      assert.equal(items.length, list.items, `${SECTIONS[list.section]}: expected a list of ${list.items} items`);
    }
  });

  // Scenario: cada decisión mantiene sus rótulos en negrita.
  test(`${path}: each decision keeps the bold label of each paragraph`, { skip }, () => {
    LABELS.forEach((expected, index) => {
      const decision = sections[index + 1]?.html ?? '';
      const labels = [...decision.matchAll(/<p>\s*<strong>([\s\S]*?)<\/strong>/g)].map(([, label]) => stripTags(label));
      assert.equal(labels.length, expected.length, `Decision ${index + 1}: expected ${expected.length} bold labels`);
      if (lang === 'en') assert.deepEqual(labels, expected);
    });
  });

  // Scenario: el hero abre el cuerpo, carga primero, no lleva caption y es la imagen que se comparte.
  test(`${path}: the hero opens the body, loads first and is the image the page shares`, { skip }, () => {
    const first = body.slice(body.indexOf('>') + 1).trimStart();
    assert.match(first, /^<figure\b/, 'The body does not open with a figure');
    const hero = first.slice(0, first.indexOf('</figure>'));
    const image = hero.match(/<img\b[^>]*>/)?.[0];
    assert.equal(stem(attribute(image, 'src')), 'cover');
    assert.equal(attribute(image, 'loading'), 'eager');
    assert.ok(attribute(image, 'alt')?.trim(), 'The hero has no alt text');
    assert.ok(!/<figcaption\b/.test(hero), 'The hero has a caption');
    assert.equal(stem(attribute(html.match(/<meta property="og:image"[^>]*>/)?.[0], 'content')), 'cover');
  });

  // Scenario: cada captura va en su sección, con texto alternativo y caption.
  test(`${path}: each screenshot sits in its section, with alt text and a caption`, { skip }, () => {
    const files = (fragment) => [...fragment.matchAll(/<img\b[^>]*>/g)].map(([tag]) => stem(attribute(tag, 'src')));
    assert.deepEqual(
      sections.map((section) => files(section.html)),
      [[], ['bot-metrics-first-version', 'bot-metrics-metabase'], ['flow-editor', 'message-editor'], [], ['portal-home'], [], [], []]
    );
    for (const section of sections.slice(1, 3)) {
      for (const figure of elements(section.html, 'figure', 'figure')) {
        assert.ok(attribute(figure.match(/<img\b[^>]*>/)?.[0], 'alt')?.trim(), 'A screenshot has no alt text');
        assert.ok(stripTags(figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), 'A screenshot has no caption');
      }
    }
    // In Decision 2: the table after "What I did", branch creation after the call and the editor after "Testing it".
    const blocks = [...sections[2].html.matchAll(/<p>\s*<strong>|<figure\b[^>]*>/g)].map(([tag]) =>
      tag.startsWith('<p') ? 'text' : classOf(tag).includes('data-table-figure') ? 'table' : 'image'
    );
    assert.deepEqual(blocks, ['text', 'text', 'table', 'text', 'image', 'text', 'text', 'image', 'text']);
  });

  // Scenario: en Decision 1, la primera versión de las métricas de bots y la de ahora en Metabase, una al lado de la otra.
  test(`${path}: Decision 1 compares the first bot metrics with the current ones, after the call`, { skip }, () => {
    const pairs = elements(sections[1].html, 'figure', 'figure-grid-pair');
    assert.equal(pairs.length, 1, 'Expected one pair of screenshots');
    const images = [...pairs[0].matchAll(/<img\b[^>]*>/g)].map(([tag]) => tag);
    assert.deepEqual(images.map((tag) => stem(attribute(tag, 'src'))), ['bot-metrics-first-version', 'bot-metrics-metabase']);
    for (const tag of images) assert.ok(attribute(tag, 'alt')?.trim(), 'A screenshot has no alt text');
    const labels = [...pairs[0].matchAll(/<p\b[^>]*class="[^"]*\bfigure-grid-label\b[^"]*"[^>]*>([\s\S]*?)<\/p>/g)].map(([, label]) => stripTags(label));
    assert.equal(labels.length, 2, 'Each screenshot needs its label');
    if (lang === 'en') assert.deepEqual(labels, ['First version', 'Now, in Metabase']);
    assert.ok(stripTags(pairs[0].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), 'The pair has no caption');
    const blocks = [...sections[1].html.matchAll(/<p>\s*<strong>|<figure\b[^>]*>/g)].map(([tag]) => (tag.startsWith('<p') ? 'text' : 'pair'));
    assert.deepEqual(blocks, ['text', 'text', 'text', 'pair', 'text']);
  });

  // Scenario: la columna derecha del encabezado muestra la ficha del producto con una captura, como la del juego en El Diablo.
  test(`${path}: the head's right column shows the product's fact sheet with a capture`, { skip }, () => {
    assert.match(html, /class="[^"]*\bpage-head-with-aside\b/);
    const sheet = html.match(/<aside\b[^>]*class="[^"]*\bfact-sheet\b[^"]*"[^>]*>([\s\S]*?)<\/aside>/);
    assert.ok(sheet, 'No fact sheet');
    assert.equal(attribute(sheet[0], 'aria-label'), t.aboutProduct);
    const image = sheet[1].match(/<img\b[^>]*>/)?.[0];
    assert.equal(stem(attribute(image, 'src')), 'cover-portrait');
    assert.ok(attribute(image, 'alt')?.trim(), 'The image has no alt text');
    const labels = [...sheet[1].matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>/g)].map(([, label]) => stripTags(label));
    assert.deepEqual(labels, [t.product.platform, t.product.channels, t.product.clients, t.product.users]);
    const facts = stripTags(sheet[1]);
    if (lang === 'en') {
      // Users says why there are hundreds and not millions: the Portal is B2B.
      for (const value of ['Web', 'WhatsApp, SMS and email', 'banks, retailers and telcos', '769 people from 86 client companies', 'B2B']) {
        assert.ok(facts.includes(value), `Missing ${value}`);
      }
    }
    // The product's name is the context, in the spec list on the left: the fact sheet doesn't repeat it.
    assert.ok(!facts.includes('Auronix Portal'), 'The fact sheet repeats the product name');
  });

  // Scenario: los 12 tipos de pedido van en una tabla, con el total y la prioridad de cada uno: la 1, rellena, en los que
  // cubrió el primer lanzamiento.
  test(`${path}: the 12 request types are a table, with the total and the priority each one got`, { skip }, () => {
    const figure = elements(sections[2].html, 'figure', 'data-table-figure')[0] ?? '';
    const table = figure.match(/<table\b[\s\S]*?<\/table>/)?.[0] ?? '';
    const rows = [...(table.match(/<tbody\b[\s\S]*?<\/tbody>/)?.[0] ?? '').matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map(([, attributes, row]) => {
      const tag = row.match(/<span\b[^>]*class="([^"]*\bdata-table-tag\b[^"]*)"[^>]*>([\s\S]*?)<\/span>/);
      return {
        marked: /\bis-marked\b/.test(attributes),
        tag: tag && { label: stripTags(tag[2]), strong: tag[1].split(/\s+/).includes('is-strong') },
        cells: [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(([, cell]) => stripTags(cell)),
      };
    });
    assert.equal(rows.length, 12, 'Expected 12 request types');
    const tickets = rows.map((row) => Number(row.cells[0]));
    const shares = rows.map((row) => Number(row.cells[1].replace(/\D/g, '')));
    assert.equal(tickets.reduce((sum, value) => sum + value, 0), 193, 'The tickets do not add up to 193');
    assert.deepEqual([...tickets].sort((a, b) => b - a), tickets, 'The rows are not by volume');
    const total = stripTags(table.match(/<tfoot\b[\s\S]*?<\/tfoot>/)?.[0] ?? '');
    assert.match(total, /193/);
    // The text: three types made up 52% of the tickets, 26%, 13% and 13%.
    assert.deepEqual(shares.slice(0, 3), [26, 13, 13]);
    // Priority 1, filled, with the row's name in the accent: the first release, the three prioritized types plus Add a
    // branch, since a new branch can be a survey. The text says they covered requests behind 63% of the tickets.
    const first = rows.map((row) => Boolean(row.tag?.strong));
    assert.deepEqual(first, rows.map((_, index) => index < 4), 'Priority 1 is not on the first four rows');
    assert.deepEqual(rows.map((row) => row.marked), first, 'A Priority 1 row is not in the accent');
    const share = (picked) => Math.round((100 * picked.reduce((sum, row) => sum + Number(row.cells[0]), 0)) / 193);
    assert.equal(share(rows.filter((row) => row.tag?.strong)), 63, 'Priority 1 does not add up to 63% of the tickets');
    // Coverage: clients can make on their own the kinds of change behind more than 80% of the 2024 tickets.
    assert.ok(share(rows.filter((row) => row.tag)) > 80, 'The tagged types are not more than 80% of the tickets');
    assert.equal(new Set(rows.filter((row) => row.tag?.strong).map((row) => row.tag.label)).size, 1, 'Priority 1 rows carry different tags');
    // Each later type with the priority and quarter the PO gave; the ones left untagged weren't taken.
    if (lang === 'en') {
      const P1 = 'Priority 1 (Q4 2024)';
      const P3 = 'Priority 3 (Q2 2025)';
      assert.deepEqual(rows.map((row) => row.tag?.label ?? null), [P1, P1, P1, P1, 'Priority 2 (Q1 2025)', P3, null, null, null, P3, null, P3]);
    }
    assert.doesNotMatch(stripTags(table), /TODO/, 'A tag is still a placeholder');
    assert.ok(stripTags(figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), 'The table has no visible caption');
  });

  // Scenario: en Results, la home del Portal marca las cuatro tarjetas que antes estaban en las plataformas legacy o iban
  // por ticket, con una leyenda numerada, entre la lista y el gráfico.
  test(`${path}: Results marks on the Portal's home where each legacy task lives now, between the list and the chart`, { skip }, () => {
    const results = sections[4].html;
    const annotated = elements(results, 'figure', 'annotated-figure')[0] ?? '';
    assert.ok(annotated, 'No annotated home in Results');
    assert.ok(results.indexOf('</ul>') < results.indexOf(annotated), 'The home is not after the list');
    assert.ok(results.indexOf(annotated) < results.indexOf('class="bar-chart'), 'The home is not before the chart');
    assert.equal(stem(attribute(annotated.match(/<img\b[^>]*>/)?.[0], 'src')), 'portal-home');
    const marks = annotated.match(/<ol\b[^>]*class="[^"]*\bannotated-figure-marks\b[^"]*"[^>]*>([\s\S]*?)<\/ol>/);
    const legend = annotated.match(/<ol\b[^>]*class="[^"]*\bannotated-figure-legend\b[^"]*"[^>]*>([\s\S]*?)<\/ol>/);
    assert.ok(marks && legend, 'No marks or no legend');
    assert.equal(attribute(marks[0], 'aria-hidden'), 'true', 'Screen readers would hear the outlines');
    const numbers = (list) => [...list.matchAll(/class="annotated-figure-number"[^>]*>([\s\S]*?)<\/span>/g)].map(([, number]) => stripTags(number));
    assert.deepEqual(numbers(marks[1]), ['1', '2', '3', '4']);
    assert.deepEqual(numbers(legend[1]), numbers(marks[1]), 'The legend does not number the same marks');
    const names = [...legend[1].matchAll(/<strong\b[^>]*>([\s\S]*?)<\/strong>/g)].map(([, name]) => stripTags(name));
    assert.equal(names.length, 4);
    if (lang === 'en') assert.deepEqual(names, ['Template management.', 'Send templates.', 'Available bots.', 'Bot metrics.']);
    assert.ok(stripTags(annotated.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), 'The home has no caption');
  });

  // Scenario: Send sigue andando para SMS y email: ningún texto dice que se cerró en 2026.
  test(`${path}: no text says Auronix Send was shut down`, { skip }, () => {
    const text = stripTags(html);
    assert.doesNotMatch(text, /Send in 2026|Send was shut down/);
    if (lang === 'en') {
      assert.match(stripTags(sections[4].html), /As of December 2026, clients use Auronix Send only for SMS and email/);
    }
  });

  // Scenario: los resultados son una botonera de tarjetas, con una palabra grande y su métrica, y cada una abre lo que se logró.
  test(`${path}: Results are cards to press, each with a big word and its metric, that open what was achieved`, { skip }, () => {
    const results = sections[4].html;
    const group = results.slice(results.indexOf('data-result-cards'));
    const cards = [...group.matchAll(/<button\b[^>]*data-result-card[^>]*>([\s\S]*?)<\/button>/g)].map(([tag, inner]) => ({ tag, inner }));
    assert.equal(cards.length, 6, 'Expected six result cards');
    const words = cards.map((card) => stripTags(card.inner.match(/class="result-card-word"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''));
    const metrics = cards.map((card) => stripTags(card.inner.match(/class="result-card-metric"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''));
    assert.ok(words.every((word) => word && !/\s/.test(word)), `Each card needs one big word: ${words}`);
    assert.ok(metrics.every(Boolean), 'A card has no metric');
    if (lang === 'en') assert.deepEqual(words, ['Platforms', 'Metrics', 'Self-service', 'Repeat', 'Reach', 'Coverage']);
    assert.equal(metrics[0], '+4 → 1');
    // A metric made of signs is hidden from screen readers, which hear it in words instead.
    for (const card of cards.filter((card) => /<span aria-hidden="true"/.test(card.inner))) {
      assert.ok(stripTags(card.inner.match(/<span\b[^>]*class="visually-hidden"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''), 'A metric in signs has no words for screen readers');
    }
    for (const card of cards) {
      assert.equal(attribute(card.tag, 'type'), 'button');
      assert.ok(['true', 'false'].includes(attribute(card.tag, 'aria-expanded')), 'A card does not say whether it is open');
      const panelId = attribute(card.tag, 'aria-controls');
      const panel = html.match(new RegExp(`<div\\b[^>]*id="${panelId}"[^>]*>([\\s\\S]*?)<\\/div>`));
      assert.ok(panel, `No panel ${panelId}`);
      assert.equal(attribute(panel[0], 'role'), 'region');
      assert.equal(attribute(panel[0], 'aria-labelledby'), attribute(card.tag, 'id'), 'The panel is not named by its card');
      // Without JavaScript every panel shows, so the built page keeps the whole text.
      assert.equal(attribute(panel[0], 'hidden'), undefined, `Panel ${panelId} is hidden in the built page`);
      assert.match(panel[1], /<p\b[^>]*>\s*<strong\b[^>]*>[\s\S]+?<\/strong>/, 'A panel lost its bold label');
    }
    if (lang === 'en') assert.match(stripTags(results), /Not millions, since it's B2B/);
  });

  // Scenario: algunas frases del texto van como destacados, en su lugar y sin repetirse.
  test(`${path}: three sentences of the text are pull quotes, in their place and said once`, { skip }, () => {
    const quotes = sections.map((section) =>
      [...section.html.matchAll(/<blockquote\b[^>]*class="[^"]*\bpull-quote\b[^"]*"[^>]*>([\s\S]*?)<\/blockquote>/g)].map(([, quote]) => stripTags(quote))
    );
    assert.deepEqual(quotes.map((list) => list.length), [0, 1, 0, 1, 0, 1, 0, 0], 'Expected one pull quote in Decisions 1 and 3 and in What didn\'t go as planned');
    if (lang === 'en') {
      assert.deepEqual(quotes.flat(), [
        'Seeing their own data was self-service too, and it was the urgent part.',
        'I submitted the proposal and wrote the success bar into it: clients would make 17 changes a month on their own, the volume Delivery was handling by ticket.',
        "A conclusion I came to over these years: There's no need to offer self-service for everything a client wants to create.",
      ]);
      for (const quote of quotes.flat()) assert.equal(stripTags(body).split(quote).length - 1, 1, `Said more than once: ${quote}`);
    }
  });

  // Scenario: My role dice que el Portal se hizo creando un design system.
  test(`${path}: My role says the Portal was built along with a design system`, { skip }, () => {
    const role = sections[6].html;
    if (lang === 'en') assert.match(stripTags(role), /Created the Auronix Design System from scratch while building the Portal/);
    else assert.match(stripTags(role), /Auronix Design System/);
  });

  // Scenario: los cambios por mes de 2026 van en un gráfico con la meta y la mediana, y sus datos respaldan el texto.
  test(`${path}: Results charts the changes of each month in 2026, and its data backs the text`, { skip }, () => {
    const chart = elements(sections[4].html, 'figure', 'bar-chart')[0] ?? '';
    assert.ok(chart, 'No chart in Results');
    const months = [...chart.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)]
      .filter(([, attributes]) => /tabindex="0"/.test(attributes))
      .map(([, attributes, item]) => ({
        labeled: /\bis-labeled\b/.test(attributes),
        value: Number(stripTags(item.match(/<span\b[^>]*class="visually-hidden"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? '').match(/:\s*(\d+)/)?.[1]),
      }));
    assert.equal(months.length, 11, 'Expected January to November');
    const values = months.map((month) => month.value);
    const sorted = [...values].sort((a, b) => a - b);
    assert.equal(sorted[5], 32, 'The median is not 32');
    assert.equal(values.filter((value) => value >= 17).length, 8, 'Not 8 of 11 months at 17 or more');
    assert.deepEqual(months.filter((month) => month.labeled).map((month) => month.value), values.filter((value) => value < 17));
    const legend = [...(chart.match(/<ul\b[\s\S]*?<\/ul>/)?.[0] ?? '').matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, item]) => stripTags(item));
    assert.equal(legend.length, 2, 'Expected the goal and the median in the legend');
    assert.ok(legend[0].includes('17') && legend[1].includes('32'));
    assert.ok(stripTags(chart.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), 'The chart has no caption');
  });

  // Scenario: el problema cierra con el mapa de más de cuatro plataformas a un solo Portal.
  test(`${path}: The problem ends with the map from three platforms to the Portal`, { skip }, () => {
    const map = elements(sections[0].html, 'figure', 'before-after')[0] ?? '';
    assert.ok(map, 'No map in The problem');
    const sides = map.split(/<div\b[^>]*class="[^"]*\bbefore-after-side\b/).slice(1);
    assert.equal(sides.length, 2, 'Expected a before and an after');
    const items = (side) => [...side.matchAll(/<li\b[^>]*>\s*<strong\b[^>]*>([\s\S]*?)<\/strong>/g)].map(([, name]) => stripTags(name));
    assert.equal(items(sides[0]).length, 5);
    assert.equal(items(sides[1]).length, 2);
    assert.equal(sides.filter((side) => /class="[^"]*\bbefore-after-groups\b/.test(side)).length, 2, 'The groups of a side are not in one block');
    assert.ok(stripTags(map.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), 'The map has no caption');
    if (lang === 'en') {
      assert.deepEqual(items(sides[0]).slice(0, 3), ['Auronix Send', 'Auronix Flows', 'Auronix Hub']);
      assert.deepEqual(items(sides[1]), ['Auronix Portal', 'Complex bot changes']);
    }
    // More than four platforms: the three for clients, Build and the metrics tools.
    for (const name of ['Build', 'Data Studio', 'Qlik']) assert.ok(stripTags(sides[0]).includes(name), `The map does not name ${name}`);
  });

  // Scenario: el Portal reemplazó más de cuatro plataformas, como dice el CV, en todos los lugares que las cuentan.
  test(`${path}: every place that counts the platforms says more than four`, { skip }, () => {
    const text = stripTags(html);
    assert.doesNotMatch(text, /Two of (the )?three legacy platforms|2 of 3 legacy platforms/);
    if (lang === 'en') {
      for (const phrase of ['The Portal replaced more than four platforms', 'From more than four platforms', 'fully replaced more than four platforms', 'in place of more than four separate platforms']) {
        assert.ok(text.includes(phrase), `Missing: ${phrase}`);
      }
    }
  });

  // Scenario: ninguna página termina sin una acción: el siguiente caso, el contacto y el CV.
  test(`${path}: the page ends with the next case, then contact, LinkedIn and the CV`, { skip }, () => {
    const after = html.slice(html.indexOf('</article>'));
    const next = after.match(/<section\b[^>]*class="[^"]*\bnext-case\b[^"]*"[^>]*>([\s\S]*?)<\/section>/);
    assert.ok(next, 'No Next case after the article');
    assert.equal(stripTags(next[1].match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? ''), t.nextCase);
    const link = next[1].match(/<a\b[^>]*href="([^"]*)"/)?.[1];
    assert.ok(link?.startsWith(localizePath('/case-studies/', lang)) && link !== path, `Next case links to ${link}`);
    const footer = after.slice(after.indexOf('<footer'));
    assert.match(footer, /class="copy-email"/, 'No email to copy');
    assert.match(footer, /data-umami-event="linkedin"/, 'No LinkedIn link');
    assert.match(footer, /data-umami-event="cv-download"/, 'No CV button');
  });
}

// Scenario: con dos casos o más, cada caso cierra con el siguiente, y el más antiguo lleva al más nuevo.
// Scenario: los tags del encabezado quedan a 24px de la lista de datos y alineados por su texto, también en producción.
// The page's rule and Tag.astro's margin: 0 used to weigh the same, and the build loads Tag.astro's last.
test("every case head moves its tags down and left with a rule that outweighs Tag.astro's margin", () => {
  const html = read(CASE_PATH);
  const rule = html.match(/\.page-head-text>([^{]*\bcase-tags\b[^{]*)\{([^}]*)\}/);
  assert.ok(rule, 'No rule for the head tags');
  assert.ok((rule[1].match(/\.[\w-]+/g) ?? []).length >= 2, `Too weak to beat .tag-list[data-astro-cid]: ${rule[1]}`);
  assert.match(rule[2], /margin-top:var\(--space-6\)/);
  assert.match(rule[2], /margin-left:calc\(/);
});

// Unlisted cases end with the newest case too (tests/case-studies.test.mjs), but no case leads to them.
test('every case study ends with the card of the next one', () => {
  const dir = join(dist, 'case-studies');
  const unlisted = unlistedCaseStudies(casesDir);
  const slugs = existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !unlisted.includes(entry.name))
        .map((entry) => entry.name)
    : [];
  assert.ok(slugs.length > 1, 'Expected two cases or more');
  const targets = slugs.map((slug) => {
    const html = read(`/case-studies/${slug}/`);
    const next = html.match(/<section\b[^>]*class="[^"]*\bnext-case\b[^"]*"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
    return next.match(/<a\b[^>]*href="\/case-studies\/([^/"]+)\/"/)?.[1];
  });
  assert.ok(targets.every(Boolean), 'A case has no Next case');
  assert.ok(targets.every((target, index) => target !== slugs[index]), 'A case links to itself');
  assert.equal(new Set(targets).size, slugs.length, 'Two cases link to the same next case');
});

// Scenario: la tarjeta del caso en la home muestra el título y la bajada; Next case muestra los datos.
// The home shows the 2 newest cases, his call of 2026-12-15: the Portal's card, while it is one of them, has its title
// and its subtitle and no facts; the facts show in Next case, on the collections case, which leads to the Portal.
for (const lang of LANGS) {
  const path = localizePath('/', lang);
  const html = read(path);
  const href = localizePath(CASE_PATH, lang);
  const card = [...html.matchAll(/<article\b[^>]*class="[^"]*\bcase-card\b[^"]*"[^>]*>([\s\S]*?)<\/article>/g)]
    .map(([, inner]) => inner)
    .find((inner) => inner.includes(`href="${href}"`));
  const skip = !card;

  test(`${path}: the Portal's case card shows its title and its subtitle, no facts`, { skip }, () => {
    const title = stripTags(card.match(/<h3\b[^>]*class="case-card-title"[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? '');
    const summary = stripTags(card.match(/<p\b[^>]*class="case-card-summary"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
    assert.ok(!card.includes('case-card-highlights'), 'The home card shows the facts');
    if (lang === 'en') assert.deepEqual({ title, summary }, { title: CARD.title, summary: CARD.description });
  });

  const collections = read(localizePath('/case-studies/ai-collections/', lang));
  const next = collections.match(/<section\b[^>]*class="[^"]*\bnext-case\b[^"]*"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  test(`${localizePath('/case-studies/ai-collections/', lang)}: Next case shows the Portal's three facts`, { skip: !next.includes(`href="${href}"`) }, () => {
    const facts = [...(next.match(/<ul\b[^>]*class="case-card-highlights"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? '').matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(
      ([, fact]) => stripTags(fact)
    );
    assert.equal(facts.length, 3, 'Expected three facts');
    if (lang === 'en') assert.deepEqual(facts, HIGHLIGHTS);
  });
}
