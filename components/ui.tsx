import { ReactNode, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';

import { SymbolView } from 'expo-symbols';

import { colors, radius, shadow, type } from '@/src/theme';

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
    <View style={[styles.badge, { width: size, height: size, backgroundColor: color, borderRadius: size / 3.2 }]}>
      <Text style={[styles.badgeText, { fontSize: size / 2.4, fontWeight: '900' }]}>{score}</Text>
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

// A section heading with an optional line under it and an action on the right ("See all", "+ Route").
export function SectionHeader({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHead}>
      <View style={{ flex: 1 }}>
        <Text style={styles.section}>{title}</Text>
        {!!subtitle && <Text style={styles.sectionSub}>{subtitle}</Text>}
      </View>
      {action && onAction && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} style={styles.sectionAction}>
          <Text style={styles.sectionActionText}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

// Material Symbols on web and Android, SF Symbols on iPhone.
export function Icon({ ios, android, size = 20, color = colors.text }: { ios: string; android: string; size?: number; color?: string }) {
  return <SymbolView name={{ ios, android, web: android } as any} tintColor={color} size={size} />;
}

// A round button with only an icon, e.g. message or close.
export function IconButton({
  ios,
  android,
  label,
  onPress,
  tone = 'light',
  size = 40,
}: {
  ios: string;
  android: string;
  label: string;
  onPress: () => void;
  tone?: 'light' | 'dark' | 'accent';
  size?: number;
}) {
  const bg = tone === 'dark' ? colors.dark : tone === 'accent' ? colors.accent : colors.surface;
  const fg = tone === 'light' ? colors.text : '#FFFFFF';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        tone === 'light' && { borderWidth: 1, borderColor: colors.border },
        pressed && { opacity: 0.7 },
      ]}>
      <Icon ios={ios} android={android} size={size * 0.5} color={fg} />
    </Pressable>
  );
}

// Two to four options in one pill, e.g. Everyone / Me / Friends.
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.segment, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={[styles.segmentItem, on && styles.segmentOn]}>
            <Text style={[styles.segmentText, on && { color: colors.text }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A small tag, e.g. "Vegan" or "₺₺".
export function Tag({ label, tone = 'plain' }: { label: string; tone?: 'plain' | 'good' | 'warm' }) {
  const bg = tone === 'good' ? '#E3F1EE' : tone === 'warm' ? '#FDEFD9' : colors.soft;
  const fg = tone === 'good' ? colors.friend : tone === 'warm' ? '#9A5B00' : colors.text;
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      <Text style={[styles.tagText, { color: fg }]}>{label}</Text>
    </View>
  );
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
  chip: { height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  chipOff: { backgroundColor: colors.surface, borderColor: colors.border },
  chipText: { fontSize: 13, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(241,226,211,0.7)',
    padding: 14,
    ...shadow.card,
  },
  badge: { alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontWeight: '700' },
  section: { ...type.h2 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 14 },
  sectionSub: { fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 18 },
  sectionAction: { paddingVertical: 4 },
  sectionActionText: { color: colors.accent, fontWeight: '800', fontSize: 14 },
  segment: { flexDirection: 'row', backgroundColor: '#F3E6DA', borderRadius: radius.pill, padding: 3 },
  segmentItem: { flex: 1, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  segmentOn: { backgroundColor: colors.surface, ...shadow.card },
  segmentText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  tag: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  tagText: { fontSize: 12, fontWeight: '700' },
});

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secure?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoComplete?: 'name' | 'family-name' | 'email' | 'password' | 'new-password' | 'off';
  error?: string;
};

export function TextField({ label, value, onChangeText, placeholder, secure, keyboardType, autoComplete, error }: FieldProps) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ gap: 6 }}>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={[fieldStyles.box, !!error && { borderColor: '#B91C1C' }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#78716C"
          secureTextEntry={secure && hidden}
          keyboardType={keyboardType}
          autoCapitalize={keyboardType === 'email-address' || secure ? 'none' : 'words'}
          autoCorrect={false}
          autoComplete={autoComplete}
          accessibilityLabel={label}
          style={fieldStyles.input}
        />
        {secure && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden(!hidden)}
            style={fieldStyles.toggle}>
            <Text style={{ color: colors.accent, fontWeight: '600', fontSize: 13 }}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      {!!error && <Text style={fieldStyles.error}>{error}</Text>}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, height: '100%', paddingHorizontal: 12, fontSize: 15, color: colors.text },
  toggle: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  error: { color: '#B91C1C', fontSize: 13 },
});
