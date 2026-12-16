import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CASE_STUDY_TAGS } from './i18n.mjs';

// Posts in /writing/: three kinds of work, each with a visible status. The English original of each post.
// Every post needs at least one <Figure>: the first one is its thumbnail in /writing/ (src/lib/first-figure.mjs).
const writing = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/writing' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      type: z.enum(['playable', 'analysis', 'academic']),
      status: z.enum(['finished', 'prototype', 'in-development', 'academic']),
      context: z.string().optional(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      game: z
        .object({
          name: z.string(),
          developer: z.string(),
          released: z.number(),
          genre: z.string(),
          platform: z.string().optional(),
        })
        .optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      ogImage: image().optional(),
      credits: z.string().optional(),
    }),
});

// Translations of each post: src/content/writing/<lang>/<same file name>, published at /<lang>/writing/<file name>/.
// They only hold the text. Dates, type, status, game facts and images come from the original (src/lib/posts.ts).
const writingTranslations = defineCollection({
  loader: glob({ pattern: '*/*.{md,mdx}', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    context: z.string().optional(),
    game: z
      .object({
        genre: z.string(),
        platform: z.string().optional(),
      })
      .optional(),
    coverAlt: z.string().optional(),
    credits: z.string().optional(),
  }),
});

// Games in /games/: the English original of each game page, published at /games/<file name>/. Issue #17.
// The image is the game's screenshot: the main image of its page, its og:image and its thumbnail in /games/.
// Every game runs elsewhere, on its own site or on a platform such as Roblox: `playUrl` is its address, and its Play
// button is a link that opens there in a new tab, with `playLabel` and the note `playNote` under it. Issues #19 and #23.
// `logo` and `favicon` are files in public/games/<file name>/; the logo is pixel art. An `icon` is the game's icon on
// its platform, optimized at build time; it is not pixel art. Issue #19.
// A game without `playUrl` gets its page with no Play button.
const games = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/games' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      type: z.enum(['playable', 'academic', 'personal']),
      year: z.number(),
      image: image(),
      imageAlt: z.string(),
      logo: z.string().optional(),
      logoAlt: z.string().optional(),
      icon: image().optional(),
      iconAlt: z.string().optional(),
      favicon: z.string().optional(),
      playUrl: z.string().url().optional(),
      playLabel: z.string().optional(),
      playNote: z.string().optional(),
      repo: z.string().url().optional(),
    }),
});

// Translations of each game page: src/content/games/<lang>/<same file name>, published at /<lang>/games/<file name>/.
// They only hold the text. Everything else comes from the original (src/lib/games.ts).
const gamesTranslations = defineCollection({
  loader: glob({ pattern: '*/*.{md,mdx}', base: './src/content/games' }),
  schema: z.object({
    title: z.string().optional(),
    description: z.string(),
    imageAlt: z.string(),
    logoAlt: z.string().optional(),
    iconAlt: z.string().optional(),
    playLabel: z.string().optional(),
    playNote: z.string().optional(),
  }),
});

// Case studies in /case-studies/: the English original of each case, published at /case-studies/<file name>/.
// Issue #21. The first <Figure> is the hero and the case's thumbnail in /case-studies/ (src/lib/first-figure.mjs);
// ogImage is its og:image, usually the same file; without one, the page shares the site's default image until the
// case has its own (npm test asks for it). `dek` is the subtitle under the title; `description` is the meta
// description, the text of the case's row and the summary of its card. Tags are keys from CASE_STUDY_TAGS; each
// language names them in src/i18n.mjs (ui.tags).
const caseSummary = z.object({ title: z.string(), items: z.array(z.object({ label: z.string(), value: z.string() })).min(1) });

const caseStudies = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/case-studies' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      dek: z.string(),
      description: z.string(),
      // The first item of the head's spec list, such as "Materia UNAHUR" over "Planificación de negocios".
      context: z.object({ label: z.string(), value: z.string() }),
      tags: z.array(z.enum(CASE_STUDY_TAGS)).min(1),
      year: z.number(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      ogImage: image().optional(),
      credits: z.string().optional(),
      // An unlisted case has its page in every language but stays out of /case-studies/, the home's case cards and
      // Next case: only a link reaches it, such as the CV's. It may share the site's default image until it has its
      // own (tests/og-image.test.mjs).
      unlisted: z.boolean().optional(),
      // A locked case shows a summary here and opens in full with a password, on the same page (CaseLock.astro). Its
      // full text is not in this repo: `npm run case:lock` seals it into src/encrypted/<file name>.<lang>.json.
      locked: z.boolean().optional(),
      // The 30-second summary between the head and the body (CaseSummary.astro), such as "At a glance": its title
      // and label and value pairs, shown in rows of three.
      summary: caseSummary.optional(),
      // Key facts on the case's card, in the home and under Next case, such as "Three platforms became one".
      highlights: z.array(z.string()).optional(),
      // The game a case is about, for the fact sheet in the head's right column, as in the game UX analyses.
      game: z
        .object({
          name: z.string(),
          genre: z.string(),
          platform: z.string(),
          engine: z.string(),
          image: image(),
          imageAlt: z.string(),
        })
        .optional(),
      // The product a case is about, for the same fact sheet: an image in the 2:3 frame, its platform, its channels,
      // who its clients are and its users. The product's name is already the context, so it is not repeated. The
      // platform, such as "Web", reads the same in every language, so translations don't bring it.
      product: z
        .object({
          platform: z.string(),
          clients: z.string(),
          channels: z.string(),
          users: z.string(),
          image: image(),
          imageAlt: z.string(),
        })
        .optional(),
    }),
});

// Translations of each case study: src/content/case-studies/<lang>/<same file name>, published at
// /<lang>/case-studies/<file name>/. They only hold the text. Tags, dates and images come from the original.
const caseStudiesTranslations = defineCollection({
  loader: glob({ pattern: '*/*.{md,mdx}', base: './src/content/case-studies' }),
  schema: z.object({
    title: z.string(),
    dek: z.string(),
    description: z.string(),
    context: z.object({ label: z.string(), value: z.string() }),
    credits: z.string().optional(),
    summary: caseSummary.optional(),
    highlights: z.array(z.string()).optional(),
    game: z
      .object({
        genre: z.string(),
        imageAlt: z.string(),
      })
      .optional(),
    product: z
      .object({
        clients: z.string(),
        channels: z.string(),
        users: z.string(),
        imageAlt: z.string(),
      })
      .optional(),
  }),
});

export const collections = { writing, writingTranslations, games, gamesTranslations, caseStudies, caseStudiesTranslations };
