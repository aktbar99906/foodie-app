import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, text } from '@/components/ui';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export default function RateScreen() {
  const { places, rate } = useStore();
  const [query, setQuery] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [score, setScore] = useState(8);
  const [review, setReview] = useState('');

  // Phase 2: this search calls Google Places so any restaurant in the world can be rated.
  const matches = places.filter((p) => `${p.name} ${p.area} ${p.cuisine}`.toLowerCase().includes(query.toLowerCase()));
  const chosen = places.find((p) => p.id === placeId);

  const save = () => {
    if (!placeId) return;
    rate(placeId, score, review.trim());
    router.back();
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Restaurant</Text>
      {chosen ? (
        <View style={styles.chosen}>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{chosen.name}</Text>
            <Text style={text.meta}>
              {chosen.area} · {chosen.cuisine}
            </Text>
          </View>
          <Button label="Change" variant="quiet" onPress={() => setPlaceId(null)} />
        </View>
      ) : (
        <>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search restaurants"
            placeholderTextColor="#78716C"
            style={styles.input}
            accessibilityLabel="Search restaurants"
          />
          {matches.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => setPlaceId(p.id)} style={styles.result}>
              <Text style={text.title}>{p.name}</Text>
              <Text style={text.meta}>
                {p.area} · {p.cuisine}
              </Text>
            </Pressable>
          ))}
        </>
      )}

      <Text style={styles.label}>Your score: {score} / 10</Text>
      <View style={styles.scores}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityState={{ selected: score === n }}
            onPress={() => setScore(n)}
            style={[styles.score, score === n && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
            <Text style={{ fontWeight: '700', color: score === n ? '#FFFFFF' : colors.text }}>{n}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Short review</Text>
      <TextInput
        value={review}
        onChangeText={setReview}
        placeholder="What should people order?"
        placeholderTextColor="#78716C"
        style={[styles.input, { height: 90, paddingTop: 10, textAlignVertical: 'top' }]}
        multiline
        accessibilityLabel="Short review"
      />
      <Button label="Save rating" onPress={save} disabled={!placeId} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 6 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.text,
  },
  result: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  scores: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  score: {
    width: 48,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
