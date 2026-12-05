import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/src/theme';
import type { PlacesMapProps } from './PlacesMap.types';

// Desktop browser: a simple map preview that places pins by their coordinates.
// A real web map (Google Maps JavaScript API) comes with the backend in phase 2.
const BOUNDS = { north: 41.05, south: 40.975, west: 28.96, east: 29.04 };

export default function PlacesMap({ pins, selectedId, onSelect }: PlacesMapProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.water} />
      <Text style={styles.note}>Map preview. The full map shows on phones.</Text>
      {pins.map((p) => {
        const left = ((p.longitude - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100;
        const top = ((BOUNDS.north - p.latitude) / (BOUNDS.north - BOUNDS.south)) * 100;
        return (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`${p.name}, score ${p.score}`}
            onPress={() => onSelect(p.id)}
            style={[
              styles.pin,
              { left: `${left}%`, top: `${top}%`, backgroundColor: p.mine ? colors.accent : colors.friend },
              p.id === selectedId && styles.selected,
            ]}>
            <Text style={styles.pinText}>{p.score}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#EEF0E6', overflow: 'hidden' },
  water: {
    position: 'absolute',
    left: '52%',
    top: -40,
    width: '14%',
    height: '130%',
    backgroundColor: '#CFE2EE',
    transform: [{ rotate: '12deg' }],
  },
  note: { position: 'absolute', right: 10, bottom: 8, fontSize: 11, color: colors.muted },
  pin: {
    position: 'absolute',
    minWidth: 44,
    height: 32,
    paddingHorizontal: 8,
    marginLeft: -22,
    marginTop: -32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.dark, borderWidth: 3 },
  pinText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
