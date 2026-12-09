// Splits a short text from frontmatter, such as a value of a case's "At a glance", into plain, bold and italic runs:
// **bold** and *italic*, as in the MDX body. Nothing else is read and no HTML gets through: each run is rendered as
// text inside <strong>, <em> or nothing (SpecList.astro with `inline`).
const PATTERN = /\*\*(.+?)\*\*|\*(.+?)\*/g;

export function inlineRuns(text) {
  const runs = [];
  let last = 0;
  for (const match of text.matchAll(PATTERN)) {
    if (match.index > last) runs.push({ type: 'text', text: text.slice(last, match.index) });
    runs.push(match[1] !== undefined ? { type: 'strong', text: match[1] } : { type: 'em', text: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) runs.push({ type: 'text', text: text.slice(last) });
  return runs;
}
