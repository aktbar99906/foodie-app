// The taste survey on the Profile page. Not asked at sign-up: people fill it in when they
// want, it saves as they go, and the answers feed taste twins and "Picked for you".

export type Option = { value: string; label: string };

export type Question =
  | { id: string; type: 'cuisine'; label: string; match: RegExp }
  | { id: string; type: 'single'; label: string; hint?: string; options: Option[] }
  | { id: string; type: 'multi'; label: string; hint?: string; options: Option[] }
  | { id: string; type: 'scale'; label: string; low: string; high: string }
  | { id: string; type: 'pair'; label: string; a: Option; b: Option };

export type Section = { id: string; title: string; intro: string; questions: Question[] };

export type Answer = string | string[] | number;
export type SurveyAnswers = Record<string, Answer>;

const o = (value: string, label: string): Option => ({ value, label });
const cuisine = (id: string, label: string, match: RegExp): Question => ({ id: `c_${id}`, type: 'cuisine', label, match });
const pair = (id: string, a: string, b: string): Question => ({
  id: `p_${id}`,
  type: 'pair',
  label: `${a} or ${b}?`,
  a: o('a', a),
  b: o('b', b),
});

export const CUISINE_LEVELS: Option[] = [o('love', 'Love it'), o('like', 'Like it'), o('no', 'Not for me')];

