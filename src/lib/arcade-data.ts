import xbox from '../../data/generated/xbox.json';
import status from '../../data/generated/sync-status.json';
import nintendo from '../../data/nintendo.json';
import canonical from '../../data/games-canonical.json';
import overrides from '../../data/games-overrides.json';
import { buildGames, cleanName, libraryStats, platformName, type CanonicalGame, type Edition, type Overrides } from './arcade';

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

interface NintendoEntry {
  id: string;
  name: string;
  platform: string;
  lastPlayed?: string;
  minutesPlayed?: number;
  image?: string;
}

const nintendoEditions: Edition[] = (nintendo as NintendoEntry[]).map((entry) => ({
  source: 'nintendo',
  sourceId: entry.id,
  name: entry.name,
  platforms: [entry.platform],
  image: entry.image ?? null,
  lastPlayed: entry.lastPlayed ?? null,
  minutesPlayed: entry.minutesPlayed ?? null,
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
