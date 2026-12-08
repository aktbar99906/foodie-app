import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Place } from '@/src/data/sample';
import { googleMapsLink } from '@/src/places/google';
import { colors, radius } from '@/src/theme';

import { PlaceCover } from './brand';

// A place with no photos from our users yet: its cover tile, plus a button that opens the
// place in Google Maps to see photos there. Google photos are not loaded in the app, because
// each one is billed and the cost grows with every user.
export function PlacePhotos({ place }: { place: Place }) {
  return (
    <View style={{ gap: 8 }}>
      <PlaceCover cuisine={place.cuisine} name={place.name} height={130} />
      <GoogleMapsPhotosButton place={place} />
    </View>
  );
}

export function GoogleMapsPhotosButton({ place }: { place: Place }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`See photos of ${place.name} on Google Maps`}
      onPress={() => Linking.openURL(googleMapsLink(place))}
      style={styles.btn}>
      <Text style={styles.pin}>📍</Text>
      <Text style={styles.text}>See photos on Google Maps</Text>
      <Text style={styles.arrow}>↗</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pin: { fontSize: 15 },
  text: { flex: 1, fontWeight: '700', color: colors.text },
  arrow: { color: colors.muted, fontWeight: '700' },
});
