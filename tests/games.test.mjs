// Games: the /games/ list and each game's page in three languages, with Play as a link to the game. Issues #17 and #23.
// The checks on dist/ need npm run build first. The texts of each page are approved by the PO.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { assertBuilt, checkAnalytics, isRedirect, pathForFile } from './site-checks.mjs';
import { LANGS, langFromPath, localizePath, ui } from '../src/i18n.mjs';
import { site } from '../src/site.config.mjs';
import config from '../astro.config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const gamesDir = join(root, 'src/content/games');
const originals = readdirSync(gamesDir).filter((name) => /\.mdx?$/.test(name));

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
// /_astro/screenshot.BFPWiNA9_1O08HH.webp -> screenshot: the source file, whatever the size or format.
const stem = (src) => (src ?? '').split('/').pop().split('.')[0];

// Every file under a folder, as paths relative to it.
function files(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? files(join(dir, entry.name)).map((path) => join(entry.name, path)) : [entry.name]))
    .sort();
}

// The frontmatter values of a game file: one "key: value" per line, quotes removed.
function frontmatter(file) {
  const block = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  return Object.fromEntries(
    [...block.matchAll(/^(\w+):\s*(.*)$/gm)].map(([, key, value]) => [key, value.trim().replace(/^'(.*)'$/, '$1').replace(/''/g, "'")])
  );
}

const readBuilt = (sitePath) => {
  const file = join(dist, decodeURI(sitePath), 'index.html');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};

// The CSS a built page uses: its linked stylesheets from the site and its <style> blocks.
function pageCss(html) {
  const linked = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)]
    .map(([, href]) => href)
    .filter((href) => href.startsWith('/') && !href.startsWith('//'))
    .map((href) => readFileSync(join(dist, href), 'utf8'));
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css);
  return [...linked, ...inline].join('\n');
}

// The JavaScript a built page runs: its module scripts from the site, linked or inline.
function pageScripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .map(([, attributes, code]) => {
      const src = attribute(` ${attributes}`, 'src');
      if (src?.startsWith('/') && !src.startsWith('//')) return readFileSync(join(dist, src), 'utf8');
      return src ? '' : code;
    })
    .join('\n');
}

// Scenario: cada juego está en los tres idiomas.
test('every game has a Spanish and a Portuguese version', () => {
  assert.ok(originals.length > 0, 'No games in src/content/games/');
  const missing = originals.flatMap((name) =>
    ['es', 'pt'].filter((lang) => !existsSync(join(gamesDir, lang, name))).map((lang) => `src/content/games/${lang}/${name}`)
  );
  assert.deepEqual(missing, []);
});

// The game keeps its admin settings under this key. It runs on this same domain, so it shares localStorage with the
// site, and the site never touches it.
test('the site never uses the localStorage key of Hurlinstein3D', () => {
  const sources = files(join(root, 'src')).filter((path) => /\.(astro|ts|mjs|js|mdx)$/.test(path));
  const users = sources.filter((path) => readFileSync(join(root, 'src', path), 'utf8').includes('hurlinstein3d.settings'));
  assert.deepEqual(users, []);
});

test('the site is built', () => {
  assertBuilt(dist);
});

const built = existsSync(dist);

// The rel of Play: a game on this same domain keeps the referrer, one on another site does not. Issue #23.
const playRel = (url) => (new URL(url).origin === new URL(config.site).origin ? 'noopener' : 'noopener noreferrer');

for (const name of originals) {
  const slug = name.replace(/\.mdx?$/, '');
  const data = frontmatter(join(gamesDir, name));

  // Issue #23. Scenario: el portfolio ya no aloja una copia del juego.
  test(`${slug}: the site hosts no copy of the game`, () => {
    assert.ok(!existsSync(join(root, 'public/games', slug, 'game')), `public/games/${slug}/game/ still exists`);
  });

  test(`${slug}: the build publishes no copy of the game`, { skip: !built }, () => {
    assert.ok(!existsSync(join(dist, 'games', slug, 'game')), `dist/games/${slug}/game/ still exists`);
  });

  for (const field of ['logo', 'favicon']) {
    if (!data[field]) continue;
    test(`${slug}: the ${field} is a file of this site, in public/games/${slug}/`, () => {
      assert.ok(data[field].startsWith(`/games/${slug}/`), `${field} is outside public/games/${slug}/: ${data[field]}`);
      assert.ok(existsSync(join(root, 'public', data[field])), `${field} not found: public${data[field]}`);
    });
  }
}

