import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/src/theme';
import type { LatLng, PlacesMapProps } from './PlacesMap.types';

// Desktop browser: a simple map preview that places pins by their coordinates.
// A real web map (Google Maps JavaScript API) comes with the backend in phase 2.
// Extra room at the top and bottom keeps pins clear of the search bar and the place cards.
const BOUNDS = { north: 41.072, south: 40.962, west: 28.955, east: 29.045 };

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
  // Widen the city view when a pin lies outside it, e.g. a searched place in Maslak.
  const outside = pins.filter((p) => p.latitude > BOUNDS.north || p.latitude < BOUNDS.south || p.longitude < BOUNDS.west || p.longitude > BOUNDS.east);
  const b0 =
    path && path.length > 1
      ? fit(path)
      : outside.length > 0
        ? fit([...pins, { latitude: BOUNDS.north, longitude: BOUNDS.west }, { latitude: BOUNDS.south, longitude: BOUNDS.east }])
        : BOUNDS;
  // Keep searched pins below the search bar and filter chips.
  const b = outside.length > 0 && !(path && path.length > 1) ? { ...b0, north: b0.north + (b0.north - b0.south) * 0.3 } : b0;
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
      {/* A light sketch of Istanbul: the Bosphorus, the Golden Horn, a few parks and avenues. */}
      {!path && (
        <>
          <View style={[styles.road, { top: '38%', left: '-10%', width: '70%', transform: [{ rotate: '-8deg' }] }]} />
          <View style={[styles.road, { top: '62%', left: '-5%', width: '60%', transform: [{ rotate: '14deg' }] }]} />
          <View style={[styles.road, { top: '20%', left: '20%', width: '50%', transform: [{ rotate: '68deg' }] }]} />
          <View style={[styles.road, { top: '70%', left: '60%', width: '60%', transform: [{ rotate: '-24deg' }] }]} />
          <View style={[styles.road, { top: '45%', left: '62%', width: '50%', transform: [{ rotate: '80deg' }] }]} />
          <View style={[styles.park, { left: '30%', top: '30%', width: 70, height: 46 }]} />
          <View style={[styles.park, { left: '72%', top: '58%', width: 54, height: 60 }]} />
          <View style={[styles.park, { left: '8%', top: '74%', width: 80, height: 40 }]} />
          <View style={styles.water} />
          <View style={styles.horn} />
          <View style={styles.sea} />
        </>
      )}
      <Text style={styles.note}>Map preview · the full map shows on phones</Text>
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
            style={[styles.pinWrap, { left: `${left}%`, top: `${top}%`, zIndex: p.id === selectedId ? 2 : 1 }]}>
            <View
              style={[
                styles.pin,
                { backgroundColor: p.color ?? (p.mine ? colors.accent : colors.friend) },
                p.id === selectedId && styles.selected,
              ]}>
              <Text style={styles.pinText}>{p.score}</Text>
            </View>
            <View style={[styles.tip, { borderTopColor: p.id === selectedId ? colors.dark : '#FFFFFF' }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#F2EEE4', overflow: 'hidden' },
  water: {
    position: 'absolute',
    left: '55%',
    top: -60,
    width: '13%',
    height: '140%',
    backgroundColor: '#BFDCEB',
    transform: [{ rotate: '14deg' }],
  },
  horn: {
    position: 'absolute',
    left: '-10%',
    top: '50%',
    width: '68%',
    height: 22,
    backgroundColor: '#BFDCEB',
    transform: [{ rotate: '-22deg' }],
  },
  sea: { position: 'absolute', left: '-10%', right: '-10%', bottom: -40, height: '16%', backgroundColor: '#BFDCEB', transform: [{ rotate: '-4deg' }] },
  road: { position: 'absolute', height: 5, backgroundColor: '#FFFFFF', opacity: 0.9, borderRadius: 3 },
  park: { position: 'absolute', backgroundColor: '#D7E8C8', borderRadius: 18 },
  note: { position: 'absolute', right: 10, top: '46%', fontSize: 10, color: colors.muted, opacity: 0.8 },
  pinWrap: { position: 'absolute', alignItems: 'center', width: 60, marginLeft: -30, marginTop: -38 },
  pin: {
    minWidth: 40,
    height: 32,
    paddingHorizontal: 9,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  tip: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  line: { position: 'absolute', height: 4, borderRadius: 2, backgroundColor: colors.dark, opacity: 0.7 },
  selected: { borderColor: colors.dark, borderWidth: 3, transform: [{ scale: 1.15 }] },
  pinText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
