// The design system on the site: fonts, palette, contrast, tokens and visual rules. Issue #6.
// The checks on dist/ need npm run build first. Content stays covered by article.test.mjs and dist.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../astro.config.mjs';
import { assertBuilt, isRedirect } from './site-checks.mjs';
import {
  parseTokens,
  contrast,
  astroStyles,
  findColorLiterals,
  findUndefinedVariables,
  findShadowsAndGradients,
  findOutlineRemovals,
  findFontFaces,
  findFontVariables,
  buttonMinHeight,
  controlHeight,
  classDeclarations,
} from './design-checks.mjs';

// The controls that are a <button>, by the class that gives each its look and its touch target.
// Issue #24 added the tab bar's Menu (.tab-item) and the menu sheet's Close (.menu-sheet-close); Auronix Portal, the
// result cards (.result-card, ResultCards.astro); the collections case, the unit chart's tabs (.unit-chart-tab, UnitChart.astro)
// and every control of the conversation to try (.wa-chat-button, WhatsAppChat.astro), each box of its conversation map,
// which opens its tooltip (.map-step, ConversationMapStep.astro), and the tabs of its dashboard (.dash-tab,
// PortalDashboard.astro); a locked case, its dialog's Close (.case-lock-close, CaseLock.astro).
const BUTTON_CONTROLS = ['button', 'tab-item', 'menu-sheet-close', 'result-card', 'unit-chart-tab', 'wa-chat-button', 'map-step', 'dash-tab', 'case-lock-close'];

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const tokensPath = join(root, 'src/styles/tokens.css');
const tokens = parseTokens(readFileSync(tokensPath, 'utf8'));

function files(dir, extensions) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, extensions);
    return extensions.some((extension) => entry.name.endsWith(extension)) ? [path] : [];
  });
}

// Each rule must fail on an example that breaks it.

test('tokens resolve per theme, following var() to the dark primitives', () => {
  const { light, dark } = parseTokens(`
    :root { --a: #111111; --a-on-dark: #EEEEEE; }
    @media (prefers-color-scheme: dark) { :root { --a: var(--a-on-dark); } }
    :root { --ring: 2px solid var(--a); }
  `);
  assert.equal(light['--a'], '#111111');
  assert.equal(dark['--a'], '#EEEEEE');
  assert.equal(dark['--ring'], '2px solid #EEEEEE');
});

test('contrast follows WCAG 2', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21);
  assert.ok(contrast('#777777', '#FFFFFF') < 4.5);
});

test('color literals are reported, tokens and white-space are not', () => {
  assert.equal(findColorLiterals('a { color: #2a44d4; }').length, 1);
  assert.equal(findColorLiterals('a { background: rgb(0 0 0 / 0.4); }').length, 1);
  assert.equal(findColorLiterals('a { color: white; }').length, 1);
  assert.deepEqual(findColorLiterals('a { color: var(--color-ink); white-space: nowrap; background: transparent; }'), []);
});

test('a variable nobody defines is reported', () => {
  assert.deepEqual(findUndefinedVariables(['a { color: var(--color-ink-muted); }'], []), ['Undefined variable: --color-ink-muted']);
  assert.deepEqual(findUndefinedVariables([':root { --x: 1px; }', 'a { margin: var(--x); }']), []);
});

test('shadows and gradients are reported, box-shadow: none is not', () => {
  assert.equal(findShadowsAndGradients('a { box-shadow: 0 12px 24px -12px rgb(0 0 0 / 0.45); }').length, 1);
  assert.equal(findShadowsAndGradients('a { background: linear-gradient(red, blue); }').length, 1);
  assert.deepEqual(findShadowsAndGradients('a { box-shadow: none; }'), []);
});

test('a rule that hides the focus outline is reported', () => {
  assert.equal(findOutlineRemovals('a:focus-visible{outline:none}').length, 1);
  assert.deepEqual(findOutlineRemovals(':focus-visible{outline:var(--focus-ring);outline-offset:0}'), []);
});

test('font faces and font variables are read with their family', () => {
  const css = '@font-face{font-family:"Inter-1a2b";src:url("/_astro/fonts/x.woff2") format("woff2")}:root{--font-text:"Inter-1a2b",sans-serif}';
  assert.deepEqual(findFontFaces(css), [{ family: 'Inter-1a2b', urls: ['/_astro/fonts/x.woff2'] }]);
  assert.deepEqual(findFontVariables(css), { '--font-text': 'Inter-1a2b' });
});