// What a game page shows, to check it and to compare a translation with its original.
function gameParts(html) {
  const headStart = html.search(/<header\b[^>]*class="[^"]*\bpage-head\b/);
  const head = headStart < 0 ? '' : html.slice(headStart, html.indexOf('</header>', headStart));
  const body = html.slice(html.indexOf('class="prose"'), html.indexOf('</article>'));
  const figure = body.match(/<figure\b[\s\S]*?<\/figure>/)?.[0] ?? '';
  return {
    head,
    title: stripTags(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''),
    description: decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ''),
    screenshot: figure.match(/<img\b[^>]*>/)?.[0],
    logo: html.match(/<img\b[^>]*class="[^"]*\bgame-logo\b[^"]*"[^>]*>/)?.[0],
    headings: [...body.matchAll(/<(h[23])\b/g)].map(([, tag]) => tag),
    keys: [...body.matchAll(/<kbd>([\s\S]*?)<\/kbd>/g)].map(([, key]) => key),
    links: [...body.matchAll(/<a\b[^>]*href="(https?:[^"]*)"/g)].map(([, href]) => decode(href)).sort(),
  };
}

// Keys with a name, such as Space, are named in each language. The rest are the same keys. Issue #19 adds the mouse.
const KEY_NAMES = {
  en: {},
  es: {
    Espacio: 'Space',
    'Clic derecho': 'Right click',
    'Rueda del mouse': 'Mouse wheel',
    Clic: 'Click',
    // Issue #20: the keys of Hurlinstein3D.
    'W / Flecha arriba': 'W / Up',
    'S / Flecha abajo': 'S / Down',
    'Flechas izquierda / derecha': 'Left / Right',
    'Espacio / Clic': 'Space / Click',
    'R / Clic derecho': 'R / Right click',
    // Issue #23: the touch controls of Hurlinstein3D. FIRE and RELOAD are the labels on the game's buttons.
    'Stick arriba / abajo': 'Stick up / down',
    'Stick izquierda / derecha': 'Stick left / right',
    'Deslizar sobre la vista': 'Swipe the view',
    'Botón FIRE': 'Fire button',
    'Botón RELOAD': 'Reload button',
  },
  pt: {
    Espaço: 'Space',
    'Clique direito': 'Right click',
    'Roda do mouse': 'Mouse wheel',
    Clique: 'Click',
    'W / Seta para cima': 'W / Up',
    'S / Seta para baixo': 'S / Down',
    'Setas esquerda / direita': 'Left / Right',
    'Espaço / Clique': 'Space / Click',
    'R / Clique direito': 'R / Right click',
    'Stick para cima / para baixo': 'Stick up / down',
    'Stick para a esquerda / direita': 'Stick left / right',
    'Deslizar na tela': 'Swipe the view',
    'Botão FIRE': 'Fire button',
    'Botão RELOAD': 'Reload button',
  },
};
const sameKeys = (keys, lang) => keys.map((key) => KEY_NAMES[lang][key] ?? key);

