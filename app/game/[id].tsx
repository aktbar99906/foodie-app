import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import type { Dish } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

function roundName(size: number) {
  if (size === 2) return 'Final';
  if (size === 4) return 'Semi-final';
  if (size === 8) return 'Quarter-final';
  return `Round of ${size}`;
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function PlayGame() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { games, recordWin, results } = useStore();
  const game = games.find((g) => g.id === id);

  const [round, setRound] = useState<Dish[]>(() => (game ? shuffle(game.dishes) : []));
  const [index, setIndex] = useState(0);
  const [winners, setWinners] = useState<Dish[]>([]);
  const [champion, setChampion] = useState<Dish | null>(null);

  const leaderboard = useMemo(() => {
    const counts = (game && results[game.id]) || {};
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [game, results]);

  if (!game) {
    return (
      <View style={styles.center}>
        <Text>Game not found.</Text>
      </View>
    );
  }

  const pick = (dish: Dish) => {
    const next = [...winners, dish];
    if (index + 2 >= round.length) {
      if (next.length === 1) {
        setChampion(dish);
        recordWin(game.id, dish.name);
      } else {
        setRound(next);
        setIndex(0);
        setWinners([]);
      }
    } else {
      setIndex(index + 2);
      setWinners(next);
    }
  };

  const restart = () => {
    setRound(shuffle(game.dishes));
    setIndex(0);
    setWinners([]);
    setChampion(null);
  };

  if (champion) {
    return (
      <ScrollView contentContainerStyle={styles.content} style={{ backgroundColor: colors.background }}>
        <Stack.Screen options={{ title: game.title }} />
        <Text style={styles.kicker}>🏆 Your winner</Text>
        <View style={[styles.champ, { backgroundColor: champion.color }]}>
          {champion.photo && <Image source={{ uri: champion.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />}
          {champion.photo && <View style={styles.shade} />}
          <Text style={styles.champText}>{champion.name}</Text>
        </View>
        <Text style={styles.h2}>{champion.name} wins!</Text>
        {leaderboard.length > 0 && (
          <View style={{ alignSelf: 'stretch', gap: 4 }}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Most wins on this device</Text>
            {leaderboard.map(([name, wins]) => (
              <Text key={name} style={{ color: colors.muted }}>
                {name}: {wins}
              </Text>
            ))}
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Play again" variant="outline" onPress={restart} />
          <Button
            label="Share result"
            onPress={() => Share.share({ message: `My winner in "${game.title}": ${champion.name}` }).catch(() => {})}
          />
        </View>
        <Button label="Back to games" variant="quiet" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  const a = round[index];
  const b = round[index + 1];

  return (
    <ScrollView contentContainerStyle={styles.content} style={{ backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: game.title }} />
      <Text style={styles.kicker}>
        {roundName(round.length)} · match {index / 2 + 1} of {round.length / 2}
      </Text>
      <View style={styles.dots} accessibilityLabel={`Match ${index / 2 + 1} of ${round.length / 2}`}>
        {Array.from({ length: round.length / 2 }, (_, i) => (
          <View key={i} style={[styles.dot, i < index / 2 && styles.dotDone, i === index / 2 && styles.dotNow]} />
        ))}
      </View>
      <Text style={styles.h1}>Which would you eat?</Text>
      <Text style={styles.sub}>Tap the one you would order right now.</Text>
      <DishCard dish={a} onPress={() => pick(a)} />
      <View style={styles.vs}>
        <Text style={styles.vsText}>VS</Text>
      </View>
      <DishCard dish={b} onPress={() => pick(b)} />
      <Button label="Add or change dish photos" variant="quiet" onPress={() => router.push(`/game-photos/${game.id}`)} />
      <Text style={styles.credits} onPress={() => router.push('/photo-credits')}>
        Photo credits
      </Text>
    </ScrollView>
  );
}

function DishCard({ dish, onPress }: { dish: Dish; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Choose ${dish.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.dish, { backgroundColor: dish.color, opacity: pressed ? 0.85 : 1 }]}>
      {dish.photo && <Image source={{ uri: dish.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />}
      {dish.photo && <View style={styles.shade} />}
      <Text style={styles.dishName}>{dish.name}</Text>
      {!dish.photo && <View style={styles.dishBlob} />}
      {!dish.photo && <Text style={styles.dishNote}>No photo yet</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, alignItems: 'center', maxWidth: 560, width: '100%', alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  shade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,10,12,0.35)' },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: colors.accent },
  h1: { fontSize: 28, fontWeight: '900', color: colors.text, textAlign: 'center', letterSpacing: -0.5 },
  sub: { fontSize: 14, color: colors.muted, marginTop: -8, marginBottom: 4 },
  credits: { fontSize: 12, color: colors.muted, textAlign: 'center', textDecorationLine: 'underline' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 22, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotDone: { backgroundColor: colors.saffron },
  dotNow: { backgroundColor: colors.accent, width: 34 },
  dishBlob: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#FFFFFF', opacity: 0.1, right: -60, top: -80 },
  h2: { fontSize: 24, fontWeight: '700', color: colors.text, textAlign: 'center' },
  dish: { alignSelf: 'stretch', height: 210, borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' },
  dishName: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 },
  dishNote: { color: '#FFFFFF', opacity: 0.85, fontSize: 12 },
  vs: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -30,
    zIndex: 1,
    borderWidth: 3,
    borderColor: colors.background,
  },
  vsText: { color: '#FFFFFF', fontWeight: '800' },
  champ: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center', padding: 20, overflow: 'hidden', borderWidth: 6, borderColor: colors.saffron },
  champText: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', textAlign: 'center' },
});