test('the button height is read from the .button rule only', () => {
  assert.equal(buttonMinHeight('.button[data-x]{min-height:2.75rem}.button-quiet{min-height:1rem}'), 2.75);
  assert.equal(buttonMinHeight('.card{min-height:2rem}'), undefined);
});

test("a control's height comes from its own rules, with tokens resolved and states left out", () => {
  const css = '.tab[data-x]{height:var(--row);line-height:1.25}.tab:hover{height:1rem}.close{width:2.75rem;height:2.75rem}.low{min-height:2rem}';
  assert.equal(controlHeight(css, 'tab', { '--row': '3.0625rem' }), 3.0625);
  assert.equal(controlHeight(css, 'close'), 2.75);
  assert.equal(controlHeight(css, 'low'), 2);
  assert.equal(controlHeight(css, 'tab'), undefined, 'An unknown token gives no height');
  assert.equal(controlHeight('.card{max-height:9rem}', 'card'), undefined);
});

test('class rules are read outside media queries or inside the one asked for', () => {
  const css = '.a{top:0}@media (width<40rem){.b .a[data-x]{width:1rem}}@media (width >= 56rem){.a{width:2rem}}.ab{left:0}.a:hover{right:0}';
  assert.equal(classDeclarations(css, 'a'), 'top:0');
  assert.equal(classDeclarations(css, 'a', 'width<40rem'), 'width:1rem');
  assert.equal(classDeclarations(css, 'a', 'width>=56rem'), 'width:2rem');
  assert.equal(classDeclarations(css, 'c'), '');
});

// Scenario: los colores de marca coinciden con el design system en los dos temas.
const PALETTE = {
  light: { ink: '#14161B', 'text-secondary': '#565C68', accent: '#2A44D4', border: '#D5D8DE', paper: '#FFFFFF' },
  dark: { ink: '#FFFFFF', 'text-secondary': '#B6BBC6', accent: '#7D8FFF', border: '#2E323C', paper: '#14161B' },
};

for (const [theme, colors] of Object.entries(PALETTE)) {
  for (const [token, value] of Object.entries(colors)) {
    test(`${theme} theme: --color-${token} is ${value}`, () => {
      assert.equal(tokens[theme][`--color-${token}`]?.toUpperCase(), value);
    });
  }
}

// Issue #19: every color of the site is a primitive of the design system, in light and in dark. No game palettes.
const PRIMITIVES = ['#14161B', '#565C68', '#2A44D4', '#D5D8DE', '#FFFFFF', '#B6BBC6', '#8A90A0', '#7D8FFF', '#2E323C'];

// The one exception, his call of 2026-12-15: the conversation to try at the end of the collections case wears
// WhatsApp's own colors, so it reads as WhatsApp. They live only in tokens named --color-wa-*, and only
// WhatsAppChat.astro uses them.
const WHATSAPP_TOKEN = /--color-wa-[\w-]+:\s*#[0-9a-f]{3,8}\b/gi;
const WHATSAPP_CHAT = join(root, 'src/components/WhatsAppChat.astro');

