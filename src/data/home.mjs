// The home's copy in each language: /, /es/ and /pt/. Issue #8.
// The design is in Figma, section "Home (#8)". Interface labels shared with other pages live in src/i18n.mjs.
// Numbers, dates and facts come from Juanma and differ from the CV PDFs on purpose: ask him before changing one.
// Client results never name the client.
import { site } from '../site.config.mjs';

// The recommendations, from LinkedIn. Spanish has the original words; English and Portuguese are our own
// translation, and the page says so. Role and company are the ones each person had when they wrote it.
const people = {
  alma: { name: 'Alma Garcia Marines', company: 'Auronix', year: 2026 },
  otano: { name: 'Juan Ignacio Otaño', company: 'IntermediaIT', year: 2021 },
  curcio: { name: 'Sebastián Curcio', company: 'Banco Supervielle', year: 2019 },
};

export const home = {
  en: {
    description:
      "I lead the design team behind 25+ WhatsApp bots and AI agents at Auronix. Case studies, game UX analyses and games I've made.",
    tagline: 'Product Design Manager · Conversational AI & B2B SaaS',
    // Juanma leads the design team; developers on other teams build the bots and agents too.
    headline: 'I lead the design team behind 25+ WhatsApp bots and AI agents.',
    // Words between ** are the key facts, in the text color; the rest goes in the secondary color.
    intro:
      "I'm **Juan Manuel Gelay**, Product Design Manager at **Auronix**. I lead 6 product and conversational UX designers who work for enterprise brands in Mexico, and I moved the whole team to **AI-first work**, from design to building AI agents. I've led design teams **since 2021**.",
    seeMyWork: 'See my work',
    // The proof cards. In "2 → 7", the part before the arrow goes in the secondary color, and screen readers hear
    // `arrowWord` instead of the arrow.
    proofLabel: 'Results',
    arrowWord: 'to',
    proof: [
      { number: '2 → 7', label: 'people in the design team I built', context: 'Auronix · 2023 to 2026' },
      {
        number: '79%',
        label:
          'of 125K monthly collection conversations resolved by AI: the work of about 28 agents. Complex cases are handed off to them.',
        context: 'Mexican bank · H1 2026',
      },
      {
        number: '28% → 100%',
        label: 'of my team designing with AI or building AI agents, the goal I set for the year',
        context: 'Auronix · Dec 2025 to Oct 2026',
      },
    ],
    allCaseStudies: 'All case studies',
    readCaseStudy: 'Read the case study',
    leadTitle: 'How I lead',
    lead: [
      {
        title: 'A career framework with two tracks, 8 roles and 34 skills',
        text: 'Conversational UX and Product Design, with AI skills at every level and evidence-based promotion reviews twice a year.',
        meta: 'Auronix',
      },
      {
        title: 'Two design teams built from scratch',
        text: 'The team I lead today, and a team of designers and researchers at Wenance.',
        meta: 'Auronix, Wenance',
      },
      {
        title: 'Four design systems built from scratch',
        text: 'One used by front-end developers across Auronix, one for 5 countries and 8+ brands, one shared by every product area of a bank, and one for the apps and website of a Mexican fintech.',
        meta: 'Auronix, Wenance, Banco Supervielle, Kuspit',
      },
    ],
    recommendationsTitle: 'Recommendations',
    allRecommendations: 'All on LinkedIn',
    recommendationsNote: 'Translated from Spanish.',
    recommendations: [
      {
        ...people.alma,
        role: 'Talent Acquisition',
        quote:
          'Juan Manuel always had absolute clarity about what he was looking for, why he was looking for it and how each person who joined his team would impact the results.',
      },
      {
        ...people.otano,
        role: 'Customer Success Manager',
        quote:
          'He has the ability to communicate things very well, makes a difficult matter clear, and manages to spark learning in his colleagues.',
      },
      {
        ...people.curcio,
        role: 'Product Owner Manager',
        relationship: 'Direct manager',
        quote:
          "I had the chance to work with Juan on multiple projects where I saw him grow, adapt and add new skills. I wouldn't hesitate to bring him in again if the opportunity came up.",
      },
    ],
    allGames: 'All games',
    howItWorks: 'How it works',
    allWriting: 'All writing',
  },
  es: {
    description:
      'Lidero el equipo de diseño detrás de más de 25 bots de WhatsApp y agentes de IA en Auronix. Casos de estudio, análisis de UX de videojuegos y juegos que hice.',
    tagline: 'Product Design Manager · IA conversacional y SaaS B2B',
    headline: 'Lidero el equipo de diseño detrás de más de 25 bots de WhatsApp y agentes de IA.',
    intro:
      'Soy **Juan Manuel Gelay**, Product Design Manager en **Auronix**. Lidero a 6 diseñadores de producto y de UX conversacional que trabajan para grandes marcas de México, y llevé a todo el equipo a **trabajar AI-first**, del diseño al armado de agentes de IA. Dirijo equipos de diseño **desde 2021**.',
    seeMyWork: 'Ver mi trabajo',
    proofLabel: 'Resultados',
    arrowWord: 'a',
    proof: [
      { number: '2 → 7', label: 'personas en el equipo de diseño que armé', context: 'Auronix · 2023 a 2026' },
      {
        number: '79%',
        label:
          'de 125 mil conversaciones de cobranza por mes resueltas por IA: el trabajo de unos 28 agentes. Los casos complejos se derivan a ellos.',
        context: 'Banco mexicano · 1.er semestre de 2026',
      },
      {
        number: '28% → 100%',
        label: 'de mi equipo diseñando con IA o armando agentes de IA, el objetivo que me puse para el año',
        context: 'Auronix · dic. 2025 a oct. 2026',
      },
    ],
    allCaseStudies: 'Todos los casos',
    readCaseStudy: 'Leé el caso de estudio',
    leadTitle: 'Cómo lidero',
    lead: [
      {
        title: 'Un framework de carrera con dos caminos, 8 roles y 34 habilidades',
        text: 'UX conversacional y Diseño de producto, con habilidades de IA en cada nivel y revisiones de ascenso basadas en evidencia dos veces por año.',
        meta: 'Auronix',
      },
      {
        title: 'Dos equipos de diseño armados desde cero',
        text: 'El equipo que lidero hoy, y un equipo de diseñadores e investigadores en Wenance.',
        meta: 'Auronix, Wenance',
      },
      {
        title: 'Cuatro design systems hechos desde cero',
        text: 'Uno que usan los desarrolladores front-end de todo Auronix, uno para 5 países y más de 8 marcas, uno compartido por todas las áreas de producto de un banco y uno para las apps y el sitio web de una fintech mexicana.',
        meta: 'Auronix, Wenance, Banco Supervielle, Kuspit',
      },
    ],
    recommendationsTitle: 'Recomendaciones',
    allRecommendations: 'Todas en LinkedIn',
    // The originals are in Spanish, so there is no note.
    recommendationsNote: '',
    recommendations: [
      {
        ...people.alma,
        role: 'Talent Acquisition',
        quote:
          'Juan Manuel siempre tuvo claridad absoluta sobre lo que buscaba, por qué lo buscaba y cómo cada persona que ingresaba a su equipo iba a impactar en los resultados.',
      },
      {
        ...people.otano,
        role: 'Customer Success Manager',
        quote:
          'Posee la habilidad para comunicar muy bien las cosas, vuelve claro un asunto difícil, y logra estimular aprendizajes en sus colegas.',
      },
      {
        ...people.curcio,
        role: 'Product Owner Manager',
        relationship: 'Jefe directo',
        quote:
          'Tuve la oportunidad de trabajar con Juan en múltiples proyectos donde lo vi crecer, adaptarse y sumar nuevas habilidades. No dudaría en convocarlo nuevamente si se diera la oportunidad.',
      },
    ],
    allGames: 'Todos los juegos',
    howItWorks: 'Cómo funciona',
    allWriting: 'Todos los artículos',
  },
  pt: {
    description:
      'Lidero a equipe de design por trás de mais de 25 bots de WhatsApp e agentes de IA na Auronix. Estudos de caso, análises de UX de games e jogos que fiz.',
    tagline: 'Product Design Manager · IA conversacional e SaaS B2B',
    headline: 'Lidero a equipe de design por trás de mais de 25 bots de WhatsApp e agentes de IA.',
    intro:
      'Sou **Juan Manuel Gelay**, Product Design Manager na **Auronix**. Lidero 6 designers de produto e de UX conversacional que trabalham para grandes marcas do México, e levei toda a equipe a **trabalhar AI-first**, do design à criação de agentes de IA. Lidero equipes de design **desde 2021**.',
    seeMyWork: 'Ver meu trabalho',
    proofLabel: 'Resultados',
    arrowWord: 'para',
    proof: [
      { number: '2 → 7', label: 'pessoas na equipe de design que montei', context: 'Auronix · 2023 a 2026' },
      {
        number: '79%',
        label:
          'de 125 mil conversas de cobrança por mês resolvidas por IA: o trabalho de cerca de 28 agentes. Os casos complexos são transferidos para eles.',
        context: 'Banco mexicano · 1º semestre de 2026',
      },
      {
        number: '28% → 100%',
        label: 'da minha equipe projetando com IA ou criando agentes de IA, a meta que defini para o ano',
        context: 'Auronix · dez. 2025 a out. 2026',
      },
    ],
    allCaseStudies: 'Todos os estudos de caso',
    readCaseStudy: 'Leia o estudo de caso',
    leadTitle: 'Como lidero',
    lead: [
      {
        title: 'Um plano de carreira com duas trilhas, 8 papéis e 34 habilidades',
        text: 'UX conversacional e Design de produto, com habilidades de IA em todos os níveis e avaliações de promoção baseadas em evidências duas vezes por ano.',
        meta: 'Auronix',
      },
      {
        title: 'Duas equipes de design montadas do zero',
        text: 'A equipe que lidero hoje e uma equipe de designers e pesquisadores na Wenance.',
        meta: 'Auronix, Wenance',
      },
      {
        title: 'Quatro design systems criados do zero',
        text: 'Um usado pelos desenvolvedores front-end de toda a Auronix, um para 5 países e mais de 8 marcas, um compartilhado por todas as áreas de produto de um banco e um para os apps e o site de uma fintech mexicana.',
        meta: 'Auronix, Wenance, Banco Supervielle, Kuspit',
      },
    ],
    recommendationsTitle: 'Recomendações',
    allRecommendations: 'Todas no LinkedIn',
    recommendationsNote: 'Traduzidas do espanhol.',
    recommendations: [
      {
        ...people.alma,
        role: 'Talent Acquisition',
        quote:
          'Juan Manuel sempre teve clareza absoluta sobre o que buscava, por que buscava e como cada pessoa que entrava na sua equipe ia impactar os resultados.',
      },
      {
        ...people.otano,
        role: 'Customer Success Manager',
        quote:
          'Ele tem a habilidade de comunicar muito bem as coisas, torna claro um assunto difícil e consegue estimular aprendizados nos colegas.',
      },
      {
        ...people.curcio,
        role: 'Product Owner Manager',
        relationship: 'Gestor direto',
        quote:
          'Tive a oportunidade de trabalhar com o Juan em vários projetos, nos quais o vi crescer, se adaptar e somar novas habilidades. Não hesitaria em convocá-lo de novo se surgisse a oportunidade.',
      },
    ],
    allGames: 'Todos os jogos',
    howItWorks: 'Como funciona',
    allWriting: 'Todos os artigos',
  },
};

// LinkedIn's page with every recommendation.
export const recommendationsUrl = new URL('details/recommendations/', site.linkedin).href;
