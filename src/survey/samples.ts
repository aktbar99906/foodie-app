// Sample survey answers for the made-up users, until real users fill it in (phase 2).
import type { SurveyAnswers } from './questions';

export const sampleSurveys: Record<string, SurveyAnswers> = {
  // Elif: desserts and meze
  u1: {
    c_meze: 'love', c_dessert: 'love', c_fish: 'like', c_grill: 'like', c_breakfast: 'like', c_vegan: 'like', c_coffee: 'love',
    c_street: 'no', c_burger: 'no', c_fine: 'like', c_lokanta: 'like',
    s_spice: 2, s_sweet: 5, s_adventure: 3, s_portion: 1, s_tradition: 4,
    p_doner: 'b', p_baklava: 'a', p_tea: 'b', p_fish: 'a', p_meze: 'a', p_street: 'b', p_view: 'a',
    d_diet: 'all', d_alcohol: 'likes', d_gluten: 'no', h_budget: '3', h_when: ['dinner'], h_with: ['friends', 'date'],
    v_atmosphere: ['view', 'cozy'], v_priority: 'atmosphere',
  },
  // Can: kebab and street food
  u2: {
    c_grill: 'love', c_street: 'love', c_pide: 'love', c_lokanta: 'love', c_meze: 'like', c_dessert: 'like', c_burger: 'like',
    c_vegan: 'no', c_fine: 'no', c_asian: 'no',
    s_spice: 5, s_sweet: 2, s_adventure: 5, s_portion: 5, s_tradition: 1,
    p_doner: 'a', p_baklava: 'b', p_tea: 'a', p_fish: 'b', p_meze: 'b', p_street: 'a', p_ayran: 'b', p_view: 'b',
    d_diet: 'all', d_halal: 'yes', d_alcohol: 'any', h_budget: '1', h_when: ['lunch', 'late'], h_with: ['friends', 'solo'],
    v_atmosphere: ['lively'], v_priority: 'taste', v_wait: 'yes',
  },
  // Deniz: fish
  u3: {
    c_fish: 'love', c_meze: 'love', c_lokanta: 'like', c_breakfast: 'like', c_dessert: 'like', c_italian: 'like', c_grill: 'no',
    s_spice: 3, s_sweet: 3, s_adventure: 3, s_portion: 2, s_tradition: 2,
    p_baklava: 'a', p_tea: 'a', p_fish: 'a', p_meze: 'a', p_view: 'a',
    d_diet: 'pescatarian', d_alcohol: 'likes', h_budget: '3', h_when: ['dinner'], h_with: ['friends', 'family'],
    v_atmosphere: ['view', 'outdoor'], v_priority: 'taste',
  },
  // Zeynep: breakfast
  u4: {
    c_breakfast: 'love', c_bakery: 'love', c_coffee: 'love', c_vegan: 'like', c_dessert: 'like', c_lokanta: 'like', c_grill: 'like',
    s_spice: 2, s_sweet: 4, s_adventure: 2, s_portion: 3, s_tradition: 3,
    p_tea: 'a', p_simit: 'a', p_menemen: 'b', p_baklava: 'a', p_view: 'b',
    d_diet: 'vegetarian', d_alcohol: 'avoid', d_gluten: 'no', h_budget: '2', h_when: ['breakfast', 'lunch'], h_with: ['family', 'friends'],
    v_atmosphere: ['cozy', 'outdoor', 'historic'], v_priority: 'atmosphere', v_wait: 'short',
  },
};
