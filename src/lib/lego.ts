export type BuildStatus = 'sealed' | 'opened' | 'in_progress' | 'built';

/** What Kieron owns. Prices are deliberately not part of this record. */
export interface OwnedSet {
  set: string;
  quantity?: number;
  status: BuildStatus;
  purchased?: string;
  built?: string;
  favourite?: boolean;
  notes?: string;
}

/** Catalogue facts about a set, independent of ownership. */
export interface CatalogueSet {
  name: string;
  theme: string;
  year: number;
  pieces: number;
  image?: string | null;
}

/** data/collection.json: what Kieron owns and what he wants. */
export interface Collection {
  owned: OwnedSet[];
  wishlist: { set: string; notes?: string }[];
}

export type Catalogue = Record<string, CatalogueSet>;

export interface CollectionEntry extends OwnedSet {
  quantity: number;
  catalogue?: CatalogueSet;
}

export interface CollectionStats {
  sets: number;
  distinctSets: number;
  /** null when any owned set has no known piece count. */
  pieces: number | null;
  piecesBuilt: number;
  piecesUnbuilt: number;
  piecesInProgress: number;
  builtSets: number;
  unbuiltSets: number;
  inProgressSets: number;
  /** Set numbers with no catalogue record, so their pieces are missing from the counts. */
  missingCatalogue: string[];
}

export const inCupboard = (status: BuildStatus) => status === 'sealed' || status === 'opened';

export function joinCollection(owned: OwnedSet[], catalogue: Catalogue): CollectionEntry[] {
  return owned.map((item) => ({ ...item, quantity: item.quantity ?? 1, catalogue: catalogue[item.set] }));
}

export function collectionStats(entries: CollectionEntry[]): CollectionStats {
  const stats: CollectionStats = {
    sets: 0,
    distinctSets: entries.length,
    pieces: 0,
    piecesBuilt: 0,
    piecesUnbuilt: 0,
    piecesInProgress: 0,
    builtSets: 0,
    unbuiltSets: 0,
    inProgressSets: 0,
    missingCatalogue: [],
  };
  for (const entry of entries) {
    const pieces = (entry.catalogue?.pieces ?? 0) * entry.quantity;
    if (!entry.catalogue) stats.missingCatalogue.push(entry.set);
    stats.sets += entry.quantity;
    if (entry.status === 'built') {
      stats.builtSets += entry.quantity;
      stats.piecesBuilt += pieces;
    } else if (entry.status === 'in_progress') {
      // Kept apart: an unfinished set is neither built nor backlog.
      stats.inProgressSets += entry.quantity;
      stats.piecesInProgress += pieces;
    } else {
      stats.unbuiltSets += entry.quantity;
      stats.piecesUnbuilt += pieces;
    }
  }
  stats.pieces = stats.missingCatalogue.length
    ? null
    : stats.piecesBuilt + stats.piecesUnbuilt + stats.piecesInProgress;
  return stats;
}

/** The cupboard entry that has waited longest, among those with a purchase date. */
export function oldestWaiting(entries: CollectionEntry[]): CollectionEntry | undefined {
  return entries
    .filter((entry) => inCupboard(entry.status) && entry.purchased)
    .sort((a, b) => a.purchased!.localeCompare(b.purchased!))[0];
}

/** Whole months between an ISO date and now. */
export function monthsSince(isoDate: string, now = new Date()): number {
  const then = new Date(isoDate);
  const months = (now.getFullYear() - then.getFullYear()) * 12 + now.getMonth() - then.getMonth();
  return Math.max(0, now.getDate() < then.getDate() ? months - 1 : months);
}

export function formatWait(months: number): string {
  if (months < 1) return 'under a month';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years) parts.push(`${years} year${years === 1 ? '' : 's'}`);
  if (rest) parts.push(`${rest} month${rest === 1 ? '' : 's'}`);
  return parts.join(', ');
}