for (const lang of LANGS) {
  const t = ui[lang];
  const listPath = localizePath('/games/', lang);
  const listHtml = readBuilt(listPath);

  // Scenario: /games/ lista los juegos como /writing/ lista los posts.
  test(`${listPath} shows its title and the intro`, { skip: !built }, () => {
    assert.ok(listHtml && !isRedirect(listHtml), `${listPath} is not a page`);
    assert.equal(stripTags(listHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''), t.gamesTitle);
    assert.equal(stripTags(listHtml.match(/<p\b[^>]*class="dek"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''), t.gamesIntro);
  });

  const rows = [...listHtml.matchAll(/<li\b[^>]*class="row[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => ({
    href: row.match(/<a\b[^>]*href="([^"]*)"/)?.[1],
    title: stripTags(row.match(/<h2\b[^>]*class="row-title"[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? ''),
    text: stripTags(row.match(/<p\b[^>]*class="row-text"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''),
    meta: stripTags(row.match(/<p\b[^>]*class="row-meta"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''),
    image: row.match(/<img\b[^>]*>/)?.[0],
  }));

  test(`${listPath}: every game appears once`, { skip: !built }, () => {
    const expected = originals.map((name) => localizePath(`/games/${name.replace(/\.mdx?$/, '')}/`, lang)).sort();
    assert.deepEqual(rows.map((row) => row.href).sort(), expected);
  });

  for (const name of originals) {
    const slug = name.replace(/\.mdx?$/, '');
    const data = frontmatter(join(gamesDir, name));
    const path = localizePath(`/games/${slug}/`, lang);
    const html = readBuilt(path);
    const skip = !html;
    const page = gameParts(html);
    const original = lang === 'en' ? page : gameParts(readBuilt(`/games/${slug}/`));

    test(`${path} is built`, () => {
      assert.ok(html, `No page at ${path}`);
    });

    test(`the row for ${path} shows its title, description, type and screenshot`, { skip }, () => {
      const row = rows.find((item) => item.href === path);
      assert.ok(row, `No row links to ${path}`);
      assert.deepEqual([row.title, row.text, row.meta], [page.title, page.description, t.types[data.type]]);
      assert.equal(stem(attribute(row.image, 'src')), stem(attribute(page.screenshot, 'src')));
      assert.equal(attribute(row.image, 'alt'), attribute(page.screenshot, 'alt'));
    });

    test(`${path}: the screenshot has alt text in the page's language and is the og:image`, { skip }, () => {
      assert.ok(page.screenshot, 'No screenshot');
      assert.ok(attribute(page.screenshot, 'alt')?.trim(), 'The screenshot has no alt text');
      if (lang !== 'en') assert.notEqual(attribute(page.screenshot, 'alt'), attribute(original.screenshot, 'alt'), 'Alt text not translated');
      const og = attribute(html.match(/<meta property="og:image"[^>]*>/)?.[0], 'content');
      assert.ok(og, 'No og:image');
      assert.equal(stem(new URL(og).pathname), stem(attribute(page.screenshot, 'src')));
      assert.ok(existsSync(join(dist, new URL(og).pathname)), `og:image not in the build: ${og}`);
      assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
    });

    if (data.favicon) {
      test(`${path}: the tab shows the game's favicon`, { skip }, () => {
        const icons = [...html.matchAll(/<link\b[^>]*rel="icon"[^>]*>/g)].map(([tag]) => attribute(tag, 'href'));
        assert.deepEqual(icons, [data.favicon]);
      });
    }

    if (data.logo) {
      test(`${path}: the logo is the game's pixel art, scaled without smoothing`, { skip }, () => {
        assert.equal(attribute(page.logo, 'src'), data.logo);
        assert.ok(attribute(page.logo, 'alt')?.trim(), 'The logo has no alt text');
        assert.match(pageCss(html), /\.game-logo(?:\[[^\]]*\])?\s*\{[^}]*image-rendering:\s*pixelated/);
      });
    }

    if (data.repo) {
      test(`${path}: a link goes to the game's code`, { skip }, () => {
        const link = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].find(([tag]) => attribute(tag, 'href') === data.repo);
        assert.ok(link, `No link to ${data.repo}`);
        assert.equal(stripTags(link[1]), t.viewCode);
      });
    }

    if (data.playUrl) {
      // Issue #19. Scenario: Play abre el juego en su plataforma, en otra pestaña, sin pantalla completa.
      test(`${path}: Play is a link under the title that opens the game on its platform in a new tab`, { skip }, () => {
        const link = page.head.match(/<a\b[^>]*class="[^"]*\bgame-link-button\b[^"]*"[^>]*>([\s\S]*?)<\/a>/);
        assert.ok(link, 'No external Play link in the page head');
        assert.match(link[0], /class="[^"]*\bbutton\b/);
        assert.equal(attribute(link[0], 'href'), data.playUrl);
        assert.equal(attribute(link[0], 'target'), '_blank');
        assert.equal(attribute(link[0], 'rel'), playRel(data.playUrl));
        assert.equal(attribute(link[0], 'data-umami-event'), 'game-play');
        assert.equal(attribute(link[0], 'data-umami-event-game'), slug);
        assert.ok(html.indexOf(link[0]) < html.indexOf('<figure'), 'Play comes after the main image');
        assert.ok(!html.includes('id="game-stage"') && !/<iframe\b/.test(html), 'The page loads a stage for the game');
      });

      test(`${path}: the label and the note of Play are in the page's language, and the note describes the link`, { skip }, () => {
        const link = page.head.match(/<a\b[^>]*class="[^"]*\bgame-link-button\b[^"]*"[^>]*>([\s\S]*?)<\/a>/);
        const note = page.head.match(/<p\b[^>]*class="[^"]*\bgame-link-note\b[^"]*"[^>]*>([\s\S]*?)<\/p>/);
        assert.ok(link && note, 'No Play link or no note');
        assert.ok(stripTags(link[1]), 'Play has no text');
        assert.ok(stripTags(note[1]), 'The note is empty');
        assert.equal(attribute(link[0], 'aria-describedby'), attribute(note[0], 'id'));
        assert.match(link[1], /<svg\b[^>]*aria-hidden="true"/, 'No new tab icon');
        if (lang !== 'en') {
          const originalHead = gameParts(readBuilt(`/games/${slug}/`)).head;
          const originalLink = originalHead.match(/<a\b[^>]*class="[^"]*\bgame-link-button\b[^"]*"[^>]*>([\s\S]*?)<\/a>/);
          const originalNote = originalHead.match(/<p\b[^>]*class="[^"]*\bgame-link-note\b[^"]*"[^>]*>([\s\S]*?)<\/p>/);
          assert.notEqual(stripTags(link[1]), stripTags(originalLink?.[1] ?? ''), 'Play label not translated');
          assert.notEqual(stripTags(note[1]), stripTags(originalNote?.[1] ?? ''), 'Play note not translated');
        }
      });
    }

    if (data.icon) {
      // Issue #19. Scenario: el ícono del juego va arriba a la derecha, optimizado y con su alt en el idioma de la página.
      test(`${path}: the game's icon sits in the head's column, optimized, with alt text in the page's language`, { skip }, () => {
        const icon = page.head.match(/<img\b[^>]*class="[^"]*\bgame-icon\b[^"]*"[^>]*>/)?.[0];
        assert.ok(icon, 'No icon in the page head');
        assert.match(page.head, /class="[^"]*\bpage-head-with-aside\b/);
        assert.match(attribute(icon, 'src'), /^\/_astro\/.+\.webp$/, 'The icon is not optimized');
        assert.ok(attribute(icon, 'width') && attribute(icon, 'height'), 'The icon has no width and height');
        assert.ok(attribute(icon, 'alt')?.trim(), 'The icon has no alt text');
        if (lang !== 'en') {
          const originalIcon = gameParts(readBuilt(`/games/${slug}/`)).head.match(/<img\b[^>]*class="[^"]*\bgame-icon\b[^"]*"[^>]*>/)?.[0];
          assert.notEqual(attribute(icon, 'alt'), attribute(originalIcon, 'alt'), 'Icon alt text not translated');
        }
      });
    }

    if (lang !== 'en') {
      test(`${path} keeps the original's sections, keys and links, with its own text`, { skip: skip || !original.title }, () => {
        assert.equal(page.title, original.title);
        assert.notEqual(page.description, original.description, 'Description not translated');
        assert.deepEqual(page.headings, original.headings, 'Different headings');
        assert.deepEqual(sameKeys(page.keys, lang), original.keys, 'Different keys');
        assert.deepEqual(page.links, original.links, 'Different links');
        if (original.logo) assert.notEqual(attribute(page.logo, 'alt'), attribute(original.logo, 'alt'), 'Logo alt text not translated');
      });
    }
  }
}

