import xbox from '../../data/generated/xbox.json';
import status from '../../data/generated/sync-status.json';
import nintendo from '../../data/nintendo.json';
import canonical from '../../data/games-canonical.json';
import overrides from '../../data/games-overrides.json';
import { buildGames, cleanName, libraryStats, platformName, slugify, type CanonicalGame, type Edition, type Overrides } from './arcade';

const xboxEditions: Edition[] = xbox.titles.map((title) => ({
  source: 'xbox',
  sourceId: title.titleId,
  name: cleanName(title.name),
  platforms: title.devices.map(platformName),
  image: title.image,
  lastPlayed: title.lastPlayed,
  minutesPlayed: title.minutesPlayed,
  achievements: title.achievements,
  gamerscore: title.gamerscore,
  developer: title.developer,
  publisher: title.publisher,
  genres: title.genres,
  releaseDate: title.releaseDate,
}));

/** One hand-entered game in data/nintendo.json. Only `name` is required. */
interface NintendoEntry {
  name: string;
  /** Defaults to a slug of the name. Set it only if two entries share a name. */
  id?: string;
  /** "Nintendo Switch" (the default) or "Nintendo Switch 2". */
  platform?: string;
  /** Total hours, as shown on the console or in the Nintendo Store app. Leave out if unknown. */
  hours?: number;
  /** YYYY-MM-DD. Leave out if unknown. */
  lastPlayed?: string;
  /** Path to a cover under public/, such as "/covers/nintendo/zelda.jpg". */
  image?: string;
}

const nintendoEditions: Edition[] = (nintendo as NintendoEntry[]).map((entry) => ({
  source: 'nintendo',
  sourceId: entry.id ?? slugify(entry.name),
  name: entry.name,
  platforms: [entry.platform ?? 'Nintendo Switch'],
  image: entry.image ?? null,
  lastPlayed: entry.lastPlayed ?? null,
  minutesPlayed: entry.hours === undefined ? null : Math.round(entry.hours * 60),
  // Nintendo only ever reports "N hr or more".
  minutesAreMinimum: entry.hours !== undefined,
  achievements: null,
  gamerscore: null,
  developer: null,
  publisher: null,
  genres: [],
  releaseDate: null,
}));

export const editions = [...xboxEditions, ...nintendoEditions];
export const games = buildGames(editions, canonical as CanonicalGame[], overrides as Overrides);
export const stats = libraryStats(games);
export const hallOfFame = (overrides as Overrides).hallOfFame
  .map((entry) => ({ ...entry, entry: games.find((game) => game.slug === entry.game) }))
  .filter((entry) => entry.entry);
export const syncedAt = xbox.syncedAt;
export const gamertag = xbox.gamertag;
/** Set by the sync workflow when Xbox Live could not be reached; the data shown is then the last good copy. */
export const xboxSyncFailing = status.xbox.ok === false ? status.xbox.since : null;
