// The taste survey on the Profile page, one question per screen. Not asked at sign-up:
// people answer when they want, every answer saves right away, and the answers feed
// taste twins and "Picked for you". Questions are the owner's, in English for a global app.

export type Option = { value: string; label: string };

export type Question =
  | {
      id: string;
      type: 'single';
      label: string;
      short: string; // English name for match reasons, e.g. "spice"
      options: Option[];
      ordered?: boolean; // options run from one end to the other, so neighbours are close
    }
  | { id: string; type: 'text'; label: string; short: string; placeholder: string };

export type Answer = string | string[] | number;
export type SurveyAnswers = Record<string, Answer>;

const o = (value: string, label: string): Option => ({ value, label });

export const QUESTIONS: Question[] = [
  {
    id: 'spice',
    type: 'single',
    label: 'How much heat can you handle?',
    short: 'spice',
    ordered: true,
    options: [o('0', 'None at all'), o('1', 'A little'), o('2', 'Medium'), o('3', 'Set my mouth on fire')],
  },
  {
    id: 'breakfast',
    type: 'single',
    label: 'Breakfast: a big spread of small plates, or one plate?',
    short: 'breakfast',
    options: [o('serpme', 'A big spread to share'), o('tek', 'One plate for me')],
  },
  {
    id: 'priority',
    type: 'single',
    label: 'What matters most to you in a place?',
    short: 'what matters most',
    options: [o('taste', 'Taste'), o('price', 'Price'), o('atmosphere', 'Atmosphere'), o('service', 'Service')],
  },
  {
    id: 'offal',
    type: 'single',
    label: 'Do you eat offal (like grilled lamb intestines, tripe soup or liver)?',
    short: 'offal',
    ordered: true,
    options: [o('2', 'Love it'), o('1', 'Now and then'), o('0', 'Never')],
  },
  {
    id: 'seafood',
    type: 'single',
    label: 'How do you feel about seafood?',
    short: 'seafood',
    ordered: true,
    options: [o('2', 'Love it all'), o('1', 'Fish only'), o('0', 'Not at all')],
  },
  { id: 'favDish', type: 'text', label: 'What is your favourite dish?', short: 'favourite dish', placeholder: 'e.g. İskender kebab, dumplings, lasagna' },
  {
    id: 'dessertType',
    type: 'single',
    label: 'Milk-based desserts, or other desserts?',
    short: 'desserts',
    options: [o('milk', 'Milk-based (rice pudding, panna cotta…)'), o('other', 'Others (baklava, chocolate, pastries…)')],
  },
  { id: 'favDessert', type: 'text', label: 'What is your favourite dessert?', short: 'favourite dessert', placeholder: 'e.g. pistachio baklava, cheesecake, künefe' },
  {
    id: 'newOrKnown',
    type: 'single',
    label: 'Try a new cuisine, or go somewhere you know?',
    short: 'trying new places',
    options: [o('new', 'Something new'), o('known', 'A place I know')],
  },
  {
    id: 'doneness',
    type: 'single',
    label: 'How do you like your meat cooked?',
    short: 'how you like your meat',
    ordered: true,
    options: [o('1', 'Rare'), o('2', 'Medium'), o('3', 'Well done'), o('none', 'I don’t eat meat')],
  },
  {
    id: 'lokantaOrFine',
    type: 'single',
    label: 'Simple home-style diner, or fine dining?',
    short: 'lokanta vs fine dining',
    options: [o('lokanta', 'Home-style diner'), o('fine', 'Fine dining'), o('both', 'Both')],
  },
  {
    id: 'street',
    type: 'single',
    label: 'Do you go for street food?',
    short: 'street food',
    ordered: true,
    options: [o('2', 'Yes'), o('1', 'Sometimes'), o('0', 'No')],
  },
  {
    id: 'budget',
    type: 'single',
    label: 'Your dinner budget per person?',
    short: 'budget',
    ordered: true,
    options: [o('1', '₺'), o('2', '₺₺'), o('3', '₺₺₺')],
  },
  {
    id: 'portionOrPlating',
    type: 'single',
    label: 'Portion size or presentation?',
    short: 'portion vs plating',
    options: [o('portion', 'Portion size'), o('plating', 'Presentation')],
  },
  {
    id: 'garlicOnion',
    type: 'single',
    label: 'Do you like garlic and onion?',
    short: 'garlic and onion',
    ordered: true,
    options: [o('2', 'Yes, plenty'), o('1', 'Just a little'), o('0', 'No')],
  },
  {
    id: 'mezeOrMain',
    type: 'single',
    label: 'A table of small sharing plates, or straight to the main course?',
    short: 'meze vs mains',
    options: [o('meze', 'Small plates to share'), o('main', 'Main course')],
  },
  {
    id: 'drink',
    type: 'single',
    label: 'Tea, Turkish coffee or filter coffee?',
    short: 'tea or coffee',
    options: [o('tea', 'Tea'), o('turkish', 'Turkish coffee'), o('filter', 'Filter coffee')],
  },
  {
    id: 'midnight',
    type: 'single',
    label: 'Hungry at midnight. What do you eat?',
    short: 'midnight snack',
    options: [
      o('doner', 'Kebab or a wrap'),
      o('kokorec', 'Street snacks (stuffed mussels, grilled offal)'),
      o('soup', 'A bowl of soup'),
      o('toast', 'A toastie or sandwich'),
      o('sweet', 'Something sweet'),
      o('home', 'Whatever is in the fridge'),
    ],
  },
  {
    id: 'asian',
    type: 'single',
    label: 'Your favourite from East Asian food?',
    short: 'Asian food',
    options: [o('sushi', 'Sushi'), o('ramen', 'Ramen'), o('thai', 'Thai'), o('none', 'None of them')],
  },
  {
    id: 'homeOrChef',
    type: 'single',
    label: 'Home-cooked taste, or a creative chef’s touch?',
    short: 'home cooking vs chef’s creations',
    options: [o('home', 'Home-cooked taste'), o('chef', 'Creative chef’s touch')],
  },
  {
    id: 'distance',
    type: 'single',
    label: 'How far would you travel for a great meal?',
    short: 'how far you go',
    ordered: true,
    options: [o('1', 'Walking distance (1–2 km)'), o('2', 'Up to 10 km'), o('3', 'Across the city'), o('4', 'Out of town, even')],
  },
];

