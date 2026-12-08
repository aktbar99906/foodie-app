import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CuisineIcon, cuisineLook, LogoMark, Wordmark } from '@/components/brand';
import { Button } from '@/components/ui';
import { colors } from '@/src/theme';
import { APP_VERSION } from '@/src/version';

export default function Welcome() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.hero}>
        <LogoMark size={128} />
        <Wordmark size={46} />
        <Text style={styles.tagline}>Rate the places you love, find people who eat like you, and settle food debates.</Text>
        <View style={styles.icons}>
          {['Breakfast', 'Kebab', 'Meze', 'Fish', 'Dessert', 'Coffee'].map((c) => (
            <View key={c} style={[styles.icon, { backgroundColor: cuisineLook(c).color }]}>
              <CuisineIcon cuisine={c} size={20} />
            </View>
          ))}
        </View>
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
  icons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tagline: { fontSize: 16, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  version: { textAlign: 'center', fontSize: 12, color: colors.muted },
  actions: { gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center', paddingBottom: 8 },
});
