// A locked case, such as the collections case: a public summary and the full text behind a password. This repo and the
// site are public, so the full text may only be in them sealed (src/encrypted/). These checks cover the seal, what git
// follows, and the public part of /case-studies/ai-collections/ in each language. The full case has its own tests, with
// its text, only on Juanma's computer: npm run case:test.
// The source checks run as they are; the rest read the built site, so run npm run build first.
// They check that the full text stays private and that the button and its dialog work. The texts, how many results
// there are, the pictures and how the page looks are PO validation: changing them breaks no test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHRASE_WORDS, assertBuilt, checkCanonical, countClientNames, countPrivatePhrases, plainWords, unlistedCaseStudies } from './site-checks.mjs';
import { createHash } from 'node:crypto';
import { LANGS, localizePath, ui } from '../src/i18n.mjs';
import { home } from '../src/data/home.mjs';
import { site } from '../src/site.config.mjs';
import { ITERATIONS, deriveKey, fromBase64, open, randomBytes, seal } from '../src/lib/case-crypto.mjs';
import { caseParts, passwordProblem } from '../scripts/case-lock.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const casesDir = join(root, 'src/content/case-studies');
const encrypted = join(root, 'src/encrypted');
const SITE = 'https://juanmagelay.github.io';

const SLUG = 'ai-collections';
const CASE_PATH = `/case-studies/${SLUG}/`;

const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const stripTags = (fragment) => decode(fragment.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const read = (sitePath) => {
  const file = join(dist, sitePath, 'index.html');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const TEXT = /\.(html|xml|txt|json|js|mjs|ts|astro|css|webmanifest|mdx?|ya?ml)$/;
const walk = (dir) =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])) : [];

// The seal.

// Scenario: un archivo cifrado con una contraseña se abre con ella y falla con otra.
test('a text sealed with a password opens with it, and not with another one', async () => {
  const text = JSON.stringify({ body: '<p>Señal, 1.234 ☑️</p>' });
  const salt = randomBytes(16);
  const sealed = await seal(text, await deriveKey('four random words together', salt), salt, 3);
  assert.equal(await open(sealed, await deriveKey('four random words together', fromBase64(sealed.salt), sealed.iterations)), text);
  await assert.rejects(open(sealed, await deriveKey('four random words Together', salt)), { name: 'OperationError' });
  assert.ok(!JSON.stringify(sealed).includes('1.234'), 'The sealed file says what it holds');
});

test('a sealed text that someone changed does not open', async () => {
  const salt = randomBytes(16);
  const key = await deriveKey('four random words together', salt);
  const sealed = await seal('text', key, salt, 1);
  const data = fromBase64(sealed.data);
  data[0] ^= 1;
  await assert.rejects(open({ ...sealed, data: btoa(String.fromCharCode(...data)) }, key), { name: 'OperationError' });
});

test('a password typed with spaces around, or twice between words, is the same one', async () => {
  const salt = randomBytes(16);
  assert.deepEqual(await deriveKey('  four random  words together ', salt), await deriveKey('four random words together', salt));
});

test('the command asks for a password when there is none', () => {
  for (const empty of [undefined, '', '   ']) assert.match(passwordProblem(empty), /CASE_PASSWORD/);
  assert.equal(passwordProblem('any password'), undefined);
});

test('what gets sealed is the case without its cover, with its styles, its scripts and its images', async () => {
  const page =
    '<head><style>a{}</style></head><!--summary--><section>S</section><!--/summary--><div class="prose"><!--body--><figure class="figure"><img src="/_astro/cover.webp"></figure>' +
    '<p>B</p><script type="module">run()</script><img src="/_astro/one.webp"><!--/body--></div>';
  const parts = await caseParts(page, async (path) => Buffer.from(path));
  assert.equal(parts.summary, '<section>S</section>');
  assert.equal(parts.body, '<div data-case-cover></div><p>B</p><img src="/_astro/one.webp">');
  assert.deepEqual([parts.styles, parts.scripts], [['a{}'], ['run()']]);
  assert.deepEqual(parts.images, { '/_astro/one.webp': { type: 'image/webp', data: btoa('/_astro/one.webp') } });
  await assert.rejects(caseParts(page.replace('<script type="module">', '<script type="module" src="/a.js">'), async () => Buffer.from('')), /script/);
});

// What git follows.

test('git ignores the folder of the full text and the file of the password, and follows nothing in them', () => {
  assert.deepEqual(git('ls-files', '-z', 'privado', '.env', '.env.*'), []);
  assert.doesNotThrow(() => git('check-ignore', '-q', 'privado/case.mdx'), 'git does not ignore privado/');
  assert.doesNotThrow(() => git('check-ignore', '-q', '.env'), 'git does not ignore .env');
});

