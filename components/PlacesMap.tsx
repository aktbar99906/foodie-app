import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/src/theme';
import type { LatLng, PlacesMapProps } from './PlacesMap.types';

// Desktop browser: a simple map preview that places pins by their coordinates.
// A real web map (Google Maps JavaScript API) comes with the backend in phase 2.
const BOUNDS = { north: 41.05, south: 40.975, west: 28.96, east: 29.04 };

type Bounds = typeof BOUNDS;

// A route zooms in on its own stops, with some room around them.
function fit(points: LatLng[]): Bounds {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const latPad = Math.max((Math.max(...lats) - Math.min(...lats)) * 0.3, 0.004);
  const lngPad = Math.max((Math.max(...lngs) - Math.min(...lngs)) * 0.3, 0.004);
  return {
    north: Math.max(...lats) + latPad,
    south: Math.min(...lats) - latPad,
    west: Math.min(...lngs) - lngPad,
    east: Math.max(...lngs) + lngPad,
  };
}

export default function PlacesMap({ pins, selectedId, onSelect, path }: PlacesMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const b = path && path.length > 1 ? fit(path) : BOUNDS;
  const x = (longitude: number) => (longitude - b.west) / (b.east - b.west);
  const y = (latitude: number) => (b.north - latitude) / (b.north - b.south);
  const segments =
    path && size.width > 0
      ? path.slice(1).map((b, i) => {
          const a = path[i];
          const x1 = x(a.longitude) * size.width;
          const y1 = y(a.latitude) * size.height;
          const x2 = x(b.longitude) * size.width;
          const y2 = y(b.latitude) * size.height;
          const length = Math.hypot(x2 - x1, y2 - y1);
          const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
          return { key: i, left: (x1 + x2) / 2 - length / 2, top: (y1 + y2) / 2 - 2, length, angle };
        })
      : [];

  return (
    <View style={styles.wrap} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {!path && <View style={styles.water} />}
      <Text style={styles.note}>Map preview. The full map shows on phones.</Text>
      {segments.map((s) => (
        <View
          key={s.key}
          style={[styles.line, { left: s.left, top: s.top, width: s.length, transform: [{ rotate: `${s.angle}deg` }] }]}
        />
      ))}
      {pins.map((p) => {
        const left = x(p.longitude) * 100;
        const top = y(p.latitude) * 100;
        return (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`${p.name}, score ${p.score}`}
            onPress={() => onSelect(p.id)}
            style={[
              styles.pin,
              { left: `${left}%`, top: `${top}%`, backgroundColor: p.color ?? (p.mine ? colors.accent : colors.friend) },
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
  line: { position: 'absolute', height: 4, borderRadius: 2, backgroundColor: colors.dark, opacity: 0.7 },
  selected: { borderColor: colors.dark, borderWidth: 3 },
  pinText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
