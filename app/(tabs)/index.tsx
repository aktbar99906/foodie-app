import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PlaceAlbum } from '@/components/PlaceAlbum';
import PlacesMap from '@/components/PlacesMap';
import type { MapPin } from '@/components/PlacesMap.types';
import { RatingDetailsView } from '@/components/RatingDetailsView';
import { PlaceCover } from '@/components/brand';
import { Avatar, Button, Chip, Icon, IconButton, ScoreBadge, Segmented, text } from '@/components/ui';
import { meetsAll, Need, NEEDS, placeNeeds } from '@/src/logic/filters';
import { googleEnabled, GooglePlace, nearbyRestaurants, searchRestaurants, toAppPlace } from '@/src/places/google';
import { useMyId, useStore } from '@/src/state/AppStore';
import { colors, radius, scoreTier, shadow } from '@/src/theme';

type Filter = 'everyone' | 'me' | 'friends';

export default function HomeScreen() {
  const myId = useMyId();
  const { ratings, places, follows, users, addPlace, me } = useStore();
  // ?place=p4 opens the map on one place, e.g. the winner of a group vote.
  const { place: focusId } = useLocalSearchParams<{ place?: string }>();
  const [filter, setFilter] = useState<Filter>('everyone');
  const [needs, setNeeds] = useState<Need[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const q = query.trim().toLocaleLowerCase();

  // When a new place is passed in, select it and clear the filters so it is visible.
  const [shownFocus, setShownFocus] = useState<string | undefined>(undefined);
  if (focusId !== shownFocus) {
    setShownFocus(focusId);
    if (focusId) {
      setSelectedId(focusId);
      setNeeds([]);
    }
  }

  // Real restaurants from Google Maps around the city centre, shown as grey pins until rated.
  const [nearby, setNearby] = useState<GooglePlace[]>([]);
  const [googleError, setGoogleError] = useState('');
  useEffect(() => {
    if (!googleEnabled) return;
    nearbyRestaurants(41.025, 28.985)
      .then(setNearby)
      .catch((e) => {
        console.warn(e);
        setGoogleError(e instanceof Error ? e.message : String(e));
      });
  }, []);

  // Typing in the search box also asks Google, so places outside the loaded area (e.g. Maslak) are found.
  const [found, setFound] = useState<{ q: string; list: GooglePlace[] }>({ q: '', list: [] });
  useEffect(() => {
    if (!googleEnabled || q.length < 3) return;
    let live = true;
    const t = setTimeout(() => {
      searchRestaurants(query, { latitude: 41.03, longitude: 28.99 })
        .then((list) => live && setFound({ q, list }))
        .catch((e) => {
          console.warn(e);
          if (live) setGoogleError(e instanceof Error ? e.message : String(e));
        });
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, query]);
  const searched = q.length >= 3 && found.q === q ? found.list : [];
  const googlePlaces = useMemo(() => {
    const seen = new Set(searched.map((g) => g.googlePlaceId));
    const near = nearby.filter((g) => !seen.has(g.googlePlaceId)).filter((g) => !q || `${g.name} ${g.address} ${g.primaryType ?? ''}`.toLocaleLowerCase().includes(q));
    return [...searched, ...near];
  }, [nearby, searched, q]);

  const needsByPlace = useMemo(() => placeNeeds(ratings), [ratings]);
  const toggleNeed = (n: Need) => setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  // One pin per place: my rating wins, otherwise the latest friend's rating.
  const pins = useMemo(() => {
    const visible = ratings.filter((r) => {
      if (!meetsAll(needsByPlace, r.placeId, needs)) return false;
      const mine = r.userId === myId;
      const friend = follows.includes(r.userId);
      if (r.placeId === focusId && !mine && !friend) return true; // a group pick nobody I follow rated
      if (filter === 'me') return mine;
      if (filter === 'friends') return friend;
      return mine || friend;
    });
    const byPlace = new Map<string, (typeof visible)[number]>();
    for (const r of visible) {
      const cur = byPlace.get(r.placeId);
      if (!cur || (r.userId === myId && cur.userId !== myId)) byPlace.set(r.placeId, r);
    }
    return [...byPlace.values()].flatMap((r) => {
      const place = places.find((p) => p.id === r.placeId);
      if (!place) return [];
      if (q && !`${place.name} ${place.area} ${place.cuisine}`.toLocaleLowerCase().includes(q)) return [];
      const pin: MapPin & { ratingId: string } = {
        id: place.id,
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        score: String(r.score),
        mine: r.userId === myId,
        ratingId: r.id,
      };
      return [pin];
    });
  }, [ratings, places, follows, filter, needs, needsByPlace, focusId, q, myId]);

  // Google places nobody I follow has rated yet. Hidden while a filter needs rating answers.
  const googlePins = useMemo(() => {
    if (filter !== 'everyone' || needs.length > 0) return [];
    const taken = new Set(pins.map((p) => places.find((pl) => pl.id === p.id)?.googlePlaceId).filter(Boolean));
    return googlePlaces
      .filter((g) => !taken.has(g.googlePlaceId))
      .map<MapPin>((g) => ({
        id: `g:${g.googlePlaceId}`,
        name: g.name,
        latitude: g.latitude,
        longitude: g.longitude,
        score: '+',
        mine: false,
        color: '#78716C',
      }));
  }, [googlePlaces, pins, places, filter, needs]);

  const selectedGoogle = googlePlaces.find((g) => `g:${g.googlePlaceId}` === selectedId && !pins.some((p) => p.id === selectedId));
  const selectedPin = pins.find((p) => p.id === selectedId);
  const selectedRating = selectedPin ? ratings.find((r) => r.id === selectedPin.ratingId) : undefined;
  const selectedPlace = selectedPin ? places.find((p) => p.id === selectedPin.id) : undefined;
  const rater = selectedRating && selectedRating.userId !== myId ? users.find((u) => u.id === selectedRating.userId) : undefined;
  const who = selectedRating ? (selectedRating.userId === myId ? 'You' : rater?.name) : '';
  // Everyone I follow who rated the selected place, for the "also rated by" line.
  const othersHere = selectedPlace
    ? ratings.filter((r) => r.placeId === selectedPlace.id && r.id !== selectedRating?.id && (r.userId === myId || follows.includes(r.userId)))
    : [];
  const carousel = pins
    .map((p) => ({ pin: p, place: places.find((pl) => pl.id === p.id)! }))
    .filter((x) => x.place)
    .sort((a, b) => Number(b.pin.score) - Number(a.pin.score));

  return (
    <View style={styles.screen}>
      <View style={styles.mapBox}>
        <PlacesMap pins={[...googlePins, ...pins]} selectedId={selectedId} onSelect={setSelectedId} />
      </View>

      {/* Search and filters float over the map, like a maps app. */}
      <View style={styles.top} pointerEvents="box-none">
        <View style={styles.search}>
          <Icon ios="magnifyingglass" android="search" size={20} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search places, food or areas"
            placeholderTextColor="#8C7B7F"
            accessibilityLabel="Search places"
            style={styles.searchInput}
          />
          {!!query && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} hitSlop={8}>
              <Icon ios="xmark.circle.fill" android="cancel" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <Segmented
          options={[
            { id: 'everyone', label: 'Everyone' },
            { id: 'me', label: 'Me' },
            { id: 'friends', label: 'Friends' },
          ]}
          value={filter}
          onChange={setFilter}
          style={styles.segment}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {NEEDS.map((n) => (
            <Chip key={n.id} label={n.label} active={needs.includes(n.id)} onPress={() => toggleNeed(n.id)} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.bottom} pointerEvents="box-none">
        {!selectedGoogle && !(selectedPlace && selectedRating) && (
          <View style={styles.legend}>
            <Legend color={colors.accent} label="Mine" />
            <Legend color={colors.friend} label="Friends" />
            {googlePins.length > 0 && <Legend color="#78716C" label="Not rated yet" />}
          </View>
        )}

        {selectedGoogle ? (
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <ScrollView style={styles.sheetScroll} contentContainerStyle={{ gap: 12 }}>
              <View style={styles.sheetHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>{selectedGoogle.name}</Text>
                  <Text style={text.meta}>
                    {selectedGoogle.address}
                    {selectedGoogle.primaryType ? ` · ${selectedGoogle.primaryType}` : ''}
                  </Text>
                  <Text style={[text.meta, { fontSize: 11 }]}>Place info: Google Maps</Text>
                </View>
                <IconButton ios="xmark" android="close" label="Close" onPress={() => setSelectedId(null)} size={34} />
              </View>
              <Text style={text.meta}>Nobody you follow has rated this place yet.</Text>
              <Button
                label="Be the first to rate it"
                onPress={() => {
                  const place = toAppPlace(selectedGoogle);
                  addPlace(place);
                  router.push({ pathname: '/rate', params: { place: place.id } });
                }}
              />
              <PlaceAlbum key={selectedGoogle.googlePlaceId} place={toAppPlace(selectedGoogle)} />
            </ScrollView>
          </View>
        ) : selectedPlace && selectedRating ? (
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <ScrollView style={styles.sheetScroll} contentContainerStyle={{ gap: 12 }}>
              <View style={styles.sheetHead}>
                <ScoreBadge score={String(selectedRating.score)} color={selectedPin?.mine ? colors.accent : colors.friend} size={52} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>{selectedPlace.name}</Text>
                  <Text style={text.meta}>
                    {selectedPlace.area} · {selectedPlace.cuisine}
                  </Text>
                  <Text style={[styles.tier, { color: scoreTier(selectedRating.score).color }]}>
                    {scoreTier(selectedRating.score).label}
                  </Text>
                </View>
                <IconButton ios="xmark" android="close" label="Close" onPress={() => setSelectedId(null)} size={34} />
              </View>

              <View style={styles.quote}>
                {rater ? <Avatar name={rater.name} color={rater.color} size={28} /> : <Avatar name={me.name} color={me.color} size={28} />}
                <View style={{ flex: 1 }}>
                  <Text style={styles.quoteWho}>{who}</Text>
                  <Text style={text.body}>{selectedRating.review ? `“${selectedRating.review}”` : 'No comment, just the score.'}</Text>
                </View>
              </View>
              {othersHere.length > 0 && (
                <Text style={text.meta}>
                  Also rated by{' '}
                  {othersHere
                    .map((r) => `${r.userId === myId ? 'you' : users.find((u) => u.id === r.userId)?.name.split(' ')[0]} (${r.score})`)
                    .join(', ')}
                </Text>
              )}
              <RatingDetailsView details={selectedRating.details} country={selectedPlace.country} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button
                  label={selectedPin?.mine ? 'Rate again' : 'Rate it too'}
                  onPress={() => router.push({ pathname: '/rate', params: { place: selectedPlace.id } })}
                  style={{ flex: 1 }}
                />
                <Button label="Group vote" variant="outline" onPress={() => router.push('/create-vote')} style={{ flex: 1 }} />
              </View>
              <PlaceAlbum key={selectedPlace.id} place={selectedPlace} />
            </ScrollView>
          </View>
        ) : carousel.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {carousel.map(({ pin, place }) => (
              <Pressable
                key={pin.id}
                accessibilityRole="button"
                accessibilityLabel={`${place.name}, ${pin.score}`}
                onPress={() => setSelectedId(pin.id)}
                style={styles.mini}>
                <PlaceCover cuisine={place.cuisine} height={60} compact style={{ width: 60 }} />
                <View style={{ flex: 1 }}>
                  <Text style={text.title} numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Text style={text.meta} numberOfLines={1}>
                    {place.area} · {place.cuisine}
                  </Text>
                  <Text style={[styles.miniTier, { color: pin.mine ? colors.accent : colors.friend }]}>
                    {pin.score} · {pin.mine ? 'you' : 'a friend'}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : q && googlePins.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {googlePlaces
              .filter((g) => googlePins.some((p) => p.id === `g:${g.googlePlaceId}`))
              .map((g) => (
                <Pressable
                  key={g.googlePlaceId}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.name}, not rated yet`}
                  onPress={() => setSelectedId(`g:${g.googlePlaceId}`)}
                  style={styles.mini}>
                  <View style={{ flex: 1 }}>
                    <Text style={text.title} numberOfLines={1}>
                      {g.name}
                    </Text>
                    <Text style={text.meta} numberOfLines={1}>
                      {g.address}
                    </Text>
                    <Text style={[styles.miniTier, { color: '#78716C' }]}>Not rated yet · Google Maps</Text>
                  </View>
                </Pressable>
              ))}
          </ScrollView>
        ) : (
          <View style={styles.empty}>
            <Text style={text.body}>
              {q ? `No places match “${query}”.` : 'No places match these filters yet.'}
              {googleError ? ` Could not load places from Google (${googleError}).` : ''}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  mapBox: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: 10, gap: 8, maxWidth: 560 },
  search: {
    marginHorizontal: 12,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    ...shadow.float,
  },
  searchInput: { flex: 1, height: '100%', fontSize: 15, color: colors.text, outlineWidth: 0 } as object,
  segment: { marginHorizontal: 12, backgroundColor: 'rgba(243,230,218,0.95)', ...shadow.card },
  chips: { gap: 8, paddingHorizontal: 12 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, paddingBottom: 12 },
  legend: {
    alignSelf: 'flex-start',
    marginLeft: 12,
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    ...shadow.card,
  },
  carousel: { gap: 10, paddingHorizontal: 12 },
  mini: {
    width: 270,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    ...shadow.float,
  },
  miniTier: { fontSize: 13, fontWeight: '800', marginTop: 3 },
  sheet: {
    marginHorizontal: 8,
    maxWidth: 520,
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingBottom: 4,
    ...shadow.float,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginVertical: 8 },
  sheetScroll: { maxHeight: 400 },
  sheetHead: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  tier: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  quote: { flexDirection: 'row', gap: 10, backgroundColor: colors.background, borderRadius: radius.md, padding: 12 },
  quoteWho: { fontSize: 12, fontWeight: '800', color: colors.muted, marginBottom: 2 },
  empty: { marginHorizontal: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, ...shadow.float },
});
