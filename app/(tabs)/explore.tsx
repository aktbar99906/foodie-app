import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, SectionTitle, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { placeStats, useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export default function ExploreScreen() {
  const { ratings, places, users, follows, toggleFollow } = useStore();

  const top = useMemo(() => {
    const stats = placeStats(ratings);
    return places
      .map((p) => {
        const s = stats.get(p.id);
        return { ...p, avg: s ? s.total / s.count : 0, count: s?.count ?? 0 };
      })
      .filter((p) => p.count > 0)
      .sort((a, b) => b.avg - a.avg || b.count - a.count)
      .slice(0, 5);
  }, [ratings, places]);

  const foodies = users
    .filter((u) => u.id !== ME)
    .map((u) => ({ ...u, count: ratings.filter((r) => r.userId === u.id).length }));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <SectionTitle>Most recommended in Istanbul</SectionTitle>
      {top.map((p, i) => (
        <Card key={p.id} style={styles.row}>
          <Text style={styles.rank}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{p.name}</Text>
            <Text style={text.meta}>
              {p.area} · {p.cuisine} · {p.count} {p.count === 1 ? 'rating' : 'ratings'}
            </Text>
          </View>
          <Text style={styles.avg}>{p.avg.toFixed(1)}</Text>
        </Card>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rank: { width: 24, fontSize: 18, fontWeight: '700', color: colors.accent },
  avg: { fontSize: 18, fontWeight: '700', color: colors.text },
});
