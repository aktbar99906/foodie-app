// Password rules: 8 to 18 characters, at least 1 capital letter and at least 1 symbol.
export const passwordRules = [
  { id: 'length', label: '8 to 18 characters', test: (p: string) => p.length >= 8 && p.length <= 18 },
  { id: 'capital', label: 'At least 1 capital letter', test: (p: string) => /\p{Lu}/u.test(p) },
  { id: 'symbol', label: 'At least 1 symbol, like ! ? @ # .', test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p) },
];

export const isPasswordValid = (p: string) => passwordRules.every((r) => r.test(p));

export const normalizeEmail = (e: string) => e.trim().toLowerCase();

export const isEmailValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
