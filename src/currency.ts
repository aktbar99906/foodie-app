// Price level is shown as 1 to 3 currency symbols in the restaurant's local currency,
// e.g. ₺, ₺₺, ₺₺₺ in Turkey or €, €€, €€€ in Germany.
// Phase 2: the country code comes from Google Places for any restaurant in the world.

const EURO = ['AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK'];

const SYMBOLS: Record<string, string> = {
  TR: '₺',
  US: '$',
  CA: '$',
  AU: '$',
  NZ: '$',
  MX: '$',
  GB: '£',
  JP: '¥',
  CN: '¥',
  KR: '₩',
  IN: '₹',
  RU: '₽',
  UA: '₴',
  IL: '₪',
  TH: '฿',
  VN: '₫',
  PH: '₱',
  NG: '₦',
  GE: '₾',
  AZ: '₼',
  KZ: '₸',
  CH: 'Fr',
  AE: 'د.إ',
  ...Object.fromEntries(EURO.map((c) => [c, '€'])),
};

export type PriceLevel = 1 | 2 | 3;

export function currencySymbol(countryCode: string | undefined): string {
  return SYMBOLS[(countryCode ?? '').toUpperCase()] ?? '$';
}

export function priceLabel(level: PriceLevel, countryCode: string | undefined): string {
  return currencySymbol(countryCode).repeat(level);
}

export const PRICE_LEVELS: PriceLevel[] = [1, 2, 3];