test('the alarm for the full text rings on a passage it knows, inside a longer text and with its marks', () => {
  const words = 'one two three four five six seven eight nine ten eleven twelve'.split(' ');
  assert.equal(words.length, PHRASE_WORDS);
  const known = new Set([createHash('sha256').update(words.join(' ')).digest('hex')]);
  assert.equal(countPrivatePhrases('<p>Zero, one two <b>three</b> four five. Six, seven eight nine ten: Eleven twelve!</p>', known), 1);
  assert.equal(countPrivatePhrases('one two three four five six seven eight nine ten eleven', known), 0);
  assert.deepEqual(plainWords('Diseñé el **10,1%**'), ['disene', 'el', '10', '1']);
});

// Scenario: ningún archivo seguido por git ni del sitio tiene frases del caso completo.
test('no file git follows, or would add, and no file of the site has a passage of the full case', () => {
  const followed = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').map((file) => join(root, file));
  const files = [...new Set([...followed, ...walk(dist)])].filter((path) => TEXT.test(path) && existsSync(path));
  assert.ok(files.length > 100);
  assert.deepEqual(files.filter((path) => countPrivatePhrases(readFileSync(path, 'utf8')) > 0).map((path) => relative(root, path)), []);
});

// Scenario: cada caso con contraseña tiene su archivo cifrado en los tres idiomas.
test('every locked case has its full text sealed in the three languages, and no sealed file is left over', () => {
  const locked = readdirSync(casesDir).filter((name) => name.endsWith('.mdx') && /^locked:\s*true\s*$/m.test(readFileSync(join(casesDir, name), 'utf8')));
  assert.deepEqual(locked, [`${SLUG}.mdx`]);
  const expected = locked.flatMap((name) => LANGS.map((lang) => `${name.replace(/\.mdx$/, '')}.${lang}.json`));
  assert.deepEqual(readdirSync(encrypted).filter((name) => name.endsWith('.json')).sort(), expected.sort());
});

const sealedFiles = existsSync(encrypted) ? readdirSync(encrypted).filter((name) => name.endsWith('.json')) : [];
test('the sealed files carry only what it takes to open them: the same salt, an IV of their own and a slow key', { skip: !sealedFiles.length }, () => {
  const files = sealedFiles.map((name) => JSON.parse(readFileSync(join(encrypted, name), 'utf8')));
  for (const file of files) {
    assert.deepEqual(Object.keys(file), ['kdf', 'iterations', 'salt', 'cipher', 'iv', 'minutes', 'data']);
    assert.ok(file.iterations >= ITERATIONS && ITERATIONS >= 600_000);
    assert.equal(fromBase64(file.salt).length, 16);
    assert.equal(fromBase64(file.iv).length, 12);
    assert.ok(fromBase64(file.data).length > 10_000, 'Too short to be a full case');
  }
  assert.equal(new Set(files.map((file) => file.salt)).size, 1, 'One password opens every language only with one salt');
  assert.equal(new Set(files.map((file) => file.iv)).size, files.length, 'Two files share an IV');
});

// The public page.

test('the site is built', () => {
  assertBuilt(dist);
});

test('the case is listed', () => {
  assert.ok(!unlistedCaseStudies(casesDir).includes(SLUG), `${SLUG}.mdx has "unlisted: true"`);
});

