import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { colors, radius } from '@/src/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'quiet';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', style, disabled }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: colors.accent },
        variant === 'outline' && { borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface },
        variant === 'quiet' && { backgroundColor: 'transparent' },
        (pressed || disabled) && { opacity: 0.6 },
        style,
      ]}>
      <Text
        style={[
          styles.buttonText,
          { color: variant === 'primary' ? '#FFFFFF' : variant === 'outline' ? colors.accent : colors.muted },
          variant === 'quiet' && { textDecorationLine: 'underline', fontWeight: '500' },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active ? styles.chipOn : styles.chipOff]}>
      <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ScoreBadge({ score, color = colors.accent, size = 44 }: { score: string; color?: string; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, backgroundColor: color, borderRadius: size / 4 }]}>
      <Text style={[styles.badgeText, { fontSize: size / 2.6 }]}>{score}</Text>
    </View>
  );
}

export function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <Text style={[styles.badgeText, { fontSize: size / 2.4 }]}>{name.slice(0, 1)}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export const text = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  body: { fontSize: 14, color: colors.text },
});

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '700' },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  chipOff: { backgroundColor: colors.surface, borderColor: colors.inputBorder },
  chipText: { fontSize: 13, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  badge: { alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontWeight: '700' },
  section: { fontSize: 19, fontWeight: '700', color: colors.text, marginTop: 8 },
});
