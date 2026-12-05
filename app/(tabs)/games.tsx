import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, text } from '@/components/ui';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export default function GamesScreen() {
  const { games, users } = useStore();

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[text.body, { color: colors.muted, flex: 1 }]}>
          Two dishes, one choice. The winner moves on until one is left.
        </Text>
        <Button label="Create game" onPress={() => router.push('/create-game')} />
      </View>
      {games.map((g) => {
        const creator = users.find((u) => u.id === g.creatorId);
        return (
          <Card key={g.id} style={styles.row}>
            <View style={styles.thumb}>
              {g.dishes.slice(0, 4).map((d) => (
                <View key={d.name} style={[styles.thumbCell, { backgroundColor: d.color }]} />
              ))}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{g.title}</Text>
              <Text style={text.meta}>
                {g.dishes.length} dishes · by @{creator?.handle ?? 'unknown'}
              </Text>
            </View>
            <Button label="Play" variant="outline" onPress={() => router.push(`/game/${g.id}`)} />
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' },
  thumbCell: { width: 32, height: 32 },
});