// Scenario: el menú lleva a los juegos desde cualquier página, marcado en el listado y en cada juego.
function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

const pages = built ? htmlFiles(dist) : [];

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  if (isRedirect(html)) continue;
  const path = pathForFile(relative(dist, file));
  const lang = langFromPath(path);
  const games = localizePath('/games/', lang);
  const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  const links = [...header.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].filter(([, , label]) => stripTags(label) === ui[lang].navGames);

  test(`${path}: the menu links to ${ui[lang].navGames}, marked where it applies`, () => {
    assert.equal(links.length, 1, `Exactly one ${ui[lang].navGames} link in the header`);
    const [, attributes] = links[0];
    assert.match(attributes, new RegExp(`\\shref="${games}"`));
    assert.match(attributes, /\sdata-umami-event="nav-games"/);
    const expected = path === games ? 'page' : path.startsWith(games) ? 'true' : undefined;
    assert.equal(attributes.match(/\saria-current="([^"]*)"/)?.[1], expected);
  });
}

// Issue #23: Hurlinstein3D publishes itself from its own repo. Play opens it there, in a new tab, with the campaign
// in the URL, and the site's Umami counts the click.
const HURLINSTEIN_PLAY = 'https://juanmagelay.github.io/Hurlinstein3D/?utm_source=portfolio&utm_medium=referral';

