import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceAlbum } from '@/components/PlaceAlbum';
import PlacesMap from '@/components/PlacesMap';
import type { MapPin } from '@/components/PlacesMap.types';
import { RatingDetailsView } from '@/components/RatingDetailsView';
import { Button, Card, Chip, ScoreBadge, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { meetsAll, Need, NEEDS, placeNeeds } from '@/src/logic/filters';
import { googleEnabled, GooglePlace, nearbyRestaurants, toAppPlace } from '@/src/places/google';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

type Filter = 'everyone' | 'me' | 'friends';

export default function HomeScreen() {
  const { ratings, places, follows, users, addPlace } = useStore();
  // ?place=p4 opens the map on one place, e.g. the winner of a group vote.
  const { place: focusId } = useLocalSearchParams<{ place?: string }>();
  const [filter, setFilter] = useState<Filter>('everyone');
  const [needs, setNeeds] = useState<Need[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
  const [googleError, setGoogleError] = useState(false);
  useEffect(() => {
    if (!googleEnabled) return;
    nearbyRestaurants(41.025, 28.985)
      .then(setNearby)
      .catch(() => setGoogleError(true));
  }, []);

  const needsByPlace = useMemo(() => placeNeeds(ratings), [ratings]);
  const toggleNeed = (n: Need) => setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  // One pin per place: my rating wins, otherwise the latest friend's rating.
  const pins = useMemo(() => {
    const visible = ratings.filter((r) => {
      if (!meetsAll(needsByPlace, r.placeId, needs)) return false;
      const mine = r.userId === ME;
      const friend = follows.includes(r.userId);
      if (r.placeId === focusId && !mine && !friend) return true; // a group pick nobody I follow rated
      if (filter === 'me') return mine;
      if (filter === 'friends') return friend;
      return mine || friend;
    });
    const byPlace = new Map<string, (typeof visible)[number]>();
    for (const r of visible) {
      const cur = byPlace.get(r.placeId);
      if (!cur || (r.userId === ME && cur.userId !== ME)) byPlace.set(r.placeId, r);
    }
    return [...byPlace.values()].flatMap((r) => {
      const place = places.find((p) => p.id === r.placeId);
      if (!place) return [];
      const pin: MapPin & { ratingId: string } = {
        id: place.id,
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        score: String(r.score),
        mine: r.userId === ME,
        ratingId: r.id,
      };
      return [pin];
    });
  }, [ratings, places, follows, filter, needs, needsByPlace, focusId]);

  // Google places nobody I follow has rated yet. Hidden while a filter needs rating answers.
  const googlePins = useMemo(() => {
    if (filter !== 'everyone' || needs.length > 0) return [];
    const taken = new Set(pins.map((p) => places.find((pl) => pl.id === p.id)?.googlePlaceId).filter(Boolean));
    return nearby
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
  }, [nearby, pins, places, filter, needs]);

  const selectedGoogle = nearby.find((g) => `g:${g.googlePlaceId}` === selectedId && !pins.some((p) => p.id === selectedId));
  const selectedPin = pins.find((p) => p.id === selectedId);
  const selectedRating = selectedPin ? ratings.find((r) => r.id === selectedPin.ratingId) : undefined;
  const selectedPlace = selectedPin ? places.find((p) => p.id === selectedPin.id) : undefined;
  const who = selectedRating
    ? selectedRating.userId === ME
      ? 'You'
      : users.find((u) => u.id === selectedRating.userId)?.name
    : '';

  return (
    <View style={styles.screen}>
      <View style={styles.toolbar}>
        <View style={styles.chips}>
          <Chip label="Everyone" active={filter === 'everyone'} onPress={() => setFilter('everyone')} />
          <Chip label="Me" active={filter === 'me'} onPress={() => setFilter('me')} />
          <Chip label="Friends" active={filter === 'friends'} onPress={() => setFilter('friends')} />
        </View>
      </View>
      <View style={[styles.chips, { flexWrap: 'wrap' }]}>
        {NEEDS.map((n) => (
          <Chip key={n.id} label={n.label} active={needs.includes(n.id)} onPress={() => toggleNeed(n.id)} />
        ))}
      </View>

      <View style={styles.mapBox}>
        <PlacesMap pins={[...googlePins, ...pins]} selectedId={selectedId} onSelect={setSelectedId} />
        <View style={styles.legend}>
          <Legend color={colors.accent} label="My ratings" />
          <Legend color={colors.friend} label="Friends' ratings" />
          {googlePins.length > 0 && <Legend color="#78716C" label="Not rated yet" />}
        </View>
      </View>

      {selectedGoogle ? (
        <ScrollView style={styles.cardScroll}>
          <Card style={{ gap: 10 }}>
            <View style={styles.selected}>
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{selectedGoogle.name}</Text>
                <Text style={text.meta}>
                  {selectedGoogle.address}
                  {selectedGoogle.primaryType ? ` · ${selectedGoogle.primaryType}` : ''}
                </Text>
                <Text style={[text.meta, { fontSize: 11 }]}>Place info: Google Maps</Text>
              </View>
              <Button
                label="Rate it"
                onPress={() => {
                  const place = toAppPlace(selectedGoogle);
                  addPlace(place);
                  router.push({ pathname: '/rate', params: { place: place.id } });
                }}
              />
            </View>
            <PlaceAlbum key={selectedGoogle.googlePlaceId} place={toAppPlace(selectedGoogle)} />
          </Card>
        </ScrollView>
      ) : selectedPlace && selectedRating ? (
        <ScrollView style={styles.cardScroll}>
          <Card style={{ gap: 10 }}>
            <View style={styles.selected}>
              <ScoreBadge score={String(selectedRating.score)} color={selectedPin?.mine ? colors.accent : colors.friend} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{selectedPlace.name}</Text>
                <Text style={text.meta}>
                  {selectedPlace.area} · {selectedPlace.cuisine}
                </Text>
                <Text style={[text.body, { marginTop: 6 }]}>
                  {who}: “{selectedRating.review}”
                </Text>
                <RatingDetailsView details={selectedRating.details} country={selectedPlace.country} />
              </View>
            </View>
            <PlaceAlbum key={selectedPlace.id} place={selectedPlace} />
          </Card>
        </ScrollView>
      ) : (
        <Text style={styles.hint}>
          {pins.length + googlePins.length === 0 ? 'No places match these filters yet.' : 'Tap a pin to see the place.'}
          {googleError ? ' Could not load places from Google.' : ''}
        </Text>
      )}
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ fontSize: 12, color: colors.text }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: 16, gap: 12 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  chips: { flexDirection: 'row', gap: 8 },
  mapBox: { flex: 1, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, minHeight: 300 },
  legend: {
    position: 'absolute',
    left: 12,
    top: 12,
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  selected: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  cardScroll: { maxHeight: 380, flexGrow: 0 },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 14, paddingVertical: 12 },
});
