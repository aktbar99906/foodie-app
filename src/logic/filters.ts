import type { Rating } from '../data/sample';

// Needs filters on the map and Explore. A place gets a tag when most of the people
// who answered that question in their rating said yes.
export type Need = 'kids' | 'parking' | 'vegan' | 'glutenFree';

export const NEEDS: { id: Need; label: string }[] = [
  { id: 'kids', label: 'Child-friendly' },
  { id: 'parking', label: 'Parking' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'glutenFree', label: 'Gluten-free' },
];

function answer(r: Rating, need: Need): boolean | undefined {
  const d = r.details;
  if (!d) return undefined;
  if (need === 'kids') return d.playground;
  if (need === 'parking') return d.parking;
  if (need === 'vegan') return d.vegan;
  return d.glutenFree;
}

// placeId -> the needs it meets
export function placeNeeds(ratings: Rating[]): Map<string, Set<Need>> {
  const counts = new Map<string, Record<Need, { yes: number; total: number }>>();
  for (const r of ratings) {
    const cur =
      counts.get(r.placeId) ??
      ({ kids: { yes: 0, total: 0 }, parking: { yes: 0, total: 0 }, vegan: { yes: 0, total: 0 }, glutenFree: { yes: 0, total: 0 } } as Record<
        Need,
        { yes: number; total: number }
      >);
    for (const { id } of NEEDS) {
      const a = answer(r, id);
      if (a === undefined) continue;
      cur[id].total += 1;
      if (a) cur[id].yes += 1;
    }
    counts.set(r.placeId, cur);
  }
  const out = new Map<string, Set<Need>>();
  for (const [placeId, c] of counts) {
    const set = new Set<Need>();
    for (const { id } of NEEDS) if (c[id].total > 0 && c[id].yes * 2 >= c[id].total) set.add(id);
    out.set(placeId, set);
  }
  return out;
}

export function meetsAll(needsByPlace: Map<string, Set<Need>>, placeId: string, wanted: Need[]) {
  if (wanted.length === 0) return true;
  const has = needsByPlace.get(placeId);
  return !!has && wanted.every((n) => has.has(n));
}
