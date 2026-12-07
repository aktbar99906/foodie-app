import type { Rating } from '../data/sample';

export type TasteTwin = {
  userId: string;
  similarity: number; // 0 to 100
  shared: number; // places we both rated
  picks: { placeId: string; score: number }[]; // their high scores I have not rated yet
};

// Minimum places in common before we call someone a taste twin.
export const MIN_SHARED = 2;

// Compares my scores with each user's scores on the places we both rated.
// Same score everywhere = 100%. Every point of difference (on a 1-10 scale) lowers it.
// Phase 2: this runs on the server over all users, not only sample data.
export function tasteTwins(ratings: Rating[], me: string): TasteTwin[] {
  const mine = new Map(ratings.filter((r) => r.userId === me).map((r) => [r.placeId, r.score]));
  const byUser = new Map<string, Rating[]>();
  for (const r of ratings) {
    if (r.userId === me) continue;
    byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r]);
  }
  const twins: TasteTwin[] = [];
  for (const [userId, theirs] of byUser) {
    const common = theirs.filter((r) => mine.has(r.placeId));
    if (common.length < MIN_SHARED) continue;
    const diff = common.reduce((sum, r) => sum + Math.abs(r.score - mine.get(r.placeId)!), 0) / common.length;
    const similarity = Math.round(100 * (1 - diff / 9));
    const picks = theirs
      .filter((r) => !mine.has(r.placeId) && r.score >= 8)
      .sort((a, b) => b.score - a.score)
      .map((r) => ({ placeId: r.placeId, score: r.score }));
    twins.push({ userId, similarity, shared: common.length, picks });
  }
  return twins.sort((a, b) => b.similarity - a.similarity || b.shared - a.shared);
}
