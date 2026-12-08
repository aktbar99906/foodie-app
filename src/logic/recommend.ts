import type { Place, Rating } from '../data/sample';
import { CUISINE_LABEL, cuisineFeelings, cuisineKeyFor, favouriteMatches, SurveyAnswers } from '../survey/questions';
import type { Need } from './filters';

export type Pick = { place: Place; score: number; why: string };

// "Picked for you" in Explore: places I have not rated, scored against my taste survey.
// A kind of food the answers say I love +3, like +1, "no" rules it out; a place that
// matches my favourite dish or dessert +3; budget and how well others rated it adjust it.
export function pickedForYou(
  survey: SurveyAnswers,
  places: Place[],
  ratings: Rating[],
  me: string,
  needsByPlace: Map<string, Set<Need>>,
): Pick[] {
  const rated = new Set(ratings.filter((r) => r.userId === me).map((r) => r.placeId));
  const budget = Number(survey.budget) || 0;
  const noMeat = survey.doneness === 'none';
  const feelings = cuisineFeelings(survey);

  const picks: Pick[] = [];
  for (const place of places) {
    if (rated.has(place.id)) continue;
    const key = cuisineKeyFor(place.cuisine);
    const feeling = key ? feelings[key] : undefined;
    if (feeling === 'no') continue;
    if (noMeat && /kebab|döner|büryan|köfte|grill|burger/i.test(place.cuisine)) continue;

    let score = feeling === 'love' ? 3 : feeling === 'like' ? 1 : 0;
    const why: string[] = [];
    if (favouriteMatches(survey, `${place.name} ${place.cuisine}`)) {
      score += 3;
      why.push('it has your favourite');
    }
    if (feeling === 'love' && key) why.push(`you love ${CUISINE_LABEL[key]}`);

    const theirs = ratings.filter((r) => r.placeId === place.id);
    if (theirs.length) {
      const avg = theirs.reduce((s, r) => s + r.score, 0) / theirs.length;
      score += (avg - 7) / 2;
      if (avg >= 8.5) why.push(`rated ${avg.toFixed(1)} by foodies`);
      const prices = theirs.flatMap((r) => (r.details ? [r.details.priceLevel] : []));
      if (budget && prices.length) {
        const price = prices.reduce((s, p) => s + p, 0) / prices.length;
        score -= Math.max(0, price - budget) * 1.5; // over budget
        if (Math.abs(price - budget) < 0.6) why.push('fits your budget');
      }
    }
    const tags = needsByPlace.get(place.id);
    if (noMeat && tags?.has('vegan')) {
      score += 1.5;
      why.push('vegan-friendly');
    }
    if (score <= 0.5) continue;
    picks.push({ place, score, why: why.length ? `Because ${why.slice(0, 2).join(' and ')}` : 'Matches your taste' });
  }
  return picks.sort((a, b) => b.score - a.score).slice(0, 5);
}
