import { describe, expect, it } from 'vitest';
import { collectionStats, formatWait, joinCollection, monthsSince, oldestWaiting, type Catalogue, type OwnedSet } from '../src/lib/lego';

const catalogue: Catalogue = {
  A: { name: 'A', theme: 'T', year: 2020, pieces: 100 },
  B: { name: 'B', theme: 'T', year: 2021, pieces: 250 },
  C: { name: 'C', theme: 'T', year: 2022, pieces: 1000 },
  D: { name: 'D', theme: 'T', year: 2023, pieces: 40 },
};

const owned: OwnedSet[] = [
  { set: 'A', status: 'built', quantity: 2 },
  { set: 'B', status: 'sealed', purchased: '2024-03-10' },
  { set: 'C', status: 'in_progress' },
  { set: 'D', status: 'opened', quantity: 3, purchased: '2022-01-05' },
];

describe('collectionStats', () => {
  const stats = collectionStats(joinCollection(owned, catalogue));

  it('counts sets by quantity', () => {
    expect(stats.sets).toBe(7);
    expect(stats.distinctSets).toBe(4);
    expect(stats.builtSets).toBe(2);
    expect(stats.unbuiltSets).toBe(4);
    expect(stats.inProgressSets).toBe(1);
  });

  it('multiplies pieces by quantity and keeps in-progress separate', () => {
    expect(stats.piecesBuilt).toBe(200);
    expect(stats.piecesUnbuilt).toBe(250 + 120);
    expect(stats.piecesInProgress).toBe(1000);
    expect(stats.pieces).toBe(1570);
  });

  it('reports an unknown total when a set has no catalogue record', () => {
    const partial = collectionStats(joinCollection([...owned, { set: 'Z', status: 'built' }], catalogue));
    expect(partial.pieces).toBeNull();
    expect(partial.missingCatalogue).toEqual(['Z']);
  });
});

describe('waiting', () => {
  it('finds the oldest dated cupboard set', () => {
    expect(oldestWaiting(joinCollection(owned, catalogue))?.set).toBe('D');
  });

  it('counts whole months', () => {
    expect(monthsSince('2024-03-10', new Date('2026-12-01'))).toBe(32);
    expect(monthsSince('2026-11-30', new Date('2026-12-01'))).toBe(0);
  });

  it('formats waits', () => {
    expect(formatWait(0)).toBe('under a month');
    expect(formatWait(32)).toBe('2 years, 8 months');
    expect(formatWait(12)).toBe('1 year');
  });
});
