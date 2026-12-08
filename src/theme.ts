// Eat&Meet brand: pomegranate red and saffron on a warm cream, aubergine-dark text.
export const colors = {
  background: '#FFF7EF',
  surface: '#FFFFFF',
  border: '#F1E2D3',
  inputBorder: '#D9CBBE',
  text: '#2A1A1F',
  muted: '#6B5A5E',
  accent: '#D2402B', // pomegranate: my ratings, primary buttons
  saffron: '#F4A62A', // highlights, the "&" in the logo
  friend: '#0F766E', // friends' ratings
  dark: '#2A1A1F',
  soft: '#FCE9DF', // tinted panels
};

export const dishPalette = ['#B45309', '#0E7490', '#9F1239', '#4D7C0F', '#6D28D9', '#A16207', '#BE185D', '#1D4ED8'];

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

// Type scale used across the app: one display size, one section size, then body text.
export const type = {
  display: { fontSize: 30, fontWeight: '900' as const, letterSpacing: -0.8, color: colors.text },
  h1: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.4, color: colors.text },
  h2: { fontSize: 20, fontWeight: '800' as const, letterSpacing: -0.2, color: colors.text },
  eyebrow: { fontSize: 11, fontWeight: '800' as const, letterSpacing: 1.1, textTransform: 'uppercase' as const, color: colors.muted },
};

// A soft lift for cards that float over the cream background or the map.
export const shadow = {
  card: {
    shadowColor: '#5A2A1A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  float: {
    shadowColor: '#2A1A1F',
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};

// Words for a score, so a 9 reads as more than a number.
export function scoreTier(score: number): { label: string; color: string } {
  if (score >= 9) return { label: 'Must go', color: '#B3261E' };
  if (score >= 7.5) return { label: 'Great', color: '#D2402B' };
  if (score >= 6) return { label: 'Good', color: '#E0812A' };
  if (score >= 4) return { label: 'Okay', color: '#A8876B' };
  return { label: 'Skip it', color: '#8A7F7A' };
}
