/**
 * Look up every set in data/collection.json in Rebrickable's public catalogue download and
 * write their details to data/generated/lego-catalogue.json.
 *
 *   npm run lego:catalogue
 *
 * The catalogue files are free to download and need no account. If a download fails the
 * script exits non-zero and leaves the existing file alone. Set numbers that are not in the
 * catalogue are reported and simply left out, so the page shows them as unknown.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const ROOT = new URL('../../', import.meta.url);
const OUTPUT = new URL('data/generated/lego-catalogue.json', ROOT);
const DOWNLOADS = 'https://cdn.rebrickable.com/media/downloads';

/** Parse CSV with quoted fields, into objects keyed by the header row. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') field += char;
  }
  if (field !== '' || row.length) rows.push([...row, field]);
  const [header, ...body] = rows;
  return body.filter((cells) => cells.length === header.length).map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i]])));
}

async function download(name: string): Promise<Record<string, string>[]> {
  const response = await fetch(`${DOWNLOADS}/${name}.csv.gz`);
  if (!response.ok) throw new Error(`Could not download ${name}.csv.gz: HTTP ${response.status}`);
  return parseCsv(gunzipSync(Buffer.from(await response.arrayBuffer())).toString('utf8'));
}

if (import.meta.main) {
  const collection = JSON.parse(readFileSync(new URL('data/collection.json', ROOT), 'utf8'));
  // While the real collection is empty the page shows example sets, so look those up too.
  const example = JSON.parse(readFileSync(new URL('data/provisional/lego-example.json', ROOT), 'utf8'));
  const wanted = new Set<string>(
    [...(collection.owned ?? []), ...(collection.wishlist ?? []), ...(collection.owned?.length ? [] : example.owned)].map((item: { set: string }) => String(item.set)),
  );

  const [sets, themes] = await Promise.all([download('sets'), download('themes')]);
  const themeById = new Map(themes.map((theme) => [theme.id, theme]));
  const themeName = (id: string): string => {
    // Use the top-level theme ("Star Wars"), not the sub-theme ("Ultimate Collector Series").
    let theme = themeById.get(id);
    while (theme?.parent_id && themeById.has(theme.parent_id)) theme = themeById.get(theme.parent_id);
    return theme?.name ?? 'Unknown';
  };
  const bySetNumber = new Map(sets.map((set) => [set.set_num, set]));

  const found: Record<string, { name: string; theme: string; year: number; pieces: number; image: string | null }> = {};
  const missing: string[] = [];
  for (const number of [...wanted].sort()) {
    // Rebrickable numbers carry a version suffix; "10497" means "10497-1".
    const set = bySetNumber.get(number.includes('-') ? number : `${number}-1`);
    if (!set) {
      missing.push(number);
      continue;
    }
    found[number] = {
      name: set.name,
      theme: themeName(set.theme_id),
      year: Number(set.year),
      pieces: Number(set.num_parts),
      image: set.img_url || null,
    };
  }

  const previous = existsSync(OUTPUT) ? JSON.parse(readFileSync(OUTPUT, 'utf8')) : null;
  if (previous && JSON.stringify(previous.sets) === JSON.stringify(found)) {
    console.log(`No changes: ${Object.keys(found).length} sets.`);
  } else {
    mkdirSync(new URL('.', OUTPUT), { recursive: true });
    writeFileSync(OUTPUT, JSON.stringify({ fetchedAt: new Date().toISOString().slice(0, 10), source: 'Rebrickable', sets: found }, null, 1) + '\n');
    console.log(`Wrote ${Object.keys(found).length} sets to data/generated/lego-catalogue.json.`);
  }
  if (missing.length) console.log(`Not in the catalogue (check the numbers): ${missing.join(', ')}`);
}
