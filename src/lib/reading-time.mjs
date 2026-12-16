// The minutes it takes to read the body of an MDX file, at 230 words a minute, without its imports, comments or tags.

/** @param {string} body */
export function readingMinutes(body) {
  const words = body
    .replace(/^import .*$/gm, ' ')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}
