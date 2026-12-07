import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

// Tap places in the order you want to visit them. Places you rated come first.
export default function CreateRoute() {
  const { places, ratings, createRoute } = useStore();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [stops, setStops] = useState<string[]>([]);

  const rated = new Set(ratings.filter((r) => r.userId === ME).map((r) => r.placeId));
  const sorted = [...places].sort((a, b) => Number(rated.has(b.id)) - Number(rated.has(a.id)));
  const toggle = (id: string) => setStops((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const ready = title.trim().length > 0 && stops.length >= 2;

  const publish = () => {
    const route = createRoute(title.trim(), stops, note.trim());
    router.replace(`/route/${route.id}`);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Route name</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Karaköy breakfast tour"
        placeholderTextColor="#78716C"
        style={styles.input}
        accessibilityLabel="Route name"
      />
      <Text style={styles.label}>Tip for people who follow it</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="e.g. Go on a weekday morning"
        placeholderTextColor="#78716C"
        style={styles.input}
        accessibilityLabel="Tip"
      />
      <Text style={styles.label}>Stops ({stops.length})</Text>
      <Text style={text.meta}>Tap places in the order you visit them. Tap again to remove.</Text>
      {sorted.map((p) => {
        const n = stops.indexOf(p.id);
        return (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityState={{ selected: n >= 0 }}
            onPress={() => toggle(p.id)}
            style={[styles.place, n >= 0 && { borderColor: colors.accent }]}>
            <View style={[styles.num, n >= 0 && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
              <Text style={{ color: n >= 0 ? '#FFFFFF' : colors.muted, fontWeight: '700' }}>{n >= 0 ? n + 1 : '+'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{p.name}</Text>
              <Text style={text.meta}>
                {p.area} · {p.cuisine}
                {rated.has(p.id) ? ' · you rated it' : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
      <Button label="Publish route" onPress={publish} disabled={!ready} />
      {!ready && <Text style={[text.meta, { textAlign: 'center' }]}>Add a name and at least 2 stops.</Text>}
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
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  num: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
