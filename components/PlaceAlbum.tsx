import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Place } from '@/src/data/sample';
import { pickPlacePhotos } from '@/src/pickPhoto';
import { PlacePhoto, useStore } from '@/src/state/AppStore';
import { colors, radius } from '@/src/theme';

import { GoogleMapsPhotosButton, PlacePhotos } from './PlacePhotos';

// Adds photos to a place's album. The place is saved too, in case it came from Google.
export function useAddPlacePhotos(place: Place) {
  const { addPlacePhotos, addPlace } = useStore();
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const uris = await pickPlacePhotos();
      if (uris.length) {
        if (place.googlePlaceId) addPlace(place);
        addPlacePhotos(place.id, uris);
      }
    } catch {
      // picker closed or a file could not be read
    } finally {
      setBusy(false);
    }
  };
  return { add, busy };
}

// The photo part of a place card: people's own photos, plus a link to the place's photos on
// Google Maps (opened outside the app, so Google photos cost us nothing).
export function PlaceAlbum({ place }: { place: Place }) {
  const { placePhotos } = useStore();
  const photos = placePhotos[place.id] ?? [];
  const { add, busy } = useAddPlacePhotos(place);
  const [open, setOpen] = useState<number | null>(null);

  if (photos.length === 0) {
    return (
      <View style={{ gap: 8 }}>
        <PlacePhotos place={place} />
        <Pressable accessibilityRole="button" onPress={add} style={styles.addWide}>
          <Text style={styles.addWideText}>{busy ? 'Adding…' : '+ Add photos'}</Text>
          <Text style={styles.addHint}>Be the first to share a photo of this place</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.head}>
        <Text style={styles.title}>
          Photos · {photos.length}
        </Text>
        <Pressable accessibilityRole="link" onPress={() => router.push(`/album/${encodeURIComponent(place.id)}`)}>
          <Text style={styles.link}>See all</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Add photos" onPress={add} style={styles.addTile}>
          <Text style={styles.plus}>{busy ? '…' : '+'}</Text>
          <Text style={styles.addTileText}>Add photos</Text>
        </Pressable>
        {photos.slice(0, 12).map((p, i) => (
          <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${place.name}`} onPress={() => setOpen(i)}>
            <Image source={{ uri: p.uri }} style={styles.thumb} accessibilityIgnoresInvertColors />
          </Pressable>
        ))}
      </ScrollView>
      <GoogleMapsPhotosButton place={place} />
      <PhotoViewer photos={photos} index={open} onIndex={setOpen} placeId={place.id} />
    </View>
  );
}

// Full-screen photo viewer with previous / next.
export function PhotoViewer({
  photos,
  index,
  onIndex,
  placeId,
}: {
  photos: PlacePhoto[];
  index: number | null;
  onIndex: (i: number | null) => void;
  placeId: string;
}) {
  const { users, me, removePlacePhoto } = useStore();
  const p = index != null ? photos[index] : undefined;
  if (!p || index == null) return null;
  const who = p.by === me.id ? 'You' : (users.find((u) => u.id === p.by)?.name ?? 'A foodie');
  const date = new Date(p.at).toLocaleDateString();
  const go = (d: number) => onIndex((index + d + photos.length) % photos.length);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onIndex(null)}>
      <View style={styles.viewer}>
        <Image source={{ uri: p.uri }} style={styles.full} resizeMode="contain" accessibilityLabel={`Photo ${index + 1} of ${photos.length}`} />
        <View style={styles.bar}>
          <Text style={styles.barText}>
            {index + 1} / {photos.length} · {who} · {date}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {p.by === me.id && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  removePlacePhoto(placeId, p.id);
                  onIndex(photos.length > 1 ? Math.min(index, photos.length - 2) : null);
                }}
                style={styles.barBtn}>
                <Text style={styles.barBtnText}>Delete</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" onPress={() => onIndex(null)} style={styles.barBtn}>
              <Text style={styles.barBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
        {photos.length > 1 && (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous photo" onPress={() => go(-1)} style={[styles.nav, { left: 12 }]}>
              <Text style={styles.navText}>‹</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Next photo" onPress={() => go(1)} style={[styles.nav, { right: 12 }]}>
              <Text style={styles.navText}>›</Text>
            </Pressable>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  link: { color: colors.friend, fontWeight: '700', fontSize: 13 },
  thumb: { width: 110, height: 110, borderRadius: 12, backgroundColor: colors.border },
  addTile: {
    width: 110,
    height: 110,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { fontSize: 28, fontWeight: '800', color: colors.accent, lineHeight: 30 },
  addTileText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  addWide: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    backgroundColor: colors.soft,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 2,
  },
  addWideText: { fontSize: 15, fontWeight: '800', color: colors.accent },
  addHint: { fontSize: 12, color: colors.muted },
  viewer: { flex: 1, backgroundColor: 'rgba(10,6,8,0.95)', justifyContent: 'center' },
  full: { width: '100%', height: '80%' },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  barText: { color: '#FFFFFF', fontSize: 13, flex: 1 },
  barBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.15)' },
  barBtnText: { color: '#FFFFFF', fontWeight: '700' },
  nav: {
    position: 'absolute',
    top: '45%',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { color: '#FFFFFF', fontSize: 30, lineHeight: 32, fontWeight: '700' },
});