for (const lang of LANGS) {
  const path = localizePath('/games/hurlinstein3d/', lang);
  const html = readBuilt(path);

  // Scenario: Jugar abre el juego en otra pestaña, con el utm, y Umami cuenta el clic.
  test(`${path}: Play opens Hurlinstein3D on its own site in a new tab, with the utm, and sends game-play to Umami`, { skip: !html }, () => {
    const link = gameParts(html).head.match(/<a\b[^>]*class="[^"]*\bgame-link-button\b[^"]*"[^>]*>([\s\S]*?)<\/a>/);
    assert.ok(link, 'No Play link in the page head');
    assert.equal(stripTags(link[1]), ui[lang].play);
    assert.equal(attribute(link[0], 'href'), HURLINSTEIN_PLAY);
    assert.equal(attribute(link[0], 'target'), '_blank');
    assert.equal(attribute(link[0], 'rel'), 'noopener');
    assert.equal(attribute(link[0], 'data-umami-event'), 'game-play');
    assert.equal(attribute(link[0], 'data-umami-event-game'), 'hurlinstein3d');
    assert.ok(!/<button\b[^>]*data-game-play-button/.test(html), 'The page still has the Play button of the copy');
    assert.ok(!/data-game-src|requestFullscreen/.test(html + pageScripts(html)), 'The page still loads the game stage');
    assert.deepEqual(checkAnalytics(html, { websiteId: site.umamiWebsiteId, domain: new URL(config.site).hostname }), []);
  });
}

// Issue #18: Hurlinstein3D shows its promotional art as its main image, its logo without a background and, further
// down, screenshots of the game (issue #20).
const HURLINSTEIN = 'hurlinstein3d';
// The five screenshots of the game, by file name.
const SCREENSHOTS = ['boss', 'enemy', 'corridor', 'admin-panel', 'blood-stain'];

