import type { Place, Rating } from '../data/sample';
import { cuisineQuestionFor, SurveyAnswers } from '../survey/questions';
import type { Need } from './filters';

export type Pick = { place: Place; score: number; why: string };

// "Picked for you" in Explore: places I have not rated, scored against my taste survey.
// Loved cuisine +3, liked +1, "not for me" rules it out; budget, diet and how well
// others rated it adjust the order.
export function pickedForYou(
  survey: SurveyAnswers,
  places: Place[],
  ratings: Rating[],
  me: string,
  needsByPlace: Map<string, Set<Need>>,
): Pick[] {
  const rated = new Set(ratings.filter((r) => r.userId === me).map((r) => r.placeId));
  const budget = Number(survey.h_budget) || 0;
  const vegan = survey.d_diet === 'vegan' || survey.d_diet === 'vegetarian';
  const glutenFree = survey.d_gluten === 'yes';

  const picks: Pick[] = [];
  for (const place of places) {
    if (rated.has(place.id)) continue;
    const q = cuisineQuestionFor(place.cuisine);
    const feeling = q ? survey[q.id] : undefined;
    if (feeling === 'no') continue;
    if (survey.d_diet === 'pescatarian' && /kebab|döner|büryan|köfte|grill|burger/i.test(place.cuisine)) continue;
    if (vegan && /kebab|döner|büryan|köfte|grill|burger|fish|balık/i.test(place.cuisine)) continue;

    let score = feeling === 'love' ? 3 : feeling === 'like' ? 1 : 0;
    const why: string[] = [];
    if (feeling === 'love' && q) why.push(`you love ${q.label.replace(/ \(.*\)$/, '')}`);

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
    if (vegan && tags?.has('vegan')) {
      score += 1.5;
      why.push('vegan-friendly');
    }
    if (glutenFree && tags?.has('glutenFree')) {
      score += 1.5;
      why.push('gluten-free options');
    }
    if (score <= 0.5) continue;
    picks.push({ place, score, why: why.length ? `Because ${why.slice(0, 2).join(' and ')}` : 'Matches your taste' });
  }
  return picks.sort((a, b) => b.score - a.score).slice(0, 5);
}
