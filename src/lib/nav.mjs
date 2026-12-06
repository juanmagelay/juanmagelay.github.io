// The site's destinations and where each one shows: the header menu from 1024px, and below it the tab bar and
// the menu sheet. One list for the three, so a new section is added once and shows everywhere. Issue #24.
import { langFromPath, localizePath, ui } from '../i18n.mjs';

/** @typedef {'header' | 'tab-bar' | 'menu-sheet'} NavPlace */

/**
 * `label` and `tabLabel` are keys of `ui` in src/i18n.mjs; the tab bar uses `tabLabel` when there is one.
 * `icon` is a file name in src/assets/icons/. A `section` item is also current on the pages inside it, such as a
 * post in Writing. Add About here once that page exists.
 * The header lists its items in this order, and so do the tab bar and the menu sheet. Case studies go first in the
 * header: they are the portfolio's main work (#21).
 * The tab bar holds up to four destinations plus Menu: Apple's Human Interface Guidelines allow five tabs. A
 * destination that does not fit goes to the menu sheet.
 */
export const NAV = [
  { key: 'home', path: '/', label: 'navHome', icon: 'home', event: 'nav-home', places: ['tab-bar'] },
  {
    key: 'case-studies',
    path: '/case-studies/',
    label: 'navCaseStudies',
    tabLabel: 'tabCaseStudies',
    icon: 'work',
    event: 'nav-case-studies',
    section: true,
    places: ['header', 'tab-bar'],
  },
  { key: 'writing', path: '/writing/', label: 'navWriting', icon: 'article', event: 'nav-writing', section: true, places: ['header', 'tab-bar'] },
  { key: 'games', path: '/games/', label: 'navGames', icon: 'sports_esports', event: 'nav-games', section: true, places: ['header', 'tab-bar'] },
  { key: 'contact', hash: '#contact', label: 'navContact', icon: 'mail', event: 'nav-contact', places: ['header', 'menu-sheet'] },
];

/** The most destinations the tab bar holds, Menu apart. */
export const TAB_BAR_MAX = 4;

/**
 * The items of one place for a page, in the page's language.
 * `current` is "page" on the item's own page and "true" on a page inside its section, for aria-current.
 * @param {NavPlace} place
 * @param {string} pathname
 */
export function navFor(place, pathname) {
  const lang = langFromPath(pathname);
  const copy = ui[lang];
  return NAV.filter((item) => item.places.includes(place)).map((item) => {
    const href = item.hash ?? localizePath(item.path, lang);
    return {
      key: item.key,
      href,
      label: copy[(place === 'tab-bar' && item.tabLabel) || item.label],
      icon: item.icon,
      event: item.event,
      current: currentState(item, href, pathname),
    };
  });
}

/**
 * @param {{ hash?: string, section?: boolean }} item
 * @param {string} href
 * @param {string} pathname
 * @returns {'page' | 'true' | undefined}
 */
function currentState(item, href, pathname) {
  if (item.hash) return undefined;
  if (href === pathname) return 'page';
  if (item.section && pathname.startsWith(href)) return 'true';
  return undefined;
}