export const SECTIONS: Section[] = [
  {
    id: 'cuisines',
    title: 'What you love to eat',
    intro: 'Tell us how you feel about each kind of food.',
    questions: [
      cuisine('lokanta', 'Turkish home cooking (lokanta)', /lokanta|anatolian|ottoman|turkish/i),
      cuisine('grill', 'Kebab and grill', /kebab|döner|büryan|köfte|grill|ocak/i),
      cuisine('meze', 'Meze and rakı tables', /meze|meyhane/i),
      cuisine('fish', 'Fish and seafood', /fish|balık|seafood/i),
      cuisine('breakfast', 'Breakfast spreads', /breakfast|kahvalt/i),
      cuisine('street', 'Street food (kokoreç, midye, dürüm)', /street|kokoreç|midye/i),
      cuisine('pide', 'Pide and lahmacun', /pide|lahmacun/i),
      cuisine('dessert', 'Desserts and baklava', /dessert|baklava|boza|pastane/i),
      cuisine('bakery', 'Bakeries and simit', /bakery|fırın|simit/i),
      cuisine('coffee', 'Coffee and cafés', /coffee|cafe|kahve/i),
      cuisine('italian', 'Italian and pizza', /italian|pizza|pasta/i),
      cuisine('asian', 'Asian (sushi, ramen, Thai)', /asian|sushi|ramen|thai|chinese|japanese/i),
      cuisine('burger', 'Burgers', /burger/i),
      cuisine('vegan', 'Vegan and plant-based', /vegan|vegetarian/i),
      cuisine('fine', 'Fine dining and tasting menus', /fine|tasting|modern/i),
      cuisine('pilav', 'Pilav and rice dishes', /pilav|rice/i),
    ],
  },
  {
    id: 'flavours',
    title: 'Your flavours',
    intro: 'How you like your food to taste.',
    questions: [
      { id: 's_spice', type: 'scale', label: 'How spicy?', low: 'No heat', high: 'Bring the isot' },
      { id: 's_sweet', type: 'scale', label: 'Sweet or savoury?', low: 'Savoury', high: 'Sweet tooth' },
      { id: 's_adventure', type: 'scale', label: 'How adventurous are you?', low: 'I stick to favourites', high: 'Kelle, işkembe, anything' },
      { id: 's_portion', type: 'scale', label: 'Portions', low: 'Small, many tastes', high: 'One big plate' },
      { id: 's_tradition', type: 'scale', label: 'Classic or new?', low: 'Old-school classics', high: 'New and creative' },
    ],
  },
  {
    id: 'pairs',
    title: 'This or that',
    intro: 'Quick picks. Go with your gut.',
    questions: [
      pair('doner', 'Döner', 'Lahmacun'),
      pair('baklava', 'Baklava', 'Künefe'),
      pair('tea', 'Tea', 'Turkish coffee'),
      pair('fish', 'Fish', 'Meat'),
      pair('meze', 'Long meze table', 'Straight to the main'),
      pair('street', 'Street food', 'Sit-down restaurant'),
      pair('simit', 'Simit', 'Poğaça'),
      pair('ayran', 'Ayran', 'Şalgam'),
      pair('menemen', 'Menemen with onion', 'Menemen without onion'),
      pair('view', 'A view', 'A hidden gem'),
    ],
  },
  {
    id: 'diet',
    title: 'Diet and allergies',
    intro: 'So we never recommend something you cannot eat.',
    questions: [
      {
        id: 'd_diet',
        type: 'single',
        label: 'How do you eat?',
        options: [o('all', 'I eat everything'), o('pescatarian', 'Pescatarian'), o('vegetarian', 'Vegetarian'), o('vegan', 'Vegan')],
      },
      { id: 'd_halal', type: 'single', label: 'Halal only?', options: [o('yes', 'Yes'), o('no', 'No')] },
      {
        id: 'd_alcohol',
        type: 'single',
        label: 'Alcohol at the table',
        options: [o('likes', 'I like places that serve it'), o('any', 'Does not matter'), o('avoid', 'I prefer places without')],
      },
      { id: 'd_gluten', type: 'single', label: 'Do you need gluten-free options?', options: [o('yes', 'Yes'), o('no', 'No')] },
      {
        id: 'd_allergies',
        type: 'multi',
        label: 'Allergies',
        hint: 'Pick all that apply.',
        options: [o('none', 'None'), o('nuts', 'Nuts'), o('dairy', 'Dairy'), o('egg', 'Egg'), o('shellfish', 'Shellfish'), o('sesame', 'Sesame')],
      },
    ],
  },
  {
    id: 'habits',
    title: 'How you eat out',
    intro: 'Your budget, timing and company.',
    questions: [
      {
        id: 'h_budget',
        type: 'single',
        label: 'Usual budget per person',
        options: [o('1', '₺ Cheap and cheerful'), o('2', '₺₺ Mid-range'), o('3', '₺₺₺ Treat yourself'), o('4', '₺₺₺₺ Special occasion')],
      },
      {
        id: 'h_often',
        type: 'single',
        label: 'How often do you eat out?',
        options: [o('rarely', 'A few times a month'), o('weekly', 'Every week'), o('often', 'Several times a week'), o('daily', 'Almost every day')],
      },
      {
        id: 'h_when',
        type: 'multi',
        label: 'When do you eat out most?',
        options: [o('breakfast', 'Breakfast'), o('lunch', 'Lunch'), o('dinner', 'Dinner'), o('late', 'Late night')],
      },
      {
        id: 'h_with',
        type: 'multi',
        label: 'Who with?',
        options: [o('friends', 'Friends'), o('date', 'Date'), o('family', 'Family with kids'), o('solo', 'Solo'), o('work', 'Work')],
      },
      {
        id: 'h_travel',
        type: 'single',
        label: 'How far will you go for great food?',
        options: [o('near', 'My neighbourhood'), o('city', 'Across the city'), o('far', 'Anywhere, even a day trip')],
      },
    ],
  },
  {
    id: 'vibe',
    title: 'The vibe',
    intro: 'What makes a place right for you.',
    questions: [
      {
        id: 'v_atmosphere',
        type: 'multi',
        label: 'Atmosphere you enjoy',
        options: [
          o('cozy', 'Cozy'),
          o('lively', 'Lively and loud'),
          o('view', 'Bosphorus or sea view'),
          o('quiet', 'Quiet'),
          o('outdoor', 'Terrace or garden'),
          o('historic', 'Historic'),
          o('trendy', 'Trendy'),
        ],
      },
      {
        id: 'v_priority',
        type: 'single',
        label: 'What matters most?',
        options: [o('taste', 'Taste'), o('price', 'Price'), o('service', 'Service'), o('atmosphere', 'Atmosphere'), o('location', 'Location')],
      },
      {
        id: 'v_wait',
        type: 'single',
        label: 'Would you queue for a famous place?',
        options: [o('yes', 'Yes, it is part of the fun'), o('short', 'Up to 15 minutes'), o('no', 'Never')],
      },
    ],
  },
];

