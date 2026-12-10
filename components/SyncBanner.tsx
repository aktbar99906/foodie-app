import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/src/state/AppStore';

// A small bar at the top when the server could not load or save something. Tap to try again.
export function SyncBanner() {
  const { syncError, reload } = useStore();
  const insets = useSafeAreaInsets();
  if (!syncError) return null;
  return (
    <Pressable accessibilityRole="button" onPress={reload} style={[styles.bar, { top: insets.top + 4 }]}>
      <Text style={styles.text} numberOfLines={2}>
        {syncError} · Tap to try again
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 12, right: 12, backgroundColor: '#7F1D1D', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  text: { color: 'white', fontSize: 13, textAlign: 'center' },
});
