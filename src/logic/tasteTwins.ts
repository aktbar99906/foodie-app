import type { Place, Rating } from '../data/sample';
import { SurveyAnswers, surveySimilarity } from '../survey/questions';

// Taste twins: people whose taste is closest to mine.
//
// The match is a weighted mix of four signals, each from 0 to 1:
//   1. Score agreement (50%): on the places we both rated, do we like and dislike the same
//      ones? Each person's scores are first centred on their own average, so a strict rater
//      who gives 6s and a generous one who gives 9s still match if they rank places alike.
//      Location and value-for-money answers count too, when both of us gave them.
//   2. Cuisine taste (25%): over all our ratings, do we like the same kinds of food?
//      Cosine similarity of "how much above my own average I score each cuisine".
//   3. Price range (15%): the price level of the places each of us scores highly.
//   4. Needs (10%): vegan, gluten-free, child-friendly and parking among the places we like.
// When both people filled in enough of the taste survey, it joins as a fifth signal (25%):
// cuisines loved or avoided, spice, sweet tooth, adventurousness, this-or-that picks, diet,
// budget and vibe. The other weights then become 40 / 15 / 10 / 10.
// Confidence: with few places in common the match is pulled towards 50%, so two lucky
// overlaps do not beat a long, consistent history (shrinkage: n / (n + 3)).
// Phase 2: this runs on the server over all users, not only sample data.

export type TwinReason = { kind: 'agree' | 'cuisine' | 'price' | 'needs' | 'survey'; text: string };

export type TasteTwin = {
  userId: string;
  similarity: number; // 0 to 100, after confidence
  confidence: 'low' | 'medium' | 'high';
  shared: number; // places we both rated
  parts: { agreement: number; cuisine: number; price: number; needs: number; survey?: number }; // 0 to 100 each
  reasons: TwinReason[]; // why we match, best first
  picks: { placeId: string; score: number }[]; // their favourites I have not rated yet
};

// Minimum places in common before we call someone a taste twin.
export const MIN_SHARED = 2;

const WEIGHTS = { agreement: 0.5, cuisine: 0.25, price: 0.15, needs: 0.1, survey: 0 };
const WEIGHTS_WITH_SURVEY = { agreement: 0.4, cuisine: 0.15, price: 0.1, needs: 0.1, survey: 0.25 };
const MIN_SURVEY_ANSWERS = 8; // answers in common before the survey counts
const SHRINK = 3; // places in common needed for half confidence

type Profile = {
  ratings: Rating[];
  mean: number;
  byPlace: Map<string, Rating>;
  cuisine: Map<string, number>; // cuisine -> average centred score
  price?: number; // average price level of places scored at or above their own average
  needs: Record<'vegan' | 'glutenFree' | 'playground' | 'parking', number>; // share of liked places
};

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function profile(ratings: Rating[], places: Map<string, Place>): Profile {
  const mean = avg(ratings.map((r) => r.score));
  const sums = new Map<string, number[]>();
  for (const r of ratings) {
    const c = places.get(r.placeId)?.cuisine;
    if (c) sums.set(c, [...(sums.get(c) ?? []), r.score - mean]);
  }
  const liked = ratings.filter((r) => r.score >= mean);
  const withDetails = liked.filter((r) => r.details);
  const share = (f: (r: Rating) => boolean | undefined) =>
    withDetails.length ? withDetails.filter((r) => f(r) === true).length / withDetails.length : 0;
  return {
    ratings,
    mean,
    byPlace: new Map(ratings.map((r) => [r.placeId, r])),
    cuisine: new Map([...sums].map(([c, xs]) => [c, avg(xs)])),
    price: withDetails.length ? avg(withDetails.map((r) => r.details!.priceLevel)) : undefined,
    needs: {
      vegan: share((r) => r.details?.vegan),
      glutenFree: share((r) => r.details?.glutenFree),
      playground: share((r) => r.details?.playground),
      parking: share((r) => r.details?.parking),
    },
  };
}

// 1 when both rank the shared places alike, 0 when opposite.
function agreement(a: Profile, b: Profile, shared: string[]) {
  const diffs = shared.map((id) => {
    const x = a.byPlace.get(id)!;
    const y = b.byPlace.get(id)!;
    const overall = Math.abs(x.score - a.mean - (y.score - b.mean));
    if (!x.details || !y.details) return overall;
    const loc = Math.abs(x.details.location - y.details.location);
    const val = Math.abs(x.details.value - y.details.value);
    return 0.6 * overall + 0.2 * loc + 0.2 * val;
  });
  // A gap of 4 points or more on a 1-10 scale counts as full disagreement.
  return Math.max(0, 1 - avg(diffs) / 4);
}

function cuisineMatch(a: Profile, b: Profile) {
  const keys = new Set([...a.cuisine.keys(), ...b.cuisine.keys()]);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const k of keys) {
    // +0.5 so a cuisine someone rates at their average still counts as a mild like.
    const x = a.cuisine.has(k) ? a.cuisine.get(k)! + 0.5 : 0;
    const y = b.cuisine.has(k) ? b.cuisine.get(k)! + 0.5 : 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  if (!na || !nb) return 0.5;
  return (dot / Math.sqrt(na * nb) + 1) / 2; // cosine -1..1 -> 0..1
}

function priceMatch(a: Profile, b: Profile) {
  if (a.price == null || b.price == null) return 0.5;
  return 1 - Math.abs(a.price - b.price) / 2;
}

