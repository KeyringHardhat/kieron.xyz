/** A title exactly as one source reports it. Editions are never merged into each other. */
export interface Edition {
  source: 'xbox' | 'nintendo';
  sourceId: string;
  name: string;
  platforms: string[];
  image: string | null;
  /** ISO date (no time of day), or null when unknown. */
  lastPlayed: string | null;
  /** null means the source does not report it. It is never treated as zero. */
  minutesPlayed: number | null;
  /** True when the source only gives a lower bound (Nintendo shows "20 hr or more"). */
  minutesAreMinimum?: boolean;
  achievements: { earned: number; total: number } | null;
  gamerscore: { earned: number; total: number } | null;
  developer: string | null;
  publisher: string | null;
  genres: string[];
  releaseDate: string | null;
}

/** One game as a person thinks of it, grouping its editions. */
export interface Game {
  slug: string;
  name: string;
  editions: Edition[];
  platforms: string[];
  image: string | null;
  lastPlayed: string | null;
  /** Sum of the editions that report playtime. `complete` is false when any edition does not. */
  playtime: { minutes: number; known: number; complete: boolean };
  gamerscore: { earned: number; total: number } | null;
  rating: number | null;
}

/** Hand-written grouping: these source IDs are editions of one game. The only way games merge. */
export interface CanonicalGame {
  id: string;
  name: string;
  xbox?: string[];
  nintendo?: string[];
}

export interface Overrides {
  /** Source IDs ("xbox:123", "nintendo:abc") left off the site entirely. */
  hidden: string[];
  /** Personal rating out of 5, keyed by game slug. */
  ratings: Record<string, number>;
  hallOfFame: { game: string; note: string }[];
}

const PLATFORM_NAMES: Record<string, string> = {
  XboxSeries: 'Xbox Series X|S',
  XboxOne: 'Xbox One',
  Xbox360: 'Xbox 360',
  PC: 'PC (Xbox app)',
  Win32: 'PC',
  Mobile: 'Mobile',
};

export const platformName = (device: string) => PLATFORM_NAMES[device] ?? device;