export const ALL_QUESTIONS = QUESTIONS;

export function isAnswered(a: Answer | undefined) {
  return a !== undefined && a !== '' && !(Array.isArray(a) && a.length === 0);
}

export function progress(answers: SurveyAnswers | undefined) {
  const done = QUESTIONS.filter((q) => isAnswered(answers?.[q.id])).length;
  return { done, total: QUESTIONS.length, percent: Math.round((100 * done) / QUESTIONS.length) };
}

const norm = (s: unknown) =>
  String(s ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[^a-zçğıöşü0-9 ]/g, '')
    .trim();

// Kinds of food the answers point to, used to pick places. Keys match place cuisines.
export type Feeling = 'love' | 'like' | 'no';
export const CUISINE_MATCH: Record<string, RegExp> = {
  fish: /fish|balık|seafood/i,
  street: /street|kokoreç|midye/i,
  breakfast: /breakfast|kahvalt/i,
  meze: /meze|meyhane/i,
  grill: /kebab|döner|büryan|köfte|grill|ocak/i,
  lokanta: /lokanta|anatolian|ottoman|turkish|pilav/i,
  fine: /fine|tasting|modern/i,
  asian: /asian|sushi|ramen|thai/i,
  dessert: /dessert|baklava|boza|pastane/i,
  coffee: /coffee|cafe|kahve/i,
};
export const CUISINE_LABEL: Record<string, string> = {
  fish: 'seafood',
  street: 'street food',
  breakfast: 'big breakfasts',
  meze: 'meze tables',
  grill: 'grills',
  lokanta: 'lokanta cooking',
  fine: 'fine dining',
  asian: 'Asian food',
  dessert: 'desserts',
  coffee: 'coffee',
};

