import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { colors, dishPalette } from '@/src/theme';
import { APP_VERSION } from '@/src/version';

export default function Welcome() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.hero}>
        <View style={styles.tiles}>
          {dishPalette.slice(0, 4).map((c) => (
            <View key={c} style={[styles.tile, { backgroundColor: c }]} />
          ))}
        </View>
        <Text style={styles.logo}>{'Eat&Meet'}</Text>
        <Text style={styles.tagline}>Rate the places you love, see where your friends eat, and settle food debates.</Text>
      </View>
      <View style={styles.actions}>
        <Button label="Register" onPress={() => router.push('/register')} />
        <Button label="Sign in" variant="outline" onPress={() => router.push('/sign-in')} />
        <Text style={styles.version}>App version {APP_VERSION}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: 24, justifyContent: 'space-between' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, maxWidth: 420, alignSelf: 'center' },
  tiles: { width: 112, height: 112, borderRadius: 28, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: 56, height: 56 },
  logo: { fontSize: 44, fontWeight: '800', color: colors.text },
  tagline: { fontSize: 16, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  version: { textAlign: 'center', fontSize: 12, color: colors.muted },
  actions: { gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center', paddingBottom: 8 },
});
