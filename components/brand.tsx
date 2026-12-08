import { SymbolView } from 'expo-symbols';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { colors } from '@/src/theme';

// The Eat&Meet mark: two plates meeting, the overlap holds the "&".
export function LogoMark({ size = 64 }: { size?: number }) {
  const d = size * 0.68;
  return (
    <View style={{ width: size, height: size * 0.78 }} accessibilityLabel="Eat&Meet logo">
      <View style={[styles.plate, { width: d, height: d, borderRadius: d / 2, backgroundColor: colors.accent, left: 0, top: 0 }]} />
      <View
        style={[
          styles.plate,
          { width: d, height: d, borderRadius: d / 2, backgroundColor: colors.saffron, right: 0, bottom: 0, opacity: 0.92 },
        ]}
      />
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: size * 0.36 }}>&</Text>
      </View>
    </View>
  );
}

export function Wordmark({ size = 28, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? '#FFFFFF' : colors.text;
  return (
    <Text style={{ fontSize: size, fontWeight: '900', color: ink, letterSpacing: -0.5 }}>
      Eat<Text style={{ color: colors.saffron }}>&</Text>Meet
    </Text>
  );
}

type Look = { icon: { ios: string; android: string; web: string }; color: string; tint: string; label: string };

const LOOKS: [RegExp, Look][] = [
  [/breakfast|kahvalt/i, look('sun.max.fill', 'egg_alt', '#E9862B', '#FFD08A', 'Breakfast')],
  [/coffee|kahve|cafe/i, look('cup.and.saucer.fill', 'local_cafe', '#7A4B32', '#D7A77E', 'Coffee')],
  [/dessert|baklava|boza|tatl|pastane/i, look('birthday.cake.fill', 'cake', '#C2416B', '#F7B6C8', 'Dessert')],
  [/bakery|fırın|simit/i, look('takeoutbag.and.cup.and.straw.fill', 'bakery_dining', '#B7791F', '#F6D58E', 'Bakery')],
  [/fish|balık|seafood/i, look('fish.fill', 'set_meal', '#1D6F91', '#8FD0E8', 'Fish')],
  [/kebab|döner|büryan|köfte|ocak|grill/i, look('flame.fill', 'kebab_dining', '#B23A1E', '#F59E7A', 'Grill')],
  [/meze|meyhane/i, look('wineglass.fill', 'tapas', '#7B2D5B', '#E2A3C7', 'Meze')],
  [/pilav|rice/i, look('takeoutbag.and.cup.and.straw.fill', 'rice_bowl', '#A16207', '#F3D28B', 'Pilav')],
  [/vegan|vegetarian/i, look('leaf.fill', 'eco', '#3F7D20', '#A9DB8C', 'Vegan')],
  [/burger/i, look('fork.knife', 'lunch_dining', '#9A3412', '#FDBA8C', 'Burger')],
  [/ottoman|anatolian|lokanta|turkish/i, look('fork.knife', 'soup_kitchen', '#8C2F39', '#F1A7A0', 'Turkish')],
];
const DEFAULT_LOOK = look('fork.knife', 'restaurant', colors.accent, '#F7B39F', 'Restaurant');

function look(ios: string, android: string, color: string, tint: string, label: string): Look {
  return { icon: { ios, android, web: android }, color, tint, label };
}

export function cuisineLook(cuisine: string): Look {
  return LOOKS.find(([re]) => re.test(cuisine))?.[1] ?? DEFAULT_LOOK;
}

export function CuisineIcon({ cuisine, size = 24, color = '#FFFFFF' }: { cuisine: string; size?: number; color?: string }) {
  return <SymbolView name={cuisineLook(cuisine).icon as any} tintColor={color} size={size} />;
}

// A cover picture for a place until real photos come from Google: the cuisine's colour and icon.
export function PlaceCover({
  cuisine,
  name,
  height = 120,
  style,
  compact = false,
}: {
  cuisine: string;
  name?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const l = cuisineLook(cuisine);
  return (
    <View style={[styles.cover, { height, backgroundColor: l.color }, style]}>
      <View style={[styles.blob, { backgroundColor: l.tint, width: height * 1.1, height: height * 1.1, borderRadius: height, right: -height * 0.3, top: -height * 0.45 }]} />
      <View style={[styles.blob, { backgroundColor: '#FFFFFF', opacity: 0.12, width: height * 0.7, height: height * 0.7, borderRadius: height, left: -height * 0.2, bottom: -height * 0.3 }]} />
      <View style={{ position: 'absolute', right: compact ? 0 : height * 0.18, top: 0, bottom: 0, left: compact ? 0 : undefined, alignItems: 'center', justifyContent: 'center' }}>
        <SymbolView name={l.icon as any} tintColor="#FFFFFF" size={compact ? height * 0.5 : height * 0.42} />
      </View>
      {!compact && (
        <View style={styles.coverText}>
          <Text style={styles.coverLabel}>{l.label}</Text>
          {name && (
            <Text style={styles.coverName} numberOfLines={2}>
              {name}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: { position: 'absolute' },
  cover: { borderRadius: 14, overflow: 'hidden', justifyContent: 'flex-end' },
  blob: { position: 'absolute', opacity: 0.55 },
  coverText: { padding: 12, maxWidth: '70%' },
  coverLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' },
  coverName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 2 },
});
