// Numbers, dates and the names of months and weekdays for the sketch of the bank's dashboard (PortalDashboard.astro and
// DashboardChart.astro), in each page's language: es-AR writes 24.180 and 9,2%, en-US 24,180 and 9.2%. Thousands are
// grouped from 1.000 in every language, as the Portal does, and the percent sign goes with no space, as in the case.

/** @typedef {'count' | 'percent' | 'money'} Format */

/** @param {string} locale */
export function dashboardFormat(locale) {
  const count = new Intl.NumberFormat(locale, { useGrouping: 'always', maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
  const month = (style) => new Intl.DateTimeFormat(locale, { month: style, timeZone: 'UTC' });
  const weekday = (style) => new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' });
  // January to June 2026, and Monday to Sunday (January 5, 2026 is a Monday). Short names drop their period (pt-BR
  // writes "jan."), so each fits under its column on a phone.
  const name = (format, style, date) => (style === 'short' ? format.format(date).replace(/\.$/, '') : format.format(date));
  const months = (style) => Array.from({ length: 6 }, (_, index) => name(month(style), style, Date.UTC(2026, index, 1)));
  const weekdays = (style) =>
    Array.from({ length: 7 }, (_, index) => name(weekday(style), style, Date.UTC(2026, 0, 5 + index)));

  return {
    /** The value as a tile or a label shows it, such as 24.180, 9,2% or $1.940.000. */
    value: (/** @type {number} */ value, /** @type {Format} */ format) =>
      format === 'percent' ? `${decimal.format(value)}%` : format === 'money' ? `$${count.format(value)}` : count.format(value),
    /** Short, over a column: 4.609, or $1,1 M for money. */
    short: (/** @type {number} */ value, /** @type {Format} */ format) =>
      format === 'money' ? `$${compact.format(value)}` : format === 'percent' ? `${decimal.format(value)}%` : count.format(value),
    date: (/** @type {string} */ iso) => date.format(new Date(iso)),
    dateTime: (/** @type {string} */ iso) => dateTime.format(new Date(iso)),
    months: { short: months('short'), long: months('long') },
    weekdays: { short: weekdays('short'), long: weekdays('long') },
  };
}