// The figures in the body of a game page: the <figure> tag and its <img>.
const bodyFigures = (html) =>
  [...html.slice(html.indexOf('class="prose"'), html.indexOf('</article>')).matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map(
    ([figure]) => ({ tag: figure.match(/<figure\b[^>]*>/)[0], img: figure.match(/<img\b[^>]*>/)?.[0] })
  );
const figureOf = (html, name) => bodyFigures(html).find((figure) => stem(attribute(figure.img, 'src')) === name);
// Figure.astro shows an image at most 832px wide (--layout-figure), wider than the text column.
const isLarge = (figure) => /--figure-width:\s*832px/.test(attribute(figure?.tag, 'style') ?? '');

// Scenario: el logo no tiene fondo.
test('the Hurlinstein3D logo is a PNG with an alpha channel and a transparent corner', () => {
  const png = readFileSync(join(root, 'src/assets/games', HURLINSTEIN, 'logo.png'));
  assert.equal(png.subarray(1, 4).toString(), 'PNG', 'Not a PNG');
  // IHDR: bit depth at byte 24 and color type at byte 25; 8-bit color type 6 is RGBA.
  assert.deepEqual([png[24], png[25]], [8, 6], 'Not an 8-bit RGBA PNG');
  const chunks = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT') chunks.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  // The first byte of a row is its filter. On the first pixel of the first row, every filter keeps the value as it is.
  const pixels = inflateSync(Buffer.concat(chunks));
  assert.equal(pixels[4], 0, 'The top left corner is not transparent');
});

for (const lang of LANGS) {
  const path = localizePath(`/games/${HURLINSTEIN}/`, lang);
  const html = readBuilt(path);
  const original = readBuilt(`/games/${HURLINSTEIN}/`);
  const skip = !html;
  const translated = (name) => {
    if (lang === 'en') return;
    assert.notEqual(attribute(figureOf(html, name)?.img, 'alt'), attribute(figureOf(original, name)?.img, 'alt'), `${name} alt text not translated`);
  };

  // Scenario: la promo reemplaza a la captura como imagen del juego.
  test(`${path}: the promotional art is the main image, large, and the og:image`, { skip }, () => {
    const [main] = bodyFigures(html);
    assert.equal(stem(attribute(main?.img, 'src')), 'promo', 'The first figure is not the promotional art');
    assert.ok(isLarge(main), 'The promotional art is not shown at 832px');
    assert.equal(stem(new URL(attribute(html.match(/<meta property="og:image"[^>]*>/)?.[0], 'content')).pathname), 'promo');
    translated('promo');
  });

  // Scenario: el logo decora la página en grande, sin fondo y sin marco.
  test(`${path}: the logo is shown large, without a frame, in a format that keeps its transparency`, { skip }, () => {
    const logo = figureOf(html, 'logo');
    assert.ok(logo, 'No logo figure');
    assert.ok(attribute(logo.img, 'alt')?.trim(), 'The logo has no alt text');
    assert.match(attribute(logo.tag, 'class'), /\bfigure-frameless\b/);
    assert.match(attribute(logo.img, 'src'), /\.(webp|png|avif)$/, 'The logo lost its transparency');
    assert.ok(isLarge(logo), 'The logo is not shown at 832px');
    assert.match(pageCss(html), /\.figure-frameless(?:\[[^\]]*\])?\s+img\s*\{[^}]*border:\s*0/);
    translated('logo');
  });

  // Issue #20: the five screenshots of the finished game replace the one with brick walls, each next to the text it shows.
  // Scenario: las capturas del juego actual acompañan el texto.
  test(`${path}: the screenshots of the current game go along the text, large, with alt text in the page's language`, { skip }, () => {
    const names = bodyFigures(html).map((figure) => stem(attribute(figure.img, 'src')));
    assert.deepEqual(names, ['promo', 'boss', 'logo', 'corridor', 'admin-panel', 'enemy', 'blood-stain']);
    for (const name of SCREENSHOTS) {
      const figure = figureOf(html, name);
      assert.ok(attribute(figure.img, 'alt')?.trim(), `${name} has no alt text`);
      assert.ok(isLarge(figure), `${name} is not shown at 832px`);
      translated(name);
    }
  });

  // The English page is the reference: its controls and credits were copied from the game's Controls and Credits
  // screens. The game no longer lives in this repo (issue #23), so a change in the game is copied here by hand.
  // Scenario: los controles de la página tienen cada tecla con su acción, traducidos en español y portugués.
  for (const [kind, marker] of [['controls', '<kbd>'], ['touch controls', '<kbd>Stick']]) {
    test(`${path}: the ${kind} ${lang === 'en' ? 'list each key with its action' : 'are the English ones, translated'}`, { skip }, () => {
      const controls = pageControls(html, marker);
      assert.ok(controls.length, `No ${kind} list`);
      assert.deepEqual(controls.filter(([key, action]) => !key || !action), [], 'A control without its key or action');
      if (lang === 'en') return;
      const english = pageControls(original, marker);
      assert.deepEqual(sameKeys(controls.map(([key]) => key), lang), english.map(([key]) => key), 'Different keys');
      const untranslated = controls.filter(([, action], index) => action === english[index][1]).map(([key]) => key);
      assert.deepEqual(untranslated, [], 'Actions not translated');
    });
  }

  // Scenario: los créditos son los mismos en los tres idiomas, palabra por palabra.
  test(`${path}: the credits ${lang === 'en' ? 'list the people, the course and every asset' : 'are the English ones, word for word'}`, { skip }, () => {
    const credits = pageCredits(html);
    assert.ok(credits.length, 'No credits list');
    if (lang !== 'en') assert.deepEqual(credits, pageCredits(original));
  });
}

