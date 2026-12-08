import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { PhotoViewer, useAddPlacePhotos } from '@/components/PlaceAlbum';
import { Button, text } from '@/components/ui';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

// A place's whole photo album, newest first.
export default function AlbumScreen() {
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = decodeURIComponent(raw);
  const { places, placePhotos } = useStore();
  const place = places.find((p) => p.id === id);
  const photos = placePhotos[id] ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const { width } = useWindowDimensions();
  const size = Math.floor((Math.min(width, 720) - 32 - 12) / 3);
  const { add, busy } = useAddPlacePhotos(place ?? { id, name: '', area: '', cuisine: '', country: 'TR', latitude: 0, longitude: 0 });

  if (!place) return <Text style={{ padding: 20 }}>Place not found.</Text>;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `${place.name} · photos` }} />
      <Text style={text.meta}>
        {photos.length} {photos.length === 1 ? 'photo' : 'photos'} · {place.area} · {place.cuisine}
      </Text>
      <Button label={busy ? 'Adding…' : '+ Add photos'} onPress={add} />
      <View style={styles.grid}>
        {photos.map((p, i) => (
          <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1}`} onPress={() => setOpen(i)}>
            <Image source={{ uri: p.uri }} style={{ width: size, height: size, borderRadius: 10, backgroundColor: colors.border }} />
          </Pressable>
        ))}
      </View>
      {photos.length === 0 && <Text style={text.meta}>No photos yet. Add the first one.</Text>}
      <PhotoViewer photos={photos} index={open} onIndex={setOpen} placeId={id} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
