// Google Places API (New): real restaurants and their photos.
// Turned on by EXPO_PUBLIC_GOOGLE_MAPS_API_KEY (see .env.example). Without a key the app
// keeps using the sample places in src/data/sample.ts.
// Billing: each search and each photo is a paid call after Google's free monthly usage,
// so results are cached for the session and photos load only when a place is opened.
// Google's terms: show photo authors and "Google Maps" next to Google content, and keep only
// the place id long term. The name and position saved with a rating are a stopgap until the
// backend (phase 2) refreshes them from the id.

import type { Place } from '@/src/data/sample';

const KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
const BASE = 'https://places.googleapis.com/v1';

export const googleEnabled = KEY.length > 0;

export type GooglePhoto = { name: string; authors: { name: string; uri?: string }[] };

export type GooglePlace = {
  googlePlaceId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  ratingCount?: number;
  primaryType?: string;
  country: string;
  mapsUri?: string;
  photos: GooglePhoto[];
};

const FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'shortFormattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'primaryTypeDisplayName',
  'addressComponents',
  'googleMapsUri',
  'photos',
];

type Raw = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  primaryTypeDisplayName?: { text: string };
  addressComponents?: { shortText: string; types: string[] }[];
  googleMapsUri?: string;
  photos?: { name: string; authorAttributions?: { displayName: string; uri?: string }[] }[];
};

function toPlace(r: Raw): GooglePlace {
  return {
    googlePlaceId: r.id,
    name: r.displayName?.text ?? 'Unnamed place',
    address: r.shortFormattedAddress ?? r.formattedAddress ?? '',
    latitude: r.location?.latitude ?? 0,
    longitude: r.location?.longitude ?? 0,
    rating: r.rating,
    ratingCount: r.userRatingCount,
    primaryType: r.primaryTypeDisplayName?.text,
    country: r.addressComponents?.find((c) => c.types.includes('country'))?.shortText ?? 'TR',
    mapsUri: r.googleMapsUri,
    photos: (r.photos ?? []).slice(0, 5).map((p) => ({
      name: p.name,
      authors: (p.authorAttributions ?? []).map((a) => ({ name: a.displayName, uri: a.uri })),
    })),
  };
}

async function post(path: string, body: object, fields: string[]): Promise<Raw[]> {
  const res = await fetch(`${BASE}/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEY,
      'X-Goog-FieldMask': fields.map((f) => `places.${f}`).join(','),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Google Places ${res.status}`);
  const json = (await res.json()) as { places?: Raw[] };
  return json.places ?? [];
}

const cache = new Map<string, Promise<GooglePlace[]>>();

function cached(key: string, load: () => Promise<GooglePlace[]>) {
  if (!cache.has(key)) {
    const p = load().catch((e) => {
      cache.delete(key);
      throw e;
    });
    cache.set(key, p);
  }
  return cache.get(key)!;
}

// Restaurants around a point, e.g. the visible part of the map.
export function nearbyRestaurants(latitude: number, longitude: number, radius = 2500) {
  const key = `near:${latitude.toFixed(3)},${longitude.toFixed(3)},${radius}`;
  return cached(key, async () =>
    (
      await post(
        'places:searchNearby',
        {
          includedTypes: ['restaurant', 'cafe', 'bakery'],
          maxResultCount: 20,
          rankPreference: 'POPULARITY',
          locationRestriction: { circle: { center: { latitude, longitude }, radius } },
        },
        FIELDS,
      )
    ).map(toPlace),
  );
}

// Free-text search, e.g. "Çiya Kadıköy", leaning towards results near a point.
export function searchRestaurants(query: string, near?: { latitude: number; longitude: number }) {
  const q = query.trim();
  const key = `text:${q.toLowerCase()}`;
  return cached(key, async () =>
    (
      await post(
        'places:searchText',
        {
          textQuery: q,
          includedType: 'restaurant',
          maxResultCount: 10,
          ...(near ? { locationBias: { circle: { center: near, radius: 20000 } } } : {}),
        },
        FIELDS,
      )
    ).map(toPlace),
  );
}

// One place's details by id, for places saved with a rating.
export function placeDetails(googlePlaceId: string) {
  return cached(`id:${googlePlaceId}`, async () => {
    const res = await fetch(`${BASE}/places/${googlePlaceId}`, {
      headers: { 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': FIELDS.join(',') },
    });
    if (!res.ok) throw new Error(`Google Places ${res.status}`);
    return [toPlace((await res.json()) as Raw)];
  }).then((list) => list[0]);
}

// An image URL for <Image source={{ uri }} />. Google redirects it to the photo.
export function photoUrl(photo: GooglePhoto, maxWidth = 800) {
  return `${BASE}/${photo.name}/media?maxWidthPx=${maxWidth}&key=${KEY}`;
}

// What we keep when someone rates a Google place: the id plus what the map needs.
export function toAppPlace(g: GooglePlace): Place {
  const area = g.address.split(',').slice(-2, -1)[0]?.trim() || g.address;
  return {
    id: `g:${g.googlePlaceId}`,
    googlePlaceId: g.googlePlaceId,
    name: g.name,
    area,
    cuisine: g.primaryType ?? 'Restaurant',
    country: g.country,
    latitude: g.latitude,
    longitude: g.longitude,
  };
}
