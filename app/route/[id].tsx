import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import PlacesMap from '@/components/PlacesMap';
import type { MapPin } from '@/components/PlacesMap.types';
import { Button, Card, text } from '@/components/ui';
import { GUIDE } from '@/src/data/guideRoutes';
import { ME } from '@/src/data/sample';
import { placeStats, useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export default function RouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { routes, places, users, ratings, savedRoutes, toggleSaveRoute } = useStore();
  const route = routes.find((r) => r.id === id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const stats = useMemo(() => placeStats(ratings), [ratings]);

  if (!route) return <Text style={{ padding: 20 }}>Route not found.</Text>;

  const stops = route.placeIds.flatMap((pid) => places.filter((p) => p.id === pid));
  const pins: MapPin[] = stops.map((p, i) => ({
    id: p.id,
    name: p.name,
    latitude: p.latitude,
    longitude: p.longitude,
    score: String(i + 1),
    mine: false,
    color: colors.accent,
  }));
  const creator = users.find((u) => u.id === route.creatorId);
  const saved = savedRoutes.includes(route.id);

  const share = () =>
    Share.share({
      // Phase 2: a real link that opens the route in the app.
      message: `${route.title}: ${stops.map((p, i) => `${i + 1}. ${p.name}`).join(', ')}`,
    }).catch(() => {});

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: route.title }} />
      <Text style={text.meta}>
        {stops.length} stops · by {route.creatorId === ME ? 'you' : route.creatorId === GUIDE ? 'Eat&Meet guide' : `@${creator?.handle}`}
      </Text>
      {!!route.note && <Text style={text.body}>{route.note}</Text>}

      <View style={styles.map}>
        <PlacesMap pins={pins} selectedId={selectedId} onSelect={setSelectedId} path={stops} />
      </View>

      {stops.map((p, i) => {
        const s = stats.get(p.id);
        return (
          <Card key={p.id} style={[styles.stop, selectedId === p.id && { borderColor: colors.accent }]}>
            <View style={styles.num}>
              <Text style={styles.numText}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{p.name}</Text>
              <Text style={text.meta}>
                {p.area} · {p.cuisine}
              </Text>
              {!!route.tips?.[i] && <Text style={[text.body, { marginTop: 4 }]}>{route.tips[i]}</Text>}
            </View>
            {s && <Text style={styles.avg}>{(s.total / s.count).toFixed(1)}</Text>}
          </Card>
        );
      })}

      <View style={styles.actions}>
        <Button
          label={saved ? 'Saved' : 'Save route'}
          variant={saved ? 'outline' : 'primary'}
          onPress={() => toggleSaveRoute(route.id)}
          style={{ flex: 1 }}
        />
        <Button label="Share" variant="outline" onPress={share} style={{ flex: 1 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, maxWidth: 720, width: '100%', alignSelf: 'center' },
  map: { height: 320, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  num: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#FFFFFF', fontWeight: '700' },
  avg: { fontSize: 18, fontWeight: '700', color: colors.text },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
