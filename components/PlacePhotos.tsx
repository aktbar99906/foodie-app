import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Place } from '@/src/data/sample';
import { googleEnabled, GooglePlace, photoUrl, placeDetails } from '@/src/places/google';
import { colors } from '@/src/theme';

import { PlaceCover } from './brand';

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
  // Each photo Google serves is billed, so show one and load more only when asked.
  const [shown, setShown] = useState(1);
  if (photos.length === 0) {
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
      <View>
        <PlaceCover cuisine={place.cuisine} name={place.name} height={130} />
        <Text style={styles.credit}>{note}</Text>
      </View>
    );
  }

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {photos.slice(0, shown).map((p) => (
          <View key={p.name}>
            <Image source={{ uri: photoUrl(p, 600) }} style={styles.photo} accessibilityLabel={`Photo of ${place.name}`} />
            {p.authors[0] && (
              <Text style={styles.photoCredit} numberOfLines={1}>
                Photo: {p.authors[0].name}
              </Text>
            )}
          </View>
        ))}
        {photos.length > shown && (
          <Pressable accessibilityRole="button" onPress={() => setShown(photos.length)} style={styles.more}>
            <Text style={styles.moreText}>+{photos.length - shown} more photos</Text>
          </Pressable>
        )}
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
  more: { width: 120, height: 140, borderRadius: 14, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontWeight: '700', color: colors.text },
  photo: { width: 200, height: 140, borderRadius: 14, backgroundColor: colors.border },
  credit: { fontSize: 11, color: colors.muted, marginTop: 4 },
  photoCredit: { width: 200, fontSize: 11, color: colors.muted, marginTop: 3 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, gap: 8, flexWrap: 'wrap' },
  google: { fontSize: 12, color: colors.muted },
  link: { color: colors.friend, fontWeight: '600' },
});
