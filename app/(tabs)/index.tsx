import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import PlacesMap from '@/components/PlacesMap';
import type { MapPin } from '@/components/PlacesMap.types';
import { RatingDetailsView } from '@/components/RatingDetailsView';
import { Button, Card, Chip, ScoreBadge, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

type Filter = 'everyone' | 'me' | 'friends';

export default function HomeScreen() {
  const { ratings, places, follows, users } = useStore();
  const [filter, setFilter] = useState<Filter>('everyone');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // One pin per place: my rating wins, otherwise the latest friend's rating.
  const pins = useMemo(() => {
    const visible = ratings.filter((r) => {
      const mine = r.userId === ME;
      const friend = follows.includes(r.userId);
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
  }, [ratings, places, follows, filter]);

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
        <Button label="+ Rate" onPress={() => router.push('/rate')} />
      </View>

      <View style={styles.mapBox}>
        <PlacesMap pins={pins} selectedId={selectedId} onSelect={setSelectedId} />
        <View style={styles.legend}>
          <Legend color={colors.accent} label="My ratings" />
          <Legend color={colors.friend} label="Friends' ratings" />
        </View>
      </View>

      {selectedPlace && selectedRating ? (
        <Card style={styles.selected}>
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
        </Card>
      ) : (
        <Text style={styles.hint}>Tap a pin to see the rating.</Text>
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
  hint: { textAlign: 'center', color: colors.muted, fontSize: 14, paddingVertical: 12 },
});
