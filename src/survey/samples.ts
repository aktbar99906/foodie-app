// Sample survey answers for the made-up users, until real users fill it in (phase 2).
import type { SurveyAnswers } from './questions';

export const sampleSurveys: Record<string, SurveyAnswers> = {
  // Elif: desserts and meze
  u1: {
    spice: '1', breakfast: 'serpme', priority: 'atmosphere', offal: '0', seafood: '2', favDish: 'Levrek', dessertType: 'other',
    favDessert: 'Künefe', newOrKnown: 'new', doneness: '2', lokantaOrFine: 'fine', street: '0', budget: '3',
    portionOrPlating: 'plating', garlicOnion: '1', mezeOrMain: 'meze', drink: 'turkish', midnight: 'sweet', asian: 'sushi',
    homeOrChef: 'chef', distance: '3',
  },
  // Can: kebab and street food
  u2: {
    spice: '3', breakfast: 'tek', priority: 'taste', offal: '2', seafood: '1', favDish: 'Adana kebap', dessertType: 'other',
    favDessert: 'Katmer', newOrKnown: 'known', doneness: '2', lokantaOrFine: 'lokanta', street: '2', budget: '1',
    portionOrPlating: 'portion', garlicOnion: '2', mezeOrMain: 'main', drink: 'tea', midnight: 'kokorec', asian: 'none',
    homeOrChef: 'home', distance: '4',
  },
  // Deniz: fish
  u3: {
    spice: '2', breakfast: 'serpme', priority: 'taste', offal: '1', seafood: '2', favDish: 'Hamsi tava', dessertType: 'milk',
    favDessert: 'Kazandibi', newOrKnown: 'new', doneness: '1', lokantaOrFine: 'both', street: '1', budget: '2',
    portionOrPlating: 'portion', garlicOnion: '2', mezeOrMain: 'meze', drink: 'tea', midnight: 'soup', asian: 'ramen',
    homeOrChef: 'home', distance: '3',
  },
  // Zeynep: breakfast
  u4: {
    spice: '1', breakfast: 'serpme', priority: 'atmosphere', offal: '0', seafood: '1', favDish: 'Menemen', dessertType: 'milk',
    favDessert: 'Sütlaç', newOrKnown: 'known', doneness: 'none', lokantaOrFine: 'lokanta', street: '1', budget: '2',
    portionOrPlating: 'plating', garlicOnion: '1', mezeOrMain: 'main', drink: 'filter', midnight: 'toast', asian: 'thai',
    homeOrChef: 'home', distance: '2',
  },
};
