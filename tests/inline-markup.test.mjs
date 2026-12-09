// Checks src/lib/inline-markup.mjs: bold and italics in a value of a case's "At a glance". Runs without a build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inlineRuns } from '../src/lib/inline-markup.mjs';

test('plain text stays one run', () => {
  assert.deepEqual(inlineRuns('March 2023 to December 2026.'), [{ type: 'text', text: 'March 2023 to December 2026.' }]);
});

test('**bold** and *italic* become their own runs, and the spaces around them stay', () => {
  assert.deepEqual(inlineRuns('Clients had **no metrics** and no *self-service*.'), [
    { type: 'text', text: 'Clients had ' },
    { type: 'strong', text: 'no metrics' },
    { type: 'text', text: ' and no ' },
    { type: 'em', text: 'self-service' },
    { type: 'text', text: '.' },
  ]);
});

test('a run can open or close the text', () => {
  assert.deepEqual(inlineRuns('**Let tickets set the roadmap.** Then build.'), [
    { type: 'strong', text: 'Let tickets set the roadmap.' },
    { type: 'text', text: ' Then build.' },
  ]);
});

test('HTML in a value stays text, so it is never rendered as markup', () => {
  assert.deepEqual(inlineRuns('<b>x</b>'), [{ type: 'text', text: '<b>x</b>' }]);
});
