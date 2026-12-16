// Seals the full text of every locked case with a password, so the public repo and the site only carry ciphertext.
//   npm run case:lock   builds privado/ in every language, seals it and writes src/encrypted/<slug>.<lang>.json,
//                       which goes in the commit. Run it again after any change in privado/ or in a component a
//                       locked case uses: the sealed file carries the HTML, styles and scripts of that moment.
//   npm run case:test   builds privado/ in plain text into privado/dist/ and runs the tests of the full case.
// The password is CASE_PASSWORD, in .env, which git ignores. It is never printed, and GitHub Actions doesn't need it.
// --out <folder> seals somewhere else, for a trial with another password; --build-only stops before sealing.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import mdx from '@astrojs/mdx';
import { build } from 'astro';
import config from '../astro.config.mjs';
import { DEFAULT_LANG, LANGS, localizePath } from '../src/i18n.mjs';
import { deriveKey, normalizePassword, open, randomBytes, seal } from '../src/lib/case-crypto.mjs';
import { readingMinutes } from '../src/lib/reading-time.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sources = join(root, 'privado/case-studies');
const plain = join(root, 'privado/dist');
// Building a private text reports nothing to Astro.
process.env.ASTRO_TELEMETRY_DISABLED ??= '1';
const IMAGE_TYPES = { '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml' };

/** Why a password won't do, or undefined if it does. Its length is Juanma's call of 2026-12-16. */
export function passwordProblem(password) {
  return normalizePassword(password ?? '') ? undefined : 'No password. Open .env, write it after CASE_PASSWORD= and save the file.';
}

/** Every locked case in privado/, with the files of its languages. A case without one of them stops the command. */
async function lockedCases() {
  const slugs = (await readdir(sources)).filter((name) => name.endsWith('.mdx')).map((name) => basename(name, '.mdx'));
  return slugs.flatMap((slug) =>
    LANGS.map((lang) => {
      const source = join(sources, lang === DEFAULT_LANG ? '' : lang, `${slug}.mdx`);
      if (!existsSync(source)) throw new Error(`Missing ${relative(root, source)}`);
      return { slug, lang, source, page: join(plain, localizePath(`/case-studies/${slug}/`, lang), 'index.html') };
    })
  );
}

/** The full case in plain text, in privado/dist/: the site's own components, with styles and scripts in the page. */
async function buildPlain() {
  await rm(plain, { recursive: true, force: true });
  await build({
    ...config,
    root,
    configFile: false,
    srcDir: join(root, 'scripts/case-lock'),
    publicDir: join(root, 'scripts/case-lock/public'),
    outDir: plain,
    integrations: [mdx()],
    fonts: [],
    redirects: {},
    build: { inlineStylesheets: 'always' },
    vite: { build: { assetsInlineLimit: (file) => (/\.(?:webp|avif|png|jpe?g|gif|svg)$/.test(file) ? false : true) } },
    logLevel: 'warn',
  });
}

const between = (html, name) => html.slice(html.indexOf(`<!--${name}-->`) + name.length + 7, html.indexOf(`<!--/${name}-->`));

/**
 * What the page needs to show the case: the summary, the body, their styles and scripts, and their images. The cover
 * stays out: the public page has it already, and puts it where the mark is.
 */
export async function caseParts(html, readAsset) {
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css);
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, attributes, code]) => {
    if (/\ssrc=/.test(attributes)) throw new Error(`A script of the case is a file, and it has to be in the page:${attributes}`);
    return code;
  });
  if (/<link\b[^>]*rel="stylesheet"/.test(html)) throw new Error('A style of the case is a file, and it has to be in the page.');

  const clean = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
  const summary = between(clean, 'summary').trim();
  const body = between(clean, 'body').trim().replace(/^<figure\b[\s\S]*?<\/figure>/, '<div data-case-cover></div>');
  if (!summary || !body.startsWith('<div data-case-cover>')) throw new Error('The case needs a summary and its cover as the first figure.');

  const images = {};
  for (const [path] of `${summary}${body}${styles.join('')}`.matchAll(/\/_astro\/[^"'\s,)]+/g)) {
    if (images[path]) continue;
    const type = IMAGE_TYPES[extname(path)];
    if (!type) throw new Error(`The case uses a file that is not an image: ${path}`);
    images[path] = { type, data: (await readAsset(path)).toString('base64') };
  }
  return { summary, body, styles, scripts, images };
}

/** Stops if the password is in a file git follows or would add. */
async function checkPasswordIsNowhere(password) {
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const file of files) {
    const path = join(root, file);
    if (existsSync(path) && (await readFile(path, 'utf8')).includes(password)) throw new Error(`The password is written in ${file}, which git doesn't ignore. Take it out.`);
  }
}

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string' }, 'build-only': { type: 'boolean' } } });
  if (!existsSync(sources)) throw new Error('No privado/ folder: the full text of the locked cases is only on Juanma\'s computer.');
  const password = process.env.CASE_PASSWORD;
  const problem = values['build-only'] ? undefined : passwordProblem(password);
  if (problem) throw new Error(problem);

  const cases = await lockedCases();
  await buildPlain();
  if (values['build-only']) return;

  await checkPasswordIsNowhere(password.trim());
  const out = values.out ? resolve(values.out) : join(root, 'src/encrypted');
  // One salt per run, so one key opens every language: the page asks for the password once.
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);
  const sealed = [];
  for (const { slug, lang, source, page } of cases) {
    const parts = JSON.stringify(await caseParts(await readFile(page, 'utf8'), (path) => readFile(join(plain, path))));
    const minutes = readingMinutes((await readFile(source, 'utf8')).replace(/^---[\s\S]*?\n---\n/, ''));
    const file = await seal(parts, key, salt, minutes);
    if ((await open(file, key)) !== parts) throw new Error(`${slug}.${lang} doesn't open again.`);
    sealed.push([join(out, `${slug}.${lang}.json`), file]);
  }
  // Written together, once every one opens: never a mix of two passwords.
  await mkdir(out, { recursive: true });
  for (const [path, file] of sealed) await writeFile(path, `${JSON.stringify(file)}\n`);
  for (const [path, file] of sealed) console.log(`Sealed ${relative(root, path)} (${Math.round(file.data.length / 1024)} KB, ${file.minutes} min)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