function needsMatch(a: Profile, b: Profile) {
  const keys = Object.keys(a.needs) as (keyof Profile['needs'])[];
  return 1 - avg(keys.map((k) => Math.abs(a.needs[k] - b.needs[k])));
}

const NEED_LABEL = { vegan: 'vegan-friendly', glutenFree: 'gluten-free', playground: 'child-friendly', parking: 'parking' };
const PRICE_LABEL = ['budget', 'mid-range', 'upscale'];

export function tasteTwins(
  ratings: Rating[],
  me: string,
  placeList: Place[],
  surveys: Record<string, SurveyAnswers> = {},
): TasteTwin[] {
  const places = new Map(placeList.map((p) => [p.id, p]));
  const name = (id: string) => places.get(id)?.name ?? 'a place';
  const byUser = new Map<string, Rating[]>();
  for (const r of ratings) byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r]);
  const mine = byUser.get(me);
  if (!mine) return [];
  const a = profile(mine, places);

  const twins: TasteTwin[] = [];
  for (const [userId, theirs] of byUser) {
    if (userId === me) continue;
    const b = profile(theirs, places);
    const shared = theirs.map((r) => r.placeId).filter((id) => a.byPlace.has(id));
    if (shared.length < MIN_SHARED) continue;

    const parts = {
      agreement: agreement(a, b, shared),
      cuisine: cuisineMatch(a, b),
      price: priceMatch(a, b),
      needs: needsMatch(a, b),
    };
    const sv = surveys[me] && surveys[userId] ? surveySimilarity(surveys[me], surveys[userId]) : null;
    const useSurvey = !!sv && sv.answered >= MIN_SURVEY_ANSWERS;
    const w = useSurvey ? WEIGHTS_WITH_SURVEY : WEIGHTS;
    const raw =
      w.agreement * parts.agreement +
      w.cuisine * parts.cuisine +
      w.price * parts.price +
      w.needs * parts.needs +
      (useSurvey ? w.survey * sv!.score : 0);
    // A filled-in survey counts like two more places in common.
    const conf = (shared.length + (useSurvey ? 2 : 0)) / (shared.length + (useSurvey ? 2 : 0) + SHRINK);
    const similarity = Math.round(100 * (0.5 + (raw - 0.5) * conf));

    // Why we match, strongest signal first.
    const reasons: (TwinReason & { weight: number })[] = [];
    const closest = shared
      .map((id) => ({ id, gap: Math.abs(a.byPlace.get(id)!.score - b.byPlace.get(id)!.score) }))
      .sort((x, y) => x.gap - y.gap)[0];
    const sx = a.byPlace.get(closest.id)!.score;
    const sy = b.byPlace.get(closest.id)!.score;
    reasons.push({
      kind: 'agree',
      weight: parts.agreement,
      text:
        sx === sy
          ? `You both gave ${name(closest.id)} ${sx}/10`
          : `${name(closest.id)}: you ${sx}, them ${sy}`,
    });
    const loves = [...a.cuisine]
      .filter(([c, v]) => v >= 0 && (b.cuisine.get(c) ?? -1) >= 0)
      .sort((x, y) => y[1] + (b.cuisine.get(y[0]) ?? 0) - (x[1] + (b.cuisine.get(x[0]) ?? 0)))
      .map(([c]) => c)
      .slice(0, 2);
    if (loves.length) reasons.push({ kind: 'cuisine', weight: parts.cuisine, text: `Both love ${loves.join(' and ')}` });
    if (a.price != null && b.price != null && parts.price >= 0.75) {
      const level = PRICE_LABEL[Math.min(2, Math.max(0, Math.round((a.price + b.price) / 2) - 1))];
      reasons.push({ kind: 'price', weight: parts.price, text: `Same price range: ${level}` });
    }
    const commonNeeds = (Object.keys(a.needs) as (keyof Profile['needs'])[]).filter(
      (k) => a.needs[k] >= 0.5 && b.needs[k] >= 0.5,
    );
    if (commonNeeds.length)
      reasons.push({ kind: 'needs', weight: parts.needs, text: `Both pick ${commonNeeds.map((k) => NEED_LABEL[k]).join(', ')} places` });

    if (useSurvey) for (const text of sv!.reasons) reasons.push({ kind: 'survey', weight: sv!.score + 0.05, text });

    // Their favourites: well above their own average, cuisines I like first.
    const picks = theirs
      .filter((r) => !a.byPlace.has(r.placeId) && r.score >= 8 && r.score >= b.mean)
      .map((r) => {
        const c = places.get(r.placeId)?.cuisine ?? '';
        return { placeId: r.placeId, score: r.score, rank: r.score - b.mean + (a.cuisine.get(c) ?? 0) };
      })
      .sort((x, y) => y.rank - x.rank)
      .map(({ placeId, score }) => ({ placeId, score }));

    twins.push({
      userId,
      similarity,
      confidence: shared.length >= 6 ? 'high' : shared.length >= 3 ? 'medium' : 'low',
      shared: shared.length,
      parts: {
        agreement: Math.round(parts.agreement * 100),
        cuisine: Math.round(parts.cuisine * 100),
        price: Math.round(parts.price * 100),
        needs: Math.round(parts.needs * 100),
        survey: useSurvey ? Math.round(sv!.score * 100) : undefined,
      },
      reasons: reasons.sort((x, y) => y.weight - x.weight).map(({ kind, text }) => ({ kind, text })),
      picks,
    });
  }
  return twins.sort((x, y) => y.similarity - x.similarity || y.shared - x.shared);
}
