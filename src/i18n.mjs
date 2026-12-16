// Languages of the site. English is the original and lives at the root, with no prefix.
// Spanish (Argentina, with vos) lives under /es/ and Portuguese (Brazil) under /pt/, with the same paths:
// /writing/x/, /es/writing/x/ and /pt/writing/x/ are the same page. Issue #11.
import { site } from './site.config.mjs';

/** @typedef {'en' | 'es' | 'pt'} Lang */

/** @type {Lang[]} */
export const LANGS = ['en', 'es', 'pt'];
/** @type {Lang} */
export const DEFAULT_LANG = 'en';

// htmlLang names the variant for screen readers and hyphenation. Links and hreflang use the plain code.
export const languages = {
  en: { name: 'English', htmlLang: 'en', locale: 'en-US', ogLocale: 'en_US' },
  es: { name: 'Español', htmlLang: 'es-AR', locale: 'es-AR', ogLocale: 'es_AR' },
  pt: { name: 'Português', htmlLang: 'pt-BR', locale: 'pt-BR', ogLocale: 'pt_BR' },
};

/**
 * The language of a site path: /es/writing/ is es, /writing/ is en.
 * @param {string} pathname
 * @returns {Lang}
 */
export function langFromPath(pathname) {
  const first = /** @type {Lang} */ (pathname.split('/')[1]);
  return LANGS.includes(first) ? first : DEFAULT_LANG;
}

/**
 * The path without its language prefix: /es/writing/x/ becomes /writing/x/.
 * @param {string} pathname
 */
export function unlocalizePath(pathname) {
  const lang = langFromPath(pathname);
  return lang === DEFAULT_LANG ? pathname : pathname.slice(lang.length + 1) || '/';
}

/**
 * The same path in another language: localizePath('/writing/', 'es') is /es/writing/.
 * @param {string} pathname
 * @param {Lang} lang
 */
export function localizePath(pathname, lang) {
  const path = unlocalizePath(pathname);
  return lang === DEFAULT_LANG ? path : `/${lang}${path}`;
}

/**
 * The route param for a language in src/pages/[...lang]/: undefined for English, so it stays at the root.
 * @param {Lang} lang
 */
export function langParam(lang) {
  return lang === DEFAULT_LANG ? undefined : lang;
}

// The CV each version links to. There is no Portuguese CV, so the Portuguese site offers the English one.
const CVS = {
  en: { href: site.cvPath, download: site.cvDownloadName },
  es: { href: site.cvSpanishPath, download: site.cvSpanishDownloadName },
};
/** @type {Record<Lang, 'en' | 'es'>} */
const CV_LANG = { en: 'en', es: 'es', pt: 'en' };

/**
 * The CV link for a page in this language, with the language of the file.
 * @param {Lang} lang
 */
export function cvFor(lang) {
  const language = CV_LANG[lang];
  return { ...CVS[language], language };
}

// The tags a case study can carry, in the order they are listed. Each language names them in ui.tags. Issue #21.
export const CASE_STUDY_TAGS = /** @type {const} */ ([
  'game-ux-design',
  'product-design',
  'ux-research',
  'marketing-analytics',
  'product-strategy',
  'game-design',
  // The collections case, 2026-12-15: what it is about besides design, its industry and its platform.
  'conversational-ai',
  'ux-writing',
  'banking',
  'whatsapp',
]);

