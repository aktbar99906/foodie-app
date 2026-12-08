import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Place } from '@/src/data/sample';
import { googleEnabled, GooglePlace, photoUrl, placeDetails } from '@/src/places/google';
import { colors, dishPalette } from '@/src/theme';

// Photos of a place from Google Maps, with the credits Google asks for.
// Sample places, or no Google key yet: a coloured tile with the place's initial.
export function PlacePhotos({ place, google }: { place: Place; google?: GooglePlace }) {
  const [fetched, setFetched] = useState<{ id: string; place?: GooglePlace; failed?: boolean } | null>(null);
  const id = place.googlePlaceId;

  useEffect(() => {
    if (google || !googleEnabled || !id) return;
    let live = true;
    placeDetails(id)
      .then((g) => live && setFetched({ id, place: g }))
      .catch(() => live && setFetched({ id, failed: true }));
    return () => {
      live = false;
    };
  }, [id, google]);

  const mine = fetched && fetched.id === id ? fetched : null;
  const loaded = google ?? mine?.place;
  const failed = !!mine?.failed;

  const photos = loaded?.photos ?? [];
  if (photos.length === 0) {
    const tint = dishPalette[place.name.length % dishPalette.length];
    const note = !googleEnabled
      ? 'Photos appear once Google Maps is connected.'
      : failed
        ? 'Could not load photos from Google.'
        : place.googlePlaceId
          ? loaded
            ? 'No photos on Google yet.'
            : 'Loading photos…'
          : 'Sample place: no Google photos.';
    return (
      <View style={[styles.placeholder, { backgroundColor: tint }]}>
        <Text style={styles.initial}>{place.name.slice(0, 1)}</Text>
        <Text style={styles.placeholderNote}>{note}</Text>
      </View>
    );
  }

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {photos.map((p) => (
          <View key={p.name}>
            <Image source={{ uri: photoUrl(p, 600) }} style={styles.photo} accessibilityLabel={`Photo of ${place.name}`} />
            {p.authors[0] && (
              <Text style={styles.credit} numberOfLines={1}>
                Photo: {p.authors[0].name}
              </Text>
            )}
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        {loaded?.rating != null && (
          <Text style={styles.google}>
            Google ★ {loaded.rating.toFixed(1)} ({loaded.ratingCount ?? 0})
          </Text>
        )}
        {loaded?.mapsUri ? (
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(loaded.mapsUri!)}>
            <Text style={[styles.google, styles.link]}>Open in Google Maps</Text>
          </Pressable>
        ) : (
          <Text style={styles.google}>Google Maps</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { height: 120, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 12 },
  initial: { fontSize: 40, fontWeight: '800', color: 'rgba(255,255,255,0.9)' },
  placeholderNote: { fontSize: 12, color: '#FFFFFF', textAlign: 'center' },
  photo: { width: 200, height: 140, borderRadius: 14, backgroundColor: colors.border },
  credit: { width: 200, fontSize: 11, color: colors.muted, marginTop: 3 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, gap: 8, flexWrap: 'wrap' },
  google: { fontSize: 12, color: colors.muted },
  link: { color: colors.friend, fontWeight: '600' },
});
