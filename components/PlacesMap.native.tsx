import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { colors } from '@/src/theme';
import type { PlacesMapProps } from './PlacesMap.types';

// Phones: real map (Apple Maps on iPhone, Google Maps on Android).
export default function PlacesMap({ pins, selectedId, onSelect }: PlacesMapProps) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={{ latitude: 41.015, longitude: 28.999, latitudeDelta: 0.09, longitudeDelta: 0.09 }}
      showsUserLocation={false}>
      {pins.map((p) => (
        <Marker
          key={p.id}
          coordinate={{ latitude: p.latitude, longitude: p.longitude }}
          onPress={() => onSelect(p.id)}
          tracksViewChanges={false}>
          <View
            style={[
              styles.pin,
              { backgroundColor: p.mine ? colors.accent : colors.friend },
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
