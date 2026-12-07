// Sample data used until the Supabase backend is connected (phase 2).
// Restaurant names here are made up.

import type { PriceLevel } from '../currency';
import { dishPalette } from '../theme';

export type Place = {
  id: string;
  name: string;
  area: string;
  cuisine: string;
  country: string; // ISO code, e.g. TR. Decides the currency symbol for price level.
  latitude: number;
  longitude: number;
};

export type Rating = {
  id: string;
  placeId: string;
  userId: string;
  score: number; // overall, 1 to 10
  review: string;
  createdAt: string;
  details?: RatingDetails; // missing on ratings saved before the questionnaire
};

export type RatingDetails = {
  location: number; // 1 to 10
  value: number; // value for money (cost/performance), 1 to 10
  playground: boolean; // children's playground
  parking: boolean; // parking available
  priceLevel: PriceLevel; // 1 to 3 currency symbols
};

export type User = {
  id: string;
  name: string;
  handle: string;
  city: string;
  bio: string;
  color: string;
};

export type Dish = { name: string; color: string };

export type Game = {
  id: string;
  title: string;
  creatorId: string;
  dishes: Dish[];
};

export const ME = 'u0';

export const users: User[] = [
  { id: 'u0', name: 'Barış', handle: 'baris', city: 'Istanbul', bio: 'Pilav over everything.', color: '#C2410C' },
  { id: 'u1', name: 'Elif Yer', handle: 'elif.yer', city: 'Istanbul', bio: 'Desserts and meze.', color: '#0E7490' },
  { id: 'u2', name: 'Can Tadında', handle: 'can.tadinda', city: 'Istanbul', bio: 'Kebab and street food.', color: '#9F1239' },
  { id: 'u3', name: 'Deniz Sofra', handle: 'deniz.sofra', city: 'Istanbul', bio: 'Fish and seafood.', color: '#4D7C0F' },
  { id: 'u4', name: 'Zeynep Mutfak', handle: 'zeynep.mutfak', city: 'Istanbul', bio: 'Breakfast spots.', color: '#6D28D9' },
];

export const places: Place[] = [
  { id: 'p1', name: 'Kadıköy Sofrası', area: 'Kadıköy', cuisine: 'Anatolian', country: 'TR', latitude: 40.9905, longitude: 29.0262 },
  { id: 'p2', name: 'Liman Meyhanesi', area: 'Karaköy', cuisine: 'Meze', country: 'TR', latitude: 41.0227, longitude: 28.9772 },
  { id: 'p3', name: 'Pilavcı Hasan', area: 'Eminönü', cuisine: 'Pilav', country: 'TR', latitude: 41.0171, longitude: 28.9707 },
  { id: 'p4', name: 'Ocakbaşı 34', area: 'Beyoğlu', cuisine: 'Kebab', country: 'TR', latitude: 41.0336, longitude: 28.9779 },
  { id: 'p5', name: 'Moda Künefe', area: 'Moda', cuisine: 'Dessert', country: 'TR', latitude: 40.9829, longitude: 29.0254 },
  { id: 'p6', name: 'Galata Burger Co.', area: 'Galata', cuisine: 'Burger', country: 'TR', latitude: 41.0256, longitude: 28.9741 },
  { id: 'p7', name: 'Beşiktaş Kahvaltı Evi', area: 'Beşiktaş', cuisine: 'Breakfast', country: 'TR', latitude: 41.0428, longitude: 29.0073 },
  { id: 'p8', name: 'Üsküdar Balıkçısı', area: 'Üsküdar', cuisine: 'Fish', country: 'TR', latitude: 41.0256, longitude: 29.0155 },
];

export const initialRatings: Rating[] = [
  { id: 'r1', placeId: 'p1', userId: 'u0', score: 9, review: 'Best içli köfte on this side.', createdAt: '2026-11-02', details: { location: 8, value: 9, playground: false, parking: false, priceLevel: 2 } },
  { id: 'r2', placeId: 'p3', userId: 'u0', score: 10, review: 'Nohutlu pilav, nothing else.', createdAt: '2026-11-10', details: { location: 9, value: 10, playground: false, parking: false, priceLevel: 1 } },
  { id: 'r3', placeId: 'p7', userId: 'u0', score: 9, review: 'Serpme kahvaltı for four.', createdAt: '2026-11-21', details: { location: 8, value: 8, playground: true, parking: true, priceLevel: 2 } },
  { id: 'r4', placeId: 'p2', userId: 'u1', score: 9, review: 'Order the atom and the levrek.', createdAt: '2026-11-05', details: { location: 10, value: 7, playground: false, parking: false, priceLevel: 3 } },
  { id: 'r5', placeId: 'p5', userId: 'u1', score: 8, review: 'Crispy, not too sweet.', createdAt: '2026-11-12' },
  { id: 'r6', placeId: 'p4', userId: 'u2', score: 9, review: 'Adana is the move.', createdAt: '2026-11-08', details: { location: 7, value: 8, playground: false, parking: true, priceLevel: 2 } },
  { id: 'r7', placeId: 'p6', userId: 'u2', score: 7, review: 'Good smash burger, slow service.', createdAt: '2026-11-15' },
  { id: 'r8', placeId: 'p8', userId: 'u3', score: 9, review: 'Fresh catch, simple and right.', createdAt: '2026-11-18', details: { location: 9, value: 8, playground: true, parking: true, priceLevel: 3 } },
  { id: 'r9', placeId: 'p3', userId: 'u3', score: 9, review: 'Worth the queue.', createdAt: '2026-11-20' },
  { id: 'r10', placeId: 'p1', userId: 'u4', score: 10, review: 'Go hungry.', createdAt: '2026-11-22' },
];

// Who the current user follows at the start.
export const initialFollows: string[] = ['u1', 'u2'];

export const toDishes = (names: string[]): Dish[] =>
  names.map((name, i) => ({ name, color: dishPalette[i % dishPalette.length] }));

export const initialGames: Game[] = [
  {
    id: 'g1',
    title: 'Hangisini yersiniz? Türk mutfağı',
    creatorId: 'u0',
    dishes: toDishes(['İç Pilav', 'Humus', 'Lahmacun', 'Mantı', 'İskender', 'Karnıyarık', 'İçli Köfte', 'Kuru Fasulye']),
  },
  {
    id: 'g2',
    title: 'Best Turkish dessert',
    creatorId: 'u1',
    dishes: toDishes(['Baklava', 'Künefe', 'Sütlaç', 'Kazandibi', 'Trileçe', 'Aşure', 'Lokma', 'Revani']),
  },
  {
    id: 'g3',
    title: 'Istanbul street food battle',
    creatorId: 'u2',
    dishes: toDishes(['Simit', 'Kokoreç', 'Midye Dolma', 'Balık Ekmek', 'Islak Burger', 'Tantuni', 'Kumpir', 'Börek']),
  },
];