for (const lang of LANGS) {
  const path = localizePath(CASE_PATH, lang);
  const html = read(path);
  const skip = !html;
  const copy = ui[lang].caseLock;
  const article = html.slice(html.search(/<article\b/), html.indexOf('</article>')).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
  const body = article.slice(article.indexOf('class="prose"'), article.indexOf('data-case-lock'));
  const lock = article.slice(article.indexOf('data-case-lock'));
  const dialog = lock.match(/<dialog\b[\s\S]*?<\/dialog>/)?.[0] ?? '';

  // Scenario: el link del CV y de la tarjeta de la home abre el caso.
  test(`${path} is built, with itself as canonical`, () => {
    assert.ok(html, 'Not built');
    assert.deepEqual(checkCanonical(html, `${SITE}${path}`), []);
  });

  // Scenario: la parte pública muestra un resumen, resultados en grande, la portada y el botón.
  test(`${path}: the public part has a summary, results, the cover and the button`, { skip }, () => {
    for (const part of ['case-summary-section', 'big-number-value', '/cover.', 'data-case-lock-open']) assert.ok(article.includes(part), `No ${part}`);
  });

  test(`${path}: nothing else of the case is on the page`, { skip }, () => {
    assert.ok(stripTags(body), 'No body');
    assert.doesNotMatch(body, /class="(?:wa-chat|map|dash|unit-chart|meter-list)\b/);
    assert.equal(countClientNames(stripTags(article)), 0, 'Names a client');
  });

  // The full case keeps the first picture of the public part as its cover (CaseLock.astro).
  test(`${path}: the cover is the first picture in the body and the share image`, { skip }, () => {
    assert.match(body.match(/<img\b[^>]*>/)?.[0] ?? '', /\/cover\.[^>]*loading="eager"|loading="eager"[^>]*\/cover\./);
    assert.match(html.match(/<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/)?.[1] ?? '', /\/cover\.[^/]*\.jpe?g$/);
  });

  test(`${path}: the reading time is the full case's, and says so`, { skip: skip || !sealedFiles.length }, () => {
    const { minutes } = JSON.parse(readFileSync(join(encrypted, `${SLUG}.${lang}.json`), 'utf8'));
    assert.ok(stripTags(article).includes(`${ui[lang].meta.readingTime}${minutes} min (${copy.fullCase})`));
  });

  // Scenario: el botón con candado abre un modal que pide la contraseña.
  test(`${path}: the button has the padlock and says what it opens, and that it opens a dialog`, { skip }, () => {
    const [, attributes, inner] = lock.match(/<button\b([^>]*data-case-lock-open[^>]*)>([\s\S]*?)<\/button>/) ?? [];
    assert.equal(stripTags(inner ?? ''), copy.open);
    assert.match(attributes, /aria-haspopup="dialog"/);
    const icon = readFileSync(join(root, 'src/assets/icons/lock.svg'), 'utf8').match(/\sd="([^"]+)"/)[1];
    assert.ok(inner.includes(icon), 'No padlock');
  });

  test(`${path}: the dialog has a name, a labelled field, a button to show the password, one to send it, one to close and an error that is read aloud`, { skip }, () => {
    const idOf = (name) => dialog.slice(0, dialog.indexOf('>')).match(new RegExp(`${name}="([^"]+)"`))?.[1];
    const textOf = (id) => stripTags(dialog.match(new RegExp(`<(\\w+)\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)<\\/\\1>`))?.[2] ?? '');
    assert.equal(textOf(idOf('aria-labelledby')), copy.title);
    assert.equal(textOf(idOf('aria-describedby')), `${copy.askBefore}${copy.askLink}${copy.askAfter}`);
    const field = dialog.match(/<input\b[^>]*>/)?.[0] ?? '';
    assert.match(field, /type="password"/);
    assert.match(field, /\srequired\b/);
    const id = field.match(/\sid="([^"]+)"/)?.[1];
    assert.equal(stripTags(dialog.match(new RegExp(`<label\\b[^>]*for="${id}"[^>]*>[\\s\\S]*?<\\/label>`))?.[0] ?? ''), copy.password);
    const error = dialog.match(new RegExp(`<p\\b[^>]*\\sid="${field.match(/aria-describedby="([^"]+)"/)?.[1]}"[^>]*>`))?.[0] ?? '';
    assert.match(error, /role="alert"/);
    const buttons = [...dialog.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(([, attributes, inner]) => [attributes.match(/type="(\w+)"/)?.[1], stripTags(inner)]);
    assert.deepEqual(buttons, [['button', ui[lang].closeImage], ['button', `${copy.show} ${copy.password.toLowerCase()}`], ['submit', copy.submit]]);
    assert.ok(decode(dialog).includes(copy.wrong) && decode(dialog).includes(copy.failed), 'An error has no text');
  });

  test(`${path}: the dialog, and the note without JavaScript, have a link to ask Juanma for the password by email`, { skip }, () => {
    const note = lock.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
    assert.ok(stripTags(note).startsWith(copy.noScriptBefore));
    for (const part of [dialog, note]) {
      const mail = new URL(decode(part.match(/href="(mailto:[^"]+)"/)?.[1] ?? 'about:blank'));
      assert.equal(mail.pathname, site.email);
      assert.ok(mail.searchParams.get('subject')?.startsWith(`${copy.mailSubject}: `));
    }
  });

  test(`${path}: the button opens the sealed file of this language`, { skip: skip || !sealedFiles.length }, () => {
    const src = lock.match(/data-src="([^"]+)"/)?.[1] ?? '';
    assert.equal(readFileSync(join(dist, src), 'utf8'), readFileSync(join(encrypted, `${SLUG}.${lang}.json`), 'utf8'));
  });

  // Scenario: el caso está en la lista de casos.
  test(`${localizePath('/case-studies/', lang)} leads to it`, () => {
    assert.ok(read(localizePath('/case-studies/', lang)).includes(`href="${path}"`), 'The list does not link to it');
  });

  test(`${localizePath('/', lang)}: the collections proof card links to the case`, () => {
    assert.ok(home[lang].proof.some((item) => item.href === CASE_PATH), 'No proof card links to the case');
  });
}
