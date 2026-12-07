import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, Chip, SectionTitle, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { meetsAll, Need, NEEDS, placeNeeds } from '@/src/logic/filters';
import { MIN_SHARED, tasteTwins } from '@/src/logic/tasteTwins';
import { placeStats, useStore } from '@/src/state/AppStore';
import { colors, radius } from '@/src/theme';

const openOnMap = (placeId: string) => router.navigate({ pathname: '/', params: { place: placeId } });

export default function ExploreScreen() {
  const { ratings, places, users, follows, toggleFollow, routes, savedRoutes, toggleSaveRoute } = useStore();
  const [needs, setNeeds] = useState<Need[]>([]);
  const toggleNeed = (n: Need) => setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  const needsByPlace = useMemo(() => placeNeeds(ratings), [ratings]);
  const fits = (placeId: string) => meetsAll(needsByPlace, placeId, needs);
  const placeName = (id: string) => places.find((p) => p.id === id)?.name ?? '';
  const userOf = (id: string) => users.find((u) => u.id === id);

  const twins = useMemo(() => tasteTwins(ratings, ME).slice(0, 3), [ratings]);

  const top = useMemo(() => {
    const stats = placeStats(ratings);
    return places
      .map((p) => {
        const s = stats.get(p.id);
        return { ...p, avg: s ? s.total / s.count : 0, count: s?.count ?? 0 };
      })
      .filter((p) => p.count > 0 && meetsAll(needsByPlace, p.id, needs))
      .sort((a, b) => b.avg - a.avg || b.count - a.count)
      .slice(0, 5);
  }, [ratings, places, needs, needsByPlace]);

  const foodies = users
    .filter((u) => u.id !== ME)
    .map((u) => ({ ...u, count: ratings.filter((r) => r.userId === u.id).length }));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.chips}>
        {NEEDS.map((n) => (
          <Chip key={n.id} label={n.label} active={needs.includes(n.id)} onPress={() => toggleNeed(n.id)} />
        ))}
      </View>

      <SectionTitle>Your taste twins</SectionTitle>
      <Text style={text.meta}>People who scored the places you both rated most like you did.</Text>
      {twins.length === 0 && (
        <Text style={text.meta}>Rate at least {MIN_SHARED} places that others rated too, and your twins show up here.</Text>
      )}
      {twins.map((t) => {
        const u = userOf(t.userId);
        if (!u) return null;
        const following = follows.includes(u.id);
        const picks = t.picks.filter((p) => fits(p.placeId)).slice(0, 3);
        return (
          <Card key={t.userId} style={{ gap: 10 }}>
            <View style={styles.row}>
              <Avatar name={u.name} color={u.color} />
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{u.name}</Text>
                <Text style={text.meta}>
                  {t.shared} places in common · @{u.handle}
                </Text>
              </View>
              <View style={styles.match}>
                <Text style={styles.matchValue}>{t.similarity}%</Text>
                <Text style={styles.matchLabel}>match</Text>
              </View>
            </View>
            {picks.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={styles.small}>{u.name.split(' ')[0]} recommends</Text>
                {picks.map((p) => (
                  <Pressable key={p.placeId} accessibilityRole="button" onPress={() => openOnMap(p.placeId)} style={styles.pick}>
                    <Text style={[text.body, { flex: 1 }]}>{placeName(p.placeId)}</Text>
                    <Text style={styles.pickScore}>{p.score}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={text.meta}>No new picks from {u.name.split(' ')[0]} for these filters.</Text>
            )}
            {!following && <Button label="Follow" variant="outline" onPress={() => toggleFollow(u.id)} />}
          </Card>
        );
      })}

      <View style={styles.sectionHead}>
        <SectionTitle>Foodie routes</SectionTitle>
        <Button label="+ Route" variant="outline" onPress={() => router.push('/create-route')} />
      </View>
      {routes
        .filter((r) => r.placeIds.every(fits))
        .map((r) => {
          const saved = savedRoutes.includes(r.id);
          const creator = r.creatorId === ME ? 'you' : `@${userOf(r.creatorId)?.handle}`;
          return (
            <Card key={r.id} style={{ gap: 8 }}>
              <Pressable accessibilityRole="link" onPress={() => router.push(`/route/${r.id}`)} style={{ gap: 6 }}>
                <Text style={text.title}>{r.title}</Text>
                <Text style={text.meta}>
                  {r.placeIds.length} stops · by {creator}
                </Text>
                <Text style={text.body}>{r.placeIds.map(placeName).join('  →  ')}</Text>
              </Pressable>
              <View style={styles.row}>
                <Button label="See on map" variant="outline" onPress={() => router.push(`/route/${r.id}`)} style={{ flex: 1 }} />
                <Button
                  label={saved ? 'Saved' : 'Save'}
                  variant={saved ? 'outline' : 'primary'}
                  onPress={() => toggleSaveRoute(r.id)}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          );
        })}

      <SectionTitle>Most recommended in Istanbul</SectionTitle>
      {top.length === 0 && <Text style={text.meta}>No places match these filters yet.</Text>}
      {top.map((p, i) => (
        <Pressable key={p.id} accessibilityRole="button" onPress={() => openOnMap(p.id)}>
          <Card style={styles.row}>
            <Text style={styles.rank}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{p.name}</Text>
              <Text style={text.meta}>
                {p.area} · {p.cuisine} · {p.count} {p.count === 1 ? 'rating' : 'ratings'}
              </Text>
            </View>
            <Text style={styles.avg}>{p.avg.toFixed(1)}</Text>
          </Card>
        </Pressable>
      ))}

      <SectionTitle>Foodies to follow</SectionTitle>
      {foodies.map((u) => {
        const following = follows.includes(u.id);
        return (
          <View key={u.id} style={styles.row}>
            <Avatar name={u.name} color={u.color} />
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{u.name}</Text>
              <Text style={text.meta}>
                @{u.handle} · {u.count} ratings · {u.bio}
              </Text>
            </View>
            <Button
              label={following ? 'Following' : 'Follow'}
              variant={following ? 'outline' : 'primary'}
              onPress={() => toggleFollow(u.id)}
              style={{ minWidth: 110 }}
            />
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  rank: { width: 24, fontSize: 18, fontWeight: '700', color: colors.accent },
  avg: { fontSize: 18, fontWeight: '700', color: colors.text },
  match: { alignItems: 'center', backgroundColor: colors.friend, borderRadius: radius.sm, paddingVertical: 6, paddingHorizontal: 10 },
  matchValue: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  matchLabel: { color: '#FFFFFF', fontSize: 11 },
  small: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  pickScore: { fontWeight: '700', color: colors.accent },
});
