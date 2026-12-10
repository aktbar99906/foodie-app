// Google Places API (New): real restaurants (names, addresses, positions).
// Turned on by EXPO_PUBLIC_GOOGLE_MAPS_API_KEY (see .env.example). Without a key the app
// keeps using the sample places in src/data/sample.ts.
// Billing: each search is a paid call after Google's free monthly usage, so results are
// cached for the session. The field mask asks only for Pro-tier fields: no photos (each photo
// is billed on its own) and no Google rating (it moves the call to the dearer Enterprise tier).
// For photos the place card opens the place in Google Maps instead (googleMapsLink, free).
// Google's terms: show "Google Maps" next to Google content, and keep only the place id
// long term. The name and position saved with a rating are a stopgap until the
// backend (phase 2) refreshes them from the id.

import type { Place } from '@/src/data/sample';

const KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
const BASE = 'https://places.googleapis.com/v1';

export const googleEnabled = KEY.length > 0;

export type GooglePlace = {
  googlePlaceId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  primaryType?: string;
  country: string;
};

const FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'shortFormattedAddress',
  'location',
  'primaryTypeDisplayName',
  'addressComponents',
];

type Raw = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude: number; longitude: number };
  primaryTypeDisplayName?: { text: string };
  addressComponents?: { shortText?: string; types?: string[] }[];
};

function toPlace(r: Raw): GooglePlace {
  return {
    googlePlaceId: r.id,
    name: r.displayName?.text ?? 'Unnamed place',
    address: r.shortFormattedAddress ?? r.formattedAddress ?? '',
    latitude: r.location?.latitude ?? 0,
    longitude: r.location?.longitude ?? 0,
    primaryType: r.primaryTypeDisplayName?.text,
    country: r.addressComponents?.find((c) => c.types?.includes('country'))?.shortText ?? 'TR',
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
  if (!res.ok) {
    // Keep Google's own reason (e.g. API not enabled, billing, referrer blocked) so it can be shown.
    let reason = '';
    try {
      const err = (await res.json()) as { error?: { status?: string; message?: string } };
      reason = [err.error?.status, err.error?.message].filter(Boolean).join(': ');
    } catch {}
    throw new Error(`Google Places ${res.status}${reason ? ` ${reason}` : ''}`);
  }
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
    if (!res.ok) {
    // Keep Google's own reason (e.g. API not enabled, billing, referrer blocked) so it can be shown.
    let reason = '';
    try {
      const err = (await res.json()) as { error?: { status?: string; message?: string } };
      reason = [err.error?.status, err.error?.message].filter(Boolean).join(': ');
    } catch {}
    throw new Error(`Google Places ${res.status}${reason ? ` ${reason}` : ''}`);
  }
    return [toPlace((await res.json()) as Raw)];
  }).then((list) => list[0]);
}

// Opens the place in Google Maps (app or website), where people can see its photos and
// reviews. A plain Maps URL: no API key and no charge. Works for sample places too, by name.
export function googleMapsLink(place: Pick<Place, 'name' | 'area' | 'googlePlaceId'>) {
  const query = encodeURIComponent([place.name, place.area].filter(Boolean).join(', '));
  const id = place.googlePlaceId ? `&query_place_id=${encodeURIComponent(place.googlePlaceId)}` : '';
  return `https://www.google.com/maps/search/?api=1&query=${query}${id}`;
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
