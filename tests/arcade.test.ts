import { describe, expect, it } from 'vitest';
import { buildGames, cleanName, formatHours, libraryStats, mostPlayed, releaseYear, slugify, suggestMerges, type Edition, type Overrides } from '../src/lib/arcade';

const edition = (sourceId: string, name: string, extra: Partial<Edition> = {}): Edition => ({
  source: 'xbox',
  sourceId,
  name,
  platforms: ['Xbox One'],
  image: null,
  lastPlayed: null,
  minutesPlayed: null,
  achievements: null,
  gamerscore: null,
  developer: null,
  publisher: null,
  genres: [],
  releaseDate: null,
  ...extra,
});

const none: Overrides = { hidden: [], ratings: {}, hallOfFame: [] };

const editions = [
  edition('1', 'Minecraft', { minutesPlayed: 600, lastPlayed: '2026-06-05', gamerscore: { earned: 100, total: 1000 } }),
  edition('2', 'Minecraft: Xbox 360 Edition', { platforms: ['Xbox 360'], lastPlayed: '2014-01-01' }),
  edition('3', 'Minecraft for Nintendo Switch', { platforms: ['Nintendo Switch'], minutesPlayed: 120, lastPlayed: '2026-08-30' }),
  edition('4', 'Portal 2', { minutesPlayed: 90 }),
  edition('5', 'Portal 2', { platforms: ['PC'] }),
  edition('6', 'Halo 3'),
];
const canonical = [{ id: 'minecraft', name: 'Minecraft', xbox: ['1', '2', '3'] }];

describe('buildGames', () => {
  const games = buildGames(editions, canonical, none);
  const minecraft = games.find((game) => game.slug === 'minecraft')!;

  it('merges only what the canonical file lists, keeping each edition', () => {
    expect(minecraft.editions.map((e) => e.sourceId)).toEqual(['3', '1', '2']);
    expect(minecraft.platforms).toEqual(['Nintendo Switch', 'Xbox One', 'Xbox 360']);
    expect(minecraft.lastPlayed).toBe('2026-08-30');
  });

  it('sums known playtime and marks the total incomplete when an edition has none', () => {
    expect(minecraft.playtime).toEqual({ minutes: 720, known: 2, complete: false });
  });

  it('treats a lower-bound figure as incomplete even when every edition reports time', () => {
    const [game] = buildGames([edition('9', 'Animal Crossing', { minutesPlayed: 600, minutesAreMinimum: true })], [], none);
    expect(game.playtime).toEqual({ minutes: 600, known: 1, complete: false });
  });

  it('never merges titles that only share a name', () => {
    const portals = games.filter((game) => game.name === 'Portal 2');
    expect(portals).toHaveLength(2);
    expect(portals.map((game) => game.slug).sort()).toEqual(['portal-2-4', 'portal-2-5']);
  });

  it('keeps unknown playtime unknown', () => {
    const halo = games.find((game) => game.slug === 'halo-3')!;
    expect(halo.playtime).toEqual({ minutes: 0, known: 0, complete: false });
    expect(halo.gamerscore).toBeNull();
  });

  it('gives every game a unique slug', () => {
    expect(new Set(games.map((game) => game.slug)).size).toBe(games.length);
  });

  it('drops hidden editions', () => {
    const hidden = buildGames(editions, canonical, { ...none, hidden: ['xbox:6'] });
    expect(hidden.some((game) => game.name === 'Halo 3')).toBe(false);
  });
});

describe('stats and helpers', () => {
  it('reports a lower-bound hour total with the number of editions missing playtime', () => {
    const stats = libraryStats(buildGames(editions, canonical, none));
    expect(stats.games).toBe(4);
    expect(stats.editions).toBe(6);
    expect(stats.knownHours).toBe(14);
    expect(stats.editionsWithoutPlaytime).toBe(3);
    expect(stats.gamerscore).toBe(100);
  });

  it('suggests look-alikes without touching mapped ones', () => {
    const groups = suggestMerges(editions, canonical);
    expect(groups).toHaveLength(1);
    expect(groups[0].map((e) => e.sourceId)).toEqual(['4', '5']);
  });

  it('cleans trademark symbols from names', () => {
    expect(cleanName('Overwatch®')).toBe('Overwatch');
    expect(cleanName('STAR WARS™ Battlefront™ II')).toBe('STAR WARS Battlefront II');
    expect(cleanName('Call of Duty®: WWII')).toBe('Call of Duty: WWII');
  });

  it('ignores placeholder and missing release years', () => {
    const now = new Date('2026-12-27');
    expect(releaseYear('9998-12-31T00:00:00Z', now)).toBeNull();
    expect(releaseYear(null, now)).toBeNull();
    expect(releaseYear('2013-11-22T00:00:00Z', now)).toBe(2013);
  });

  it('ranks most played by known minutes and skips games with none', () => {
    const top = mostPlayed(buildGames(editions, canonical, none), 5);
    expect(top.map((game) => game.slug)).toEqual(['minecraft', 'portal-2-4']);
  });

  it('formats', () => {
    expect(slugify('Viva Piñata: Trouble in Paradise')).toBe('viva-pinata-trouble-in-paradise');
    expect(slugify("Tom Clancy’s The Division")).toBe('tom-clancys-the-division');
    expect(formatHours(45)).toBe('45 min');
    expect(formatHours(90)).toBe('1.5 hours');
    expect(formatHours(22215)).toBe('370 hours');
  });
});