/** Display form of a title: trademark symbols removed, spacing tidied. */
export function cleanName(name: string): string {
  return name
    .replace(/[®™©]/g, '')
    .replace(/\s+([:,.!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** The release year, or null when missing or a placeholder (Xbox uses dates such as 9998 for unreleased games). */
export function releaseYear(releaseDate: string | null, now = new Date()): number | null {
  if (!releaseDate) return null;
  const year = new Date(releaseDate).getFullYear();
  return Number.isFinite(year) && year >= 1970 && year <= now.getFullYear() ? year : null;
}

/** Games with reported playtime, longest first. */
export function mostPlayed(games: Game[], count: number): Game[] {
  return games
    .filter((game) => game.playtime.known > 0)
    .sort((a, b) => b.playtime.minutes - a.playtime.minutes)
    .slice(0, count);
}

export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    // Apostrophes vanish ("clancy's" -> "clancys"); everything else non-alphanumeric becomes a hyphen.
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const key = (edition: Pick<Edition, 'source' | 'sourceId'>) => `${edition.source}:${edition.sourceId}`;

function toGame(slug: string, name: string, editions: Edition[], rating: number | null): Game {
  // Most recently played edition first; it also supplies the cover.
  const sorted = [...editions].sort((a, b) => (b.lastPlayed ?? '').localeCompare(a.lastPlayed ?? ''));
  const timed = sorted.filter((edition) => edition.minutesPlayed !== null);
  const scored = sorted.filter((edition) => edition.gamerscore !== null);
  return {
    slug,
    name,
    editions: sorted,
    platforms: [...new Set(sorted.flatMap((edition) => edition.platforms))],
    image: sorted.find((edition) => edition.image)?.image ?? null,
    lastPlayed: sorted[0]?.lastPlayed ?? null,
    playtime: {
      minutes: timed.reduce((sum, edition) => sum + edition.minutesPlayed!, 0),
      known: timed.length,
      // Exact only when every edition reports playtime and none of the figures is a lower bound.
      complete: timed.length === sorted.length && !timed.some((edition) => edition.minutesAreMinimum),
    },
    gamerscore: scored.length
      ? {
          earned: scored.reduce((sum, edition) => sum + edition.gamerscore!.earned, 0),
          total: scored.reduce((sum, edition) => sum + edition.gamerscore!.total, 0),
        }
      : null,
    rating,
  };
}

/**
 * Group editions into games. Editions merge only where `canonical` lists their source IDs;
 * two titles that merely share a name stay separate and get distinct slugs.
 */
export function buildGames(editions: Edition[], canonical: CanonicalGame[], overrides: Overrides): Game[] {
  const hidden = new Set(overrides.hidden);
  const visible = editions.filter((edition) => !hidden.has(key(edition)));

  const owner = new Map<string, CanonicalGame>();
  for (const game of canonical) {
    for (const id of game.xbox ?? []) owner.set(`xbox:${id}`, game);
    for (const id of game.nintendo ?? []) owner.set(`nintendo:${id}`, game);
  }

  const grouped = new Map<string, Edition[]>();
  const single: Edition[] = [];
  for (const edition of visible) {
    const game = owner.get(key(edition));
    if (game) grouped.set(game.id, [...(grouped.get(game.id) ?? []), edition]);
    else single.push(edition);
  }

  const games: Game[] = [];
  const taken = new Set<string>();
  for (const game of canonical) {
    const members = grouped.get(game.id);
    if (!members) continue;
    taken.add(game.id);
    games.push(toGame(game.id, game.name, members, overrides.ratings[game.id] ?? null));
  }

  const nameCounts = new Map<string, number>();
  for (const edition of single) {
    const base = slugify(edition.name);
    nameCounts.set(base, (nameCounts.get(base) ?? 0) + 1);
  }
  for (const edition of single) {
    const base = slugify(edition.name) || edition.sourceId;
    // Unmerged titles with the same name, or a name already used, are told apart by source ID.
    const slug = nameCounts.get(base)! > 1 || taken.has(base) ? `${base}-${edition.sourceId}` : base;
    taken.add(slug);
    games.push(toGame(slug, edition.name, [edition], overrides.ratings[slug] ?? null));
  }

  return games.sort((a, b) => (b.lastPlayed ?? '').localeCompare(a.lastPlayed ?? '') || a.name.localeCompare(b.name));
}

/** Titles whose names look alike but are not grouped. For a person to review; never applied automatically. */
export function suggestMerges(editions: Edition[], canonical: CanonicalGame[]): Edition[][] {
  const mapped = new Set(canonical.flatMap((game) => [...(game.xbox ?? []).map((id) => `xbox:${id}`), ...(game.nintendo ?? []).map((id) => `nintendo:${id}`)]));
  const groups = new Map<string, Edition[]>();
  for (const edition of editions) {
    if (mapped.has(key(edition))) continue;
    const loose = slugify(edition.name)
      .split('-')
      .filter((word) => !['for', 'windows', 'xbox', 'one', '360', 'series', 'edition', 'pc', 'nintendo', 'switch', 'beta', 'the'].includes(word))
      .join('-');
    groups.set(loose, [...(groups.get(loose) ?? []), edition]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

export interface LibraryStats {
  games: number;
  editions: number;
  gamerscore: number;
  /** Hours across editions that report playtime. Always a lower bound when `editionsWithoutPlaytime` > 0. */
  knownHours: number;
  editionsWithoutPlaytime: number;
  byPlatform: { platform: string; games: number }[];
}

export function libraryStats(games: Game[]): LibraryStats {
  const editions = games.flatMap((game) => game.editions);
  const platforms = new Map<string, number>();
  for (const game of games) for (const platform of game.platforms) platforms.set(platform, (platforms.get(platform) ?? 0) + 1);
  return {
    games: games.length,
    editions: editions.length,
    gamerscore: editions.reduce((sum, edition) => sum + (edition.gamerscore?.earned ?? 0), 0),
    knownHours: Math.round(editions.reduce((sum, edition) => sum + (edition.minutesPlayed ?? 0), 0) / 60),
    editionsWithoutPlaytime: editions.filter((edition) => edition.minutesPlayed === null).length,
    byPlatform: [...platforms].map(([platform, count]) => ({ platform, games: count })).sort((a, b) => b.games - a.games),
  };
}

export function formatHours(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${hours < 10 ? hours.toFixed(1).replace(/\.0$/, '') : Math.round(hours).toLocaleString('en-GB')} hours`;
}

/** Ask the Microsoft image service for a small version. Covers stored with the site are returned unchanged. */
export function cover(url: string | null, size: number): string | null {
  if (!url) return null;
  if (/^https:\/\/store-images\.(s-)?microsoft\.com\//.test(url)) return `${url}?w=${size}&h=${size}&q=80`;
  return url;
}
