# Juan Manuel Gelay: portfolio site

Source code of my portfolio site: https://juanmagelay.github.io

## Status

Pre-launch. A game UX analysis of Warcraft III: Reign of Chaos, in three parts, is live in English, Spanish and Portuguese. Hurlinstein3D, a game from my degree, has its page at /games/hurlinstein3d/ and plays on its own site, https://juanmagelay.github.io/Hurlinstein3D/. Escape de la Naranja, my horror game on Roblox, has its page at /games/escape-de-la-naranja/. The first case study, the business plan for El Diablo y Florentino, is at /case-studies/el-diablo-y-florentino/. The home, at /, shows who I am, results of my team and its clients, the newest case study, how I lead, recommendations, games and the newest posts.

## My role

I wrote the analysis, defined the site's structure and publishing rules, and set up and published the site myself.

## How AI was used

The initial scaffold was generated with Claude (Anthropic) from my brief: page layout, components, design tokens, build guard and deploy workflow.

I reviewed the result in the browser, filled in the content and data, and made the editorial calls: what to publish, how to credit the images and which screenshots to use. I also used AI to help write and proofread the analysis text.

## Stack

- Astro 7, static output
- MDX for long-form content
- Plain CSS with design tokens in `src/styles/tokens.css`, named after the Figma variables
- Bricolage Grotesque, Schibsted Grotesk and JetBrains Mono, self-hosted from the Google Fonts files (SIL Open Font License 1.1)
- GitHub Pages, deployed with GitHub Actions

## Run locally

Requires Node 22.12 or later.

```sh
npm ci
npm run dev
```

`npm run build` fails while any placeholder remains or a CV file is missing, so unfinished content never goes live. For a local test build only: `SKIP_PUBLISH_GUARD=1 npm run build`.

A case study can be locked: its page shows a summary, and a password opens the full text in the browser. The repo and the site only carry that text sealed (AES-256-GCM, with a key from PBKDF2), in `src/encrypted/`. `npm run case:lock` seals it from a folder that git ignores, with the password in `.env`, so it only runs on my computer. The build fails if a locked case has no sealed file.

`npm test` checks the built site in `dist/`: alt text on every image, no em or en dashes in the copy, canonical URLs and the CV links. It also checks the home: its first screen, proof cards without client names, the newest case, games and posts, the recommendations and the analytics events. It also checks that every page exists in English, Spanish and Portuguese, with the language switch, `hreflang` links and internal links that work. It also checks the design system: fonts served from the site, the palette, AA contrast in both themes, colors written only in the tokens, no shadows or gradients, a visible focus ring and 44px buttons. Run it after `npm run build`. The deploy workflow runs it too and stops the deploy if a check fails.

## Structure

```
src/site.config.mjs        personal data: name, email, links, CV paths
src/i18n.mjs               languages (en, es, pt), interface copy and path helpers
src/data/home.mjs          the home's copy in each language: headline, intro, proof cards, how I lead and recommendations
src/content/writing/       posts, one MDX file each, published at /writing/<file name>/
src/content/writing/es/    Spanish translations, published at /es/writing/<file name>/ (pt/ for Portuguese)
src/content/games/         game pages, one MDX file each, published at /games/<file name>/ (es/ and pt/ for translations)
src/content/case-studies/  case studies, one MDX file each, published at /case-studies/<file name>/ (es/ and pt/ for translations)
src/encrypted/             the full text of the locked cases, sealed, one file per language
src/pages/[...lang]/       the home, the /case-studies, /writing and /games lists and each case, post and game page, per language
src/lib/                   first-figure.mjs: each post's or case's first image for its thumbnail; case-studies.ts, posts.ts and games.ts: cases, posts and games per language; case-crypto.mjs: seals and opens a locked case
public/games/<slug>/       the logo and favicon of each game page; each game publishes itself from its own repo
src/assets/games/          images, optimized at build time
src/assets/case-studies/   images of each case study, one folder per case, optimized at build time
src/assets/icons/          icons from Material Symbols Rounded and their license
src/components/            header, footer, button, page head, spec list, fact sheet, figure, copy email, row list, tag, YouTube video, pull quote, data table, link buttons, image viewer, and the home's hero, cover illustration, section head, proof card, case card, game card and recommendation
src/styles/                design tokens (tokens.css) and global styles
src/assets/fonts/          font files and their licenses
design/templates/          design system reference: tokens, components and page templates
integrations/              build guard
scripts/                   case-lock.mjs: seals the full text of a locked case
tests/                     checks for the built site (npm test)
.github/workflows/         deploy to GitHub Pages
```

## Licenses

- Code: MIT, see `LICENSE`.
- Content is not covered by the MIT license: texts, images and the CV are all rights reserved.
- Warcraft III screenshots and box art belong to Blizzard Entertainment and are shown for analysis.
- El Diablo y Florentino: the game, its character renders and captures belong to Jonathan Puyol. The deck's icons come from game-icons.net, under CC BY 3.0.
- Fonts: SIL Open Font License 1.1, see the `OFL.txt` file in each folder of `src/assets/fonts/`.
- Icons: Material Symbols by Google, Apache License 2.0, see `src/assets/icons/LICENSE.txt`.
