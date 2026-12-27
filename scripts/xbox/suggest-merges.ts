/**
 * List titles that look like editions of the same game but are not grouped in
 * data/games-canonical.json. Nothing is changed: copy the IDs you agree with into that file.
 *
 *   npm run xbox:suggest
 */
import { readFileSync } from 'node:fs';
import { suggestMerges, type CanonicalGame, type Edition } from '../../src/lib/arcade.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));
const editions: Edition[] = read('data/generated/xbox.json').titles.map((title: any) => ({
  ...title,
  source: 'xbox',
  sourceId: title.titleId,
  platforms: title.devices,
}));
// Titles already hidden from the site are not worth grouping.
const hidden = new Set<string>(read('data/games-overrides.json').hidden);
const groups = suggestMerges(
  editions.filter((edition) => !hidden.has(`xbox:${edition.sourceId}`)),
  read('data/games-canonical.json') as CanonicalGame[],
);
for (const group of groups) {
  console.log(`\n${group[0].name}`);
  for (const edition of group) console.log(`  ${edition.sourceId.padEnd(11)} ${edition.name} [${edition.platforms.join('/') || 'no device'}]`);
}
console.log(`\n${groups.length} possible groups. None were merged.`);
