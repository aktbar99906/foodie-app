import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { colors } from '@/src/theme';
import type { LatLng, PlacesMapProps } from './PlacesMap.types';

const ISTANBUL = { latitude: 41.015, longitude: 28.999, latitudeDelta: 0.09, longitudeDelta: 0.09 };

// A route zooms in on its own stops.
function regionFor(points: LatLng[]) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  return {
    latitude: (Math.max(...lats) + Math.min(...lats)) / 2,
    longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2,
    latitudeDelta: Math.max((Math.max(...lats) - Math.min(...lats)) * 1.6, 0.01),
    longitudeDelta: Math.max((Math.max(...lngs) - Math.min(...lngs)) * 1.6, 0.01),
  };
}

// Phones: real map (Apple Maps on iPhone, Google Maps on Android).
export default function PlacesMap({ pins, selectedId, onSelect, path }: PlacesMapProps) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={path && path.length > 1 ? regionFor(path) : ISTANBUL}
      showsUserLocation={false}>
      {path && path.length > 1 && <Polyline coordinates={path} strokeColor={colors.dark} strokeWidth={4} />}
      {pins.map((p) => (
        <Marker
          key={p.id}
          coordinate={{ latitude: p.latitude, longitude: p.longitude }}
          onPress={() => onSelect(p.id)}
          tracksViewChanges={false}>
          <View
            style={[
              styles.pin,
              { backgroundColor: p.color ?? (p.mine ? colors.accent : colors.friend) },
              p.id === selectedId && styles.selected,
            ]}>
            <Text style={styles.pinText}>{p.score}</Text>
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  pin: {
    minWidth: 40,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.dark, borderWidth: 3 },
  pinText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
