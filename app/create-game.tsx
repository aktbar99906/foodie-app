import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { DishPhotoButton } from '@/components/DishPhotoButton';
import { Button, Chip } from '@/components/ui';
import { toDishes } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { colors, dishPalette } from '@/src/theme';

const SIZES = [8, 16, 32, 64];

export default function CreateGame() {
  const { createGame } = useStore();
  const [title, setTitle] = useState('');
  const [size, setSize] = useState(8);
  const [names, setNames] = useState<string[]>(Array(8).fill(''));
  const [photos, setPhotos] = useState<(string | undefined)[]>([]);

  const changeSize = (n: number) => {
    setSize(n);
    setNames((cur) => Array.from({ length: n }, (_, i) => cur[i] ?? ''));
  };

  const filled = names.filter((n) => n.trim()).length;
  const ready = title.trim().length > 0 && filled === size;

  const publish = () => {
    const dishes = toDishes(names.map((n) => n.trim())).map((d, i) => (photos[i] ? { ...d, photo: photos[i] } : d));
    const game = createGame(title.trim(), dishes);
    router.replace(`/game/${game.id}`);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Game title</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Best street food in Izmir"
        placeholderTextColor="#78716C"
        style={styles.input}
        accessibilityLabel="Game title"
      />
      <Text style={styles.label}>Number of dishes</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {SIZES.map((n) => (
          <Chip key={n} label={String(n)} active={size === n} onPress={() => changeSize(n)} />
        ))}
      </View>
      <Text style={styles.label}>
        Dishes ({filled} of {size})
      </Text>
      <Text style={{ color: colors.muted, fontSize: 13 }}>Add a photo next to each dish (optional). Square photos look best.</Text>
      {names.map((n, i) => (
        <View key={i} style={styles.dishRow}>
          <DishPhotoButton
            photo={photos[i]}
            color={dishPalette[i % dishPalette.length]}
            label={n || `dish ${i + 1}`}
            size={46}
            onChange={(p) => setPhotos((cur) => Object.assign([...cur], { [i]: p }))}
          />
          <TextInput
            value={n}
            onChangeText={(v) => setNames((cur) => cur.map((x, j) => (j === i ? v : x)))}
            placeholder={`Dish ${i + 1}`}
            placeholderTextColor="#78716C"
            style={[styles.input, { flex: 1 }]}
            accessibilityLabel={`Dish ${i + 1}`}
          />
        </View>
      ))}
      <Button label="Publish and play" onPress={publish} disabled={!ready} />
      {!ready && <Text style={{ color: colors.muted, fontSize: 13 }}>Add a title and all {size} dishes to publish.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  dishRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
});