// Interface copy. Post text lives in src/content/writing/ (the original) and its es/ and pt/ folders.
export const ui = {
  en: {
    skipLink: 'Skip to content',
    navLabel: 'Main',
    navCaseStudies: 'Case studies',
    navWriting: 'Writing',
    navGames: 'Games',
    navContact: 'Contact',
    // The tab bar and its menu sheet, below 1024px (TabBar.astro, MenuSheet.astro). Issue #24.
    // A tab label stays short: five tabs share a 320px screen. Where there is no tab label, the tab uses the nav one.
    navHome: 'Home',
    tabCaseStudies: 'Cases',
    menu: 'Menu',
    closeMenu: 'Close',
    downloadCv: 'Download CV',
    languageLabel: 'Language',
    contactTitle: 'Contact',
    contactLead: 'Email is the fastest way to reach me.',
    // The footer bio, one line each: "<role> at <company>.", "Based in <location>." and "Languages: <languages>."
    contactAt: 'at',
    contactBased: 'Based in',
    contactLanguages: 'Languages:',
    copyEmail: 'Copy email',
    copied: 'Copied',
    copyFailed: "Couldn't copy. Select the address instead.",
    source: 'Source:',
    writingTitle: 'Writing',
    writingIntro: 'Where I write about UX: the products I design and the games I study.',
    types: { playable: 'Playable game', analysis: 'Game UX analysis', academic: 'Academic project', personal: 'Personal project' },
    meta: { type: 'Type', context: 'Context', published: 'Published', readingTime: 'Reading time' },
    aboutGame: 'About the game',
    aboutProduct: 'About the product',
    // The /case-studies/ list and the tags of each case. Issue #21.
    caseStudiesTitle: 'Case studies',
    caseStudiesIntro: "Projects I've worked on, from the problem to the result.",
    // The section that closes each case with the card of the next one (the case pages, design/templates).
    nextCase: 'Next case',
    // A locked case: its button, the dialog that asks for the password and the note without JavaScript (CaseLock.astro).
    caseLock: {
      open: 'View full case study',
      title: 'Full case study',
      askBefore: "It opens with a password. If you don't have it, ",
      askLink: 'ask me for it by email',
      askAfter: '.',
      password: 'Password',
      show: 'Show',
      hide: 'Hide',
      submit: 'Open case study',
      opening: 'Opening…',
      wrong: "That password doesn't open the case. Check it and try again.",
      failed: "The case didn't load. Check your connection and try again.",
      noScriptBefore: 'The full case study opens with a password and needs JavaScript. You can also ',
      noScriptLink: 'ask me for it by email',
      mailSubject: 'Password for the case study',
      fullCase: 'full case',
    },
    tagsLabel: 'Topics',
    // Read after the label of a link that opens in a new tab, for screen readers only.
    opensInNewTab: '(opens in a new tab)',
    // The image viewer (Lightbox.astro): read after an image that opens enlarged, its close button and its name.
    enlargeImage: 'Enlarge image',
    closeImage: 'Close',
    enlargedImage: 'Enlarged image',
    tags: {
      'game-ux-design': 'Game UX design',
      'product-design': 'Product design',
      'ux-research': 'UX research',
      'marketing-analytics': 'Marketing analytics',
      'product-strategy': 'Product strategy',
      'game-design': 'Game design',
      'conversational-ai': 'Conversational AI',
      'ux-writing': 'UX writing',
      banking: 'Banking',
      whatsapp: 'WhatsApp',
    },
    gamesTitle: 'Games',
    gamesIntro: "Games I've made and how each one works.",
    // The Play button of a game page. Issue #17.
    play: 'Play',
    viewCode: 'View the code',
    game: { name: 'Game', developer: 'Developer', released: 'Released', genre: 'Genre', platform: 'Platform', engine: 'Engine' },
    // The fact sheet of a case about a product, such as Auronix Portal.
    product: { platform: 'Platform', channels: 'Channels', clients: 'Clients', users: 'Users' },
    notFound: {
      title: 'Page not found',
      heading: "This page doesn't exist",
      description: "This page doesn't exist.",
      dek: 'The address may be mistyped, or the page moved.',
      // "<home>, <link> or use the contact details below." Issue #8 added the link to the home.
      home: 'Go to the home page',
      between: ', ',
      link: 'read the Warcraft III analysis',
      rest: ' or use the contact details below.',
    },
  },
  es: {
    skipLink: 'Saltar al contenido',
    navLabel: 'Principal',
    // Short in the menu so it fits in two lines on a phone; the page title says "Casos de estudio".
    navCaseStudies: 'Casos',
    navWriting: 'Artículos',
    navGames: 'Juegos',
    navContact: 'Contacto',
    navHome: 'Inicio',
    tabCaseStudies: 'Casos',
    menu: 'Menú',
    closeMenu: 'Cerrar',
    downloadCv: 'Descargar CV',
    languageLabel: 'Idioma',
    contactTitle: 'Contacto',
    contactLead: 'El email es la forma más rápida de contactarme.',
    contactAt: 'en',
    contactBased: 'Radicado en',
    contactLanguages: 'Idiomas:',
    copyEmail: 'Copiar email',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar. Seleccioná la dirección.',
    source: 'Fuente:',
    writingTitle: 'Artículos',
    writingIntro: 'Donde escribo sobre UX: los productos que diseño y los juegos que estudio.',
    types: { playable: 'Juego jugable', analysis: 'Análisis de UX de videojuegos', academic: 'Proyecto académico', personal: 'Proyecto personal' },
    meta: { type: 'Tipo', context: 'Contexto', published: 'Publicado', readingTime: 'Tiempo de lectura' },
    aboutGame: 'Sobre el juego',
    aboutProduct: 'Sobre el producto',
    caseStudiesTitle: 'Casos de estudio',
    caseStudiesIntro: 'Proyectos en los que trabajé, del problema al resultado.',
    nextCase: 'Siguiente caso',
    // A locked case: its button, the dialog that asks for the password and the note without JavaScript (CaseLock.astro).
    caseLock: {
      open: 'Ver caso completo',
      title: 'Caso completo',
      askBefore: 'Se abre con una contraseña. Si no la tenés, ',
      askLink: 'pedímela por email',
      askAfter: '.',
      password: 'Contraseña',
      show: 'Mostrar',
      hide: 'Ocultar',
      submit: 'Abrir el caso',
      opening: 'Abriendo…',
      wrong: 'Esa contraseña no abre el caso. Revisala y probá de nuevo.',
      failed: 'El caso no cargó. Revisá la conexión y probá de nuevo.',
      noScriptBefore: 'El caso completo se abre con una contraseña y necesita JavaScript. También podés ',
      noScriptLink: 'pedírmelo por email',
      mailSubject: 'Contraseña del caso',
      fullCase: 'caso completo',
    },
    tagsLabel: 'Temas',
    opensInNewTab: '(se abre en una pestaña nueva)',
    enlargeImage: 'Ampliar imagen',
    closeImage: 'Cerrar',
    enlargedImage: 'Imagen ampliada',
    tags: {
      'game-ux-design': 'Diseño de UX de videojuegos',
      'product-design': 'Diseño de producto',
      'ux-research': 'UX research',
      'marketing-analytics': 'Analítica de marketing',
      'product-strategy': 'Estrategia de producto',
      'game-design': 'Game design',
      'conversational-ai': 'IA conversacional',
      'ux-writing': 'UX writing',
      banking: 'Banca',
      whatsapp: 'WhatsApp',
    },
    gamesTitle: 'Juegos',
    gamesIntro: 'Juegos que hice y cómo funciona cada uno.',
    play: 'Jugar',
    viewCode: 'Ver el código',
    game: { name: 'Juego', developer: 'Desarrolladora', released: 'Lanzamiento', genre: 'Género', platform: 'Plataforma', engine: 'Motor' },
    product: { platform: 'Plataforma', channels: 'Canales', clients: 'Clientes', users: 'Usuarios' },
    notFound: {
      title: 'Página no encontrada',
      heading: 'Esta página no existe',
      description: 'Esta página no existe.',
      dek: 'Puede que la dirección tenga un error o que la página se haya movido.',
      home: 'Volvé al inicio',
      between: ', ',
      link: 'leé el análisis de Warcraft III',
      rest: ' o usá los datos de contacto de abajo.',
    },
  },
  pt: {
    skipLink: 'Pular para o conteúdo',
    navLabel: 'Principal',
    navCaseStudies: 'Casos',
    navWriting: 'Artigos',
    navGames: 'Jogos',
    navContact: 'Contato',
    navHome: 'Início',
    tabCaseStudies: 'Casos',
    menu: 'Menu',
    closeMenu: 'Fechar',
    downloadCv: 'Baixar CV',
    languageLabel: 'Idioma',
    contactTitle: 'Contato',
    contactLead: 'O e-mail é o jeito mais rápido de falar comigo.',
    contactAt: 'na',
    contactBased: 'Baseado em',
    contactLanguages: 'Idiomas:',
    copyEmail: 'Copiar e-mail',
    copied: 'Copiado',
    copyFailed: 'Não foi possível copiar. Selecione o endereço.',
    source: 'Fonte:',
    writingTitle: 'Artigos',
    writingIntro: 'Onde escrevo sobre UX: os produtos que projeto e os jogos que estudo.',
    types: { playable: 'Jogo jogável', analysis: 'Análise de UX de games', academic: 'Projeto acadêmico', personal: 'Projeto pessoal' },
    meta: { type: 'Tipo', context: 'Contexto', published: 'Publicado', readingTime: 'Tempo de leitura' },
    aboutGame: 'Sobre o jogo',
    aboutProduct: 'Sobre o produto',
    caseStudiesTitle: 'Estudos de caso',
    caseStudiesIntro: 'Projetos em que trabalhei, do problema ao resultado.',
    nextCase: 'Próximo caso',
    // A locked case: its button, the dialog that asks for the password and the note without JavaScript (CaseLock.astro).
    caseLock: {
      open: 'Ver caso completo',
      title: 'Caso completo',
      askBefore: 'Abre com uma senha. Se você não tem a senha, ',
      askLink: 'peça para mim por e-mail',
      askAfter: '.',
      password: 'Senha',
      show: 'Mostrar',
      hide: 'Ocultar',
      submit: 'Abrir o caso',
      opening: 'Abrindo…',
      wrong: 'Essa senha não abre o caso. Confira e tente de novo.',
      failed: 'O caso não carregou. Verifique a conexão e tente de novo.',
      noScriptBefore: 'O caso completo abre com uma senha e precisa de JavaScript. Você também pode ',
      noScriptLink: 'me pedir por e-mail',
      mailSubject: 'Senha do caso',
      fullCase: 'caso completo',
    },
    tagsLabel: 'Temas',
    opensInNewTab: '(abre em uma nova aba)',
    enlargeImage: 'Ampliar imagem',
    closeImage: 'Fechar',
    enlargedImage: 'Imagem ampliada',
    tags: {
      'game-ux-design': 'Design de UX de games',
      'product-design': 'Design de produto',
      'ux-research': 'UX research',
      'marketing-analytics': 'Análise de marketing',
      'product-strategy': 'Estratégia de produto',
      'game-design': 'Game design',
      'conversational-ai': 'IA conversacional',
      'ux-writing': 'UX writing',
      banking: 'Setor bancário',
      whatsapp: 'WhatsApp',
    },
    gamesTitle: 'Jogos',
    gamesIntro: 'Jogos que fiz e como cada um funciona.',
    play: 'Jogar',
    viewCode: 'Ver o código',
    game: { name: 'Jogo', developer: 'Desenvolvedora', released: 'Lançamento', genre: 'Gênero', platform: 'Plataforma', engine: 'Motor' },
    product: { platform: 'Plataforma', channels: 'Canais', clients: 'Clientes', users: 'Usuários' },
    notFound: {
      title: 'Página não encontrada',
      heading: 'Esta página não existe',
      description: 'Esta página não existe.',
      dek: 'O endereço pode estar errado, ou a página mudou de lugar.',
      home: 'Volte para o início',
      between: ', ',
      link: 'leia a análise de Warcraft III',
      rest: ' ou use os dados de contato abaixo.',
    },
  },
};

/**
 * Interface copy for the page at this path.
 * @param {string} pathname
 */
export function t(pathname) {
  return ui[langFromPath(pathname)];
}