// The [key, action] pairs of the first controls list that contains a piece of text.
const pageControls = (html, text) =>
  [...pageList(html, text).matchAll(/<li>\s*<kbd>([\s\S]*?)<\/kbd>([\s\S]*?)<\/li>/g)].map(([, key, action]) => [
    stripTags(key),
    stripTags(action).replace(/^:\s*/, ''),
  ]);

// The items of the credits list.
const pageCredits = (html) =>
  [...pageList(html, 'Universidad Nacional de Hurlingham').matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, item]) => stripTags(item));

// The first <ul> in the body of a built page that contains a piece of text.
function pageList(html, text) {
  const body = html.slice(html.indexOf('class="prose"'), html.indexOf('</article>'));
  return [...body.matchAll(/<ul\b[^>]*>([\s\S]*?)<\/ul>/g)].map(([, list]) => list).find((list) => list.includes(text)) ?? '';
}

// Issue #19: Escape de la Naranja shows the five cards of its story in a grid, under the section that tells it.
const ESCAPE = 'escape-de-la-naranja';
const CARDS = ['card-1', 'card-2', 'card-3', 'card-4', 'card-5'];
const cardGrid = (html) => html.match(/<figure\b[^>]*class="[^"]*\bfigure-grid\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/);
const cardImages = (html) => [...(cardGrid(html)?.[1] ?? '').matchAll(/<img\b[^>]*>/g)].map(([img]) => img);

for (const lang of LANGS) {
  const path = localizePath(`/games/${ESCAPE}/`, lang);
  const html = readBuilt(path);
  const original = readBuilt(`/games/${ESCAPE}/`);
  const skip = !html;

  // Scenario: las cinco tarjetas de la historia, en orden, después de la imagen principal.
  test(`${path}: the five story cards are in one grid, in order, after the main image`, { skip }, () => {
    assert.ok(cardGrid(html), 'No card grid');
    assert.deepEqual(cardImages(html).map((img) => stem(attribute(img, 'src'))), CARDS);
    assert.deepEqual(bodyFigures(html).map((figure) => stem(attribute(figure.img, 'src'))), ['promo', 'card-1']);
  });

  test(`${path}: each card has alt text in the page's language, its size and lazy loading`, { skip }, () => {
    const originals = cardImages(original);
    cardImages(html).forEach((img, index) => {
      assert.ok(attribute(img, 'alt')?.trim(), `Card ${index + 1} has no alt text`);
      assert.ok(attribute(img, 'width') && attribute(img, 'height'), `Card ${index + 1} has no width and height`);
      assert.equal(attribute(img, 'loading'), 'lazy', `Card ${index + 1} does not load lazily`);
      if (lang !== 'en') assert.notEqual(attribute(img, 'alt'), attribute(originals[index], 'alt'), `Card ${index + 1} alt text not translated`);
    });
  });

  // Scenario: en compu, tres arriba y dos abajo centradas; en celular, una columna.
  test(`${path}: the grid has three cards per row with the last row centered from 640px, one column below`, { skip }, () => {
    const css = pageCss(html);
    assert.match(css, /@media\s*\(width\s*>=\s*40rem\)\s*\{[^@]*\.figure-grid[^{]*\{[^}]*grid-template-columns:\s*repeat\(6,/);
    // The grid's items are the links that open each card enlarged (#21), so the rule targets them, not the images.
    assert.match(css, /\.figure-grid[^{]*:nth-child\(3n\s*\+\s*1\):nth-last-child\(2\)[^{]*\{[^}]*grid-column:\s*2\s*\/\s*span\s*2/);
    assert.doesNotMatch(css.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, ''), /\.figure-grid[^{]*\{[^}]*grid-template-columns/, 'The grid has columns outside the media query');
  });
}