export function cuisineKeyFor(placeCuisine: string) {
  return Object.keys(CUISINE_MATCH).find((k) => CUISINE_MATCH[k].test(placeCuisine));
}

export function cuisineFeelings(a: SurveyAnswers): Record<string, Feeling> {
  const f: Record<string, Feeling> = {};
  const set = (k: string, v: Feeling) => (f[k] = v);
  if (a.seafood === '2') set('fish', 'love');
  if (a.seafood === '1') set('fish', 'like');
  if (a.seafood === '0') set('fish', 'no');
  if (a.street === '2') set('street', 'love');
  if (a.street === '1') set('street', 'like');
  if (a.street === '0') set('street', 'no');
  if (a.offal === '2' && f.street !== 'no') set('street', 'love');
  if (a.breakfast === 'serpme') set('breakfast', 'love');
  if (a.breakfast === 'tek') set('breakfast', 'like');
  if (a.mezeOrMain === 'meze') set('meze', 'love');
  if (a.mezeOrMain === 'main') set('grill', 'like');
  if (a.lokantaOrFine === 'lokanta' || a.homeOrChef === 'home') set('lokanta', 'love');
  if (a.lokantaOrFine === 'fine' || a.homeOrChef === 'chef') set('fine', 'love');
  if (a.lokantaOrFine === 'both') {
    set('lokanta', f.lokanta ?? 'like');
    set('fine', f.fine ?? 'like');
  }
  if (a.asian === 'none') set('asian', 'no');
  else if (a.asian) set('asian', 'like');
  if (a.dessertType || a.favDessert) set('dessert', 'like');
  if (a.drink === 'turkish' || a.drink === 'filter') set('coffee', 'like');
  if (a.midnight === 'doner') set('grill', 'love');
  if (a.midnight === 'kokorec' && f.street !== 'no') set('street', 'love');
  if (a.doneness === 'none') set('grill', 'no');
  return f;
}

// Does a place match the person's favourite dish or dessert (typed in), e.g. "baklava"?
export function favouriteMatches(a: SurveyAnswers, text: string) {
  const t = norm(text);
  return [a.favDish, a.favDessert]
    .map(norm)
    .some((fav) => fav.split(' ').some((w) => w.length >= 4 && t.includes(w)));
}

// How alike two people's answers are, 0 to 1, plus the shared answers worth showing.
export function surveySimilarity(a: SurveyAnswers, b: SurveyAnswers) {
  const parts: number[] = [];
  const same: string[] = [];
  const reasons: string[] = [];
  for (const q of QUESTIONS) {
    const x = a[q.id];
    const y = b[q.id];
    if (!isAnswered(x) || !isAnswered(y)) continue;
    if (q.type === 'text') {
      if (norm(x) === norm(y)) {
        parts.push(1);
        reasons.push(`Same ${q.short}: ${String(x)}`);
      }
      continue; // different favourites are not a disagreement
    }
    if (q.ordered && x !== 'none' && y !== 'none') {
      const values = q.options.map((op) => Number(op.value)).filter((v) => !Number.isNaN(v));
      const span = Math.max(...values) - Math.min(...values) || 1;
      parts.push(1 - Math.abs(Number(x) - Number(y)) / span);
    } else parts.push(x === y ? 1 : 0);
    if (x === y) same.push(q.short);
  }
  const fa = cuisineFeelings(a);
  const fb = cuisineFeelings(b);
  const loves = Object.keys(fa).filter((k) => fa[k] === 'love' && fb[k] === 'love');
  if (loves.length) reasons.push(`Both love ${loves.slice(0, 2).map((k) => CUISINE_LABEL[k]).join(' and ')}`);
  if (same.length) reasons.push(`Same take on ${same.slice(0, 2).join(' and ')}`);
  return { score: parts.length ? parts.reduce((s, v) => s + v, 0) / parts.length : 0.5, answered: parts.length, reasons };
}