test('tokens.css only holds the primitives of the design system, and WhatsApp\'s colors in their own tokens', () => {
  const css = readFileSync(tokensPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(WHATSAPP_TOKEN, '');
  const others = [...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(([hex]) => hex.toUpperCase()).filter((hex) => !PRIMITIVES.includes(hex));
  assert.deepEqual(others, []);
});

test('the exception for WhatsApp\'s colors fails on a color outside its tokens', () => {
  const css = ':root { --color-wa-in: #202C33; --color-game: #202C33; }'.replace(WHATSAPP_TOKEN, '');
  assert.deepEqual(css.match(/#[0-9a-f]{3,8}\b/gi), ['#202C33']);
});


// Scenario: los colores de WhatsApp no se usan fuera de su conversación.
test('only the WhatsApp conversation uses WhatsApp\'s colors', () => {
  const users = files(join(root, 'src'), ['.astro', '.css', '.mdx'])
    .filter((path) => path !== tokensPath && path !== WHATSAPP_CHAT)
    .filter((path) => readFileSync(path, 'utf8').includes('--color-wa-'))
    .map((path) => relative(root, path));
  assert.deepEqual(users, []);
});

// Scenario: el texto cumple contraste AA en los dos temas.
const PAIRS = [
  ['ink', 'paper', 'body text'],
  ['text-secondary', 'paper', 'metadata and captions'],
  ['accent', 'paper', 'dek, section titles and hover'],
  ['paper', 'ink', 'primary button'],
  ['paper', 'accent', 'button on hover'],
];

// The conversation to try, in WhatsApp's colors: its text reaches AA in both themes too, and the suggestions'
// outline 3:1 on the wallpaper.
const WHATSAPP_PAIRS = [
  ['wa-ink', 'wa-in', 'a message from the bank'],
  ['wa-ink', 'wa-out', 'a message from the customer, a suggestion'],
  ['wa-ink', 'wa-bar', 'the status bar, the header, a Flow\'s bar'],
  ['wa-ink', 'wa-sheet', 'a Flow'],
  ['wa-meta', 'wa-in', 'a time, a notice'],
  ['wa-meta', 'wa-bar', 'the header\'s subtitle'],
  ['wa-meta', 'wa-sheet', 'a Flow\'s question and footer'],
  ['wa-meta', 'wa-field', 'the composer'],
  ['wa-meta', 'wa-wallpaper', 'the suggestions\' label'],
  ['wa-meta-out', 'wa-out', 'the time of a customer\'s message'],
  ['wa-green', 'wa-in', 'a reply or Flow button'],
  ['wa-green', 'wa-bar', 'typing…'],
  ['wa-on-green', 'wa-green', 'a Flow\'s submit button'],
];

for (const theme of ['light', 'dark']) {
  for (const [text, background, use] of [...PAIRS, ...WHATSAPP_PAIRS]) {
    test(`${theme} theme: ${text} on ${background} (${use}) reaches 4.5:1`, () => {
      const ratio = contrast(tokens[theme][`--color-${text}`], tokens[theme][`--color-${background}`]);
      assert.ok(ratio >= 4.5, `Contrast is ${ratio.toFixed(2)}:1`);
    });
  }

  test(`${theme} theme: a suggestion's outline (wa-green) on wa-wallpaper reaches 3:1`, () => {
    const ratio = contrast(tokens[theme]['--color-wa-green'], tokens[theme]['--color-wa-wallpaper']);
    assert.ok(ratio >= 3, `Contrast is ${ratio.toFixed(2)}:1`);
  });
}

// Scenario: un color de marca se cambia en un solo lugar.
const sources = files(join(root, 'src'), ['.astro', '.css']);

test('colors are only written in tokens.css', () => {
  const problems = sources
    .filter((path) => path !== tokensPath)
    .flatMap((path) => {
      const source = readFileSync(path, 'utf8');
      const css = path.endsWith('.astro') ? astroStyles(source) : source;
      return findColorLiterals(css).map((problem) => `${relative(root, path)}: ${problem}`);
    });
  assert.deepEqual(problems, []);
});

test('every variable used in the styles is defined', () => {
  const fontVariables = (config.fonts ?? []).map((font) => font.cssVariable);
  assert.deepEqual(findUndefinedVariables(sources.map((path) => readFileSync(path, 'utf8')), fontVariables), []);
});

test('the focus ring is 2px in the accent color', () => {
  assert.equal(tokens.light['--focus-ring'], `2px solid ${PALETTE.light.accent}`);
});

// Checks on the built site.
test('the site is built', () => {
  assertBuilt(dist);
});

const pages = existsSync(dist) ? files(dist, ['.html']) : [];
const FAMILIES = { '--font-voice': 'Bricolage Grotesque', '--font-text': 'Schibsted Grotesk', '--font-data': 'JetBrains Mono' };

for (const file of pages) {
  const name = relative(dist, file);
  const html = readFileSync(file, 'utf8');
  if (isRedirect(html)) continue;

  // Stylesheets from other origins aren't read here: the Google Fonts check reports them.
  const linked = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)]
    .map(([, href]) => href)
    .filter((href) => href.startsWith('/') && !href.startsWith('//'))
    .map((href) => readFileSync(join(dist, href), 'utf8'));
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css);
  const css = [...linked, ...inline].join('\n');

  // Scenario: en un texto largo, los captions y lo que se lee como texto dentro de una figura (la leyenda de una
  // captura anotada, lo que abre cada resultado) se alinean con la columna de texto, y los títulos la llenan como los
  // párrafos. The alignment itself was checked in Chrome at 360 to 1440px; this keeps the rules that make it.
  if (html.includes('class="prose')) {
    test(`${name}: captions and text in figures line up with the text column, and headings fill it`, () => {
      const rule = (selector) => css.match(new RegExp(`(?:^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`))?.[1] ?? '';
      assert.match(rule('.prose'), /container-type:inline-size/, 'The prose is not a container');
      assert.match(rule('.prose'), /--reading-width:min\(var\(--layout-prose\), ?100cqi\)/);
      assert.match(rule('.prose figure>figcaption'), /margin-inline:calc\(\(100% - var\(--reading-width\)\) \/ 2\)/);
      assert.match(rule('.prose h2,.prose h3'), /text-wrap:pretty/, 'Headings are balanced, narrower than the text');
      for (const name of ['annotated-figure-legend', 'result-cards-panels'].filter((name) => html.includes(`class="${name}`))) {
        assert.match(css, new RegExp(`\\.${name}\\[data-astro-cid-[\\w-]+\\]\\{[^}]*width:var\\(--reading-width, ?100%\\)`), `${name} is wider than the text`);
      }
    });
  }

  // Scenario: las tres familias se sirven desde el propio sitio.
  test(`${name}: each font variable uses its family from the design system`, () => {
    const variables = findFontVariables(css);
    for (const [variable, family] of Object.entries(FAMILIES)) {
      assert.ok(variables[variable]?.startsWith(family), `${variable} is ${variables[variable]}, expected ${family}`);
    }
  });

  test(`${name}: every font file is served from the site`, () => {
    const faces = findFontFaces(css).filter((face) => face.urls.length > 0);
    for (const family of Object.values(FAMILIES)) {
      assert.ok(faces.some((face) => face.family.startsWith(family)), `No @font-face for ${family}`);
    }
    for (const url of faces.flatMap((face) => face.urls)) {
      assert.ok(url.startsWith('/') && !url.startsWith('//'), `Font from another origin: ${url}`);
      assert.ok(existsSync(join(dist, url)), `Font file missing from the build: ${url}`);
    }
  });

  test(`${name}: no request to Google Fonts`, () => {
    assert.doesNotMatch(html + css, /fonts\.(?:googleapis|gstatic)\.com/);
  });

  // Scenario: el diseño respeta las reglas visuales del sistema.
  test(`${name}: the published CSS follows the theme of the operating system`, () => {
    assert.match(css, /prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{[^}]*--color-accent:\s*var\(--color-accent-on-dark\)/);
  });

  test(`${name}: focus is visible with the focus ring`, () => {
    assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*var\(--focus-ring\)/);
    assert.deepEqual(findOutlineRemovals(css), []);
  });

  test(`${name}: no shadows and no gradients`, () => {
    assert.deepEqual(findShadowsAndGradients(css), []);
  });

  test(`${name}: every button is a control of the design system, at least 44px high`, () => {
    for (const [tag] of html.matchAll(/<button\b[^>]*>/g)) {
      const classes = tag.match(/\sclass="([^"]*)"/)?.[1].split(/\s+/) ?? [];
      assert.ok(BUTTON_CONTROLS.some((control) => classes.includes(control)), `Button without a control's style (${BUTTON_CONTROLS.join(', ')}): ${tag}`);
    }
    assert.ok(buttonMinHeight(css) >= 2.75, `.button min-height is ${buttonMinHeight(css)}rem, expected 2.75rem (44px)`);
    for (const control of BUTTON_CONTROLS.filter((name) => name !== 'button' && html.includes(`class="${name}`))) {
      const height = controlHeight(css, control, tokens.light);
      assert.ok(height >= 2.75, `.${control} is ${height}rem high, expected at least 2.75rem (44px)`);
    }
  });

  // Scenario: el artículo se lee en una columna central.
  if (html.includes('article-body')) {
    test(`${name}: every block of the body is centered in the reading column`, () => {
      assert.match(html, /class="[^"]*\bcontainer-reading\b[^"]*\barticle-body\b/, 'The article body is not in the reading column');
      assert.match(css, /\.container-reading\s*\{[^}]*max-width:\s*calc\(\s*var\(--layout-figure\)/);
      assert.match(css, /\.container-reading\s+\.prose\s*>\s*\*\s*\{[^}]*margin-inline:\s*auto/);
    });
  }

  // The game's fact sheet stays in the right column of the head, at the container's edge.
  if (html.includes('class="fact-sheet')) {
    test(`${name}: the fact sheet sits in the head's right column`, () => {
      assert.match(html, /class="[^"]*\bpage-head-with-aside\b/);
      assert.match(css, /\.page-head-with-aside(?:\[[^\]]*\])?\s*\{[^}]*grid-template-columns:\s*minmax\(0(?:px)?,\s*1fr\)\s*14rem/);
    });
  }

  // The fact sheet cover: the template's 2:3 frame, 7rem wide on small screens and 14rem from 56rem.
  const cover = html.match(/<img\b[^>]*\bclass="[^"]*\bfact-sheet-image\b[^"]*"[^>]*>/)?.[0];
  if (cover) {
    test(`${name}: the cover fills the 2:3 frame without stretching, at 1x to 3x`, () => {
      const widths = [...(cover.match(/srcset="([^"]*)"/)?.[1] ?? '').matchAll(/\s(\d+)w\b/g)].map(([, width]) => Number(width));
      assert.deepEqual(widths.sort((a, b) => a - b), [112, 224, 336, 448]);
      assert.match(cover, /\bsizes="\(min-width: 56rem\) 14rem, 7rem"/);
      const rule = css.match(/\.fact-sheet-image\s*\{([^}]*)\}/)?.[1] ?? '';
      assert.match(rule, /aspect-ratio:\s*2\s*\/\s*3/);
      assert.match(rule, /object-fit:\s*cover/);
    });
  }

  // Issue #12. Scenario: el footer se acomoda al ancho de la pantalla.
  if (html.includes('id="contact"')) {
    // From 64rem: below it, the left column can't hold the email and the copy button on one line.
    test(`${name}: the footer has one column, and two from 64rem`, () => {
      const base = classDeclarations(css, 'contact');
      assert.match(base, /display:\s*grid/);
      assert.doesNotMatch(base, /grid-template-columns/);
      assert.equal(classDeclarations(css, 'contact', 'width>=56rem'), '', 'The footer has two columns from 56rem');
      assert.match(classDeclarations(css, 'contact', 'width>=64rem'), /grid-template-columns:\s*minmax\(0(?:px)?,\s*1fr\)\s*minmax\(0(?:px)?,\s*1fr\)/);
    });

    test(`${name}: the footer lead is in the Lead style and the name in the accent`, () => {
      const lead = classDeclarations(css, 'contact-lead');
      assert.match(lead, /font-family:\s*var\(--font-text\)/);
      assert.match(lead, /font-size:\s*var\(--type-size-lead\)/);
      assert.doesNotMatch(lead, /font-weight/);
      assert.match(classDeclarations(css, 'contact-name'), /color:\s*var\(--color-accent\)/);
    });

    // Issue #15. Scenario: mi foto se ve como un círculo al lado del nombre.
    test(`${name}: my photo is a 64px circle beside the bio`, () => {
      assert.match(classDeclarations(css, 'contact-person'), /display:\s*flex/);
      const photo = classDeclarations(css, 'contact-photo');
      assert.match(photo, /(?:^|;)\s*width:\s*4rem/);
      assert.match(photo, /(?:^|;)\s*height:\s*4rem/);
      assert.match(photo, /border-radius:\s*50%/);
    });

    // Scenario: el botón solo ícono sigue siendo usable.
    test(`${name}: the copy button shows icon and text, and only the 44px icon under 40rem`, () => {
      assert.match(classDeclarations(css, 'copy-email-button'), /gap:\s*var\(--space-1\)/);
      assert.equal(classDeclarations(css, 'copy-email-label'), '', 'The label has styles outside the under-40rem rule');
      assert.match(classDeclarations(css, 'copy-email-button', 'width<40rem'), /width:\s*2\.75rem/);
      const label = classDeclarations(css, 'copy-email-label', 'width<40rem');
      assert.match(label, /position:\s*absolute/);
      assert.match(label, /clip:\s*rect\(0 0 0 0\)/);
    });
  }
}