export const ALL_QUESTIONS = SECTIONS.flatMap((s) => s.questions);

export function isAnswered(a: Answer | undefined) {
  return a !== undefined && !(Array.isArray(a) && a.length === 0);
}

export function progress(answers: SurveyAnswers | undefined) {
  const done = ALL_QUESTIONS.filter((q) => isAnswered(answers?.[q.id])).length;
  return { done, total: ALL_QUESTIONS.length, percent: Math.round((100 * done) / ALL_QUESTIONS.length) };
}

// Survey cuisine for a place's cuisine label, e.g. "Meze" -> c_meze.
export function cuisineQuestionFor(placeCuisine: string) {
  return ALL_QUESTIONS.find((q) => q.type === 'cuisine' && q.match.test(placeCuisine));
}

const LEVEL = { love: 1, like: 0.4, no: -1 } as Record<string, number>;

// How alike two people's answers are, 0 to 1, plus the shared answers worth showing.
export function surveySimilarity(a: SurveyAnswers, b: SurveyAnswers) {
  const parts: number[] = [];
  const reasons: string[] = [];

  // Cuisines: cosine of love/like/no vectors over cuisines both answered.
  let dot = 0;
  let na = 0;
  let nb = 0;
  const loves: string[] = [];
  for (const q of ALL_QUESTIONS) {
    if (q.type !== 'cuisine' || typeof a[q.id] !== 'string' || typeof b[q.id] !== 'string') continue;
    const x = LEVEL[a[q.id] as string];
    const y = LEVEL[b[q.id] as string];
    dot += x * y;
    na += x * x;
    nb += y * y;
    if (a[q.id] === 'love' && b[q.id] === 'love') loves.push(q.label.replace(/ \(.*\)$/, ''));
  }
  if (na && nb) parts.push((dot / Math.sqrt(na * nb) + 1) / 2);
  if (loves.length) reasons.push(`Both love ${loves.slice(0, 2).join(' and ')}`);

  // Scales: 1 when equal, 0 when at opposite ends.
  for (const q of ALL_QUESTIONS) {
    if (q.type === 'scale' && typeof a[q.id] === 'number' && typeof b[q.id] === 'number')
      parts.push(1 - Math.abs((a[q.id] as number) - (b[q.id] as number)) / 4);
  }

  // This or that: same pick = 1.
  const samePairs: string[] = [];
  for (const q of ALL_QUESTIONS) {
    if (q.type !== 'pair' || !a[q.id] || !b[q.id]) continue;
    const same = a[q.id] === b[q.id];
    parts.push(same ? 1 : 0);
    if (same) {
      const pick = a[q.id] === 'a' ? q.a.label : q.b.label;
      const other = a[q.id] === 'a' ? q.b.label : q.a.label;
      samePairs.push(`${pick} over ${other}`);
    }
  }
  if (samePairs.length) reasons.push(`Both pick ${samePairs[0]}`);

  // Singles and multis: same answer, or overlap of picks.
  for (const q of ALL_QUESTIONS) {
    const x = a[q.id];
    const y = b[q.id];
    if (q.type === 'single' && typeof x === 'string' && typeof y === 'string') {
      if (q.id === 'h_budget') parts.push(1 - Math.abs(Number(x) - Number(y)) / 3);
      else parts.push(x === y ? 1 : 0);
    }
    if (q.type === 'multi' && Array.isArray(x) && Array.isArray(y) && (x.length || y.length)) {
      const inter = x.filter((v) => y.includes(v)).length;
      parts.push(inter / new Set([...x, ...y]).size);
    }
  }

  return { score: parts.length ? parts.reduce((s, v) => s + v, 0) / parts.length : 0.5, answered: parts.length, reasons };
}
