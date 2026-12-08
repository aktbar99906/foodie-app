import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CuisineIcon, cuisineLook, LogoMark, Wordmark } from '@/components/brand';
import { Button, Icon } from '@/components/ui';
import { colors, radius, shadow } from '@/src/theme';
import { APP_VERSION } from '@/src/version';

const PROPS = [
  { title: 'Rate and remember', body: 'Every place you score lands on your own food map.', ios: 'mappin.and.ellipse', android: 'pin_drop', color: colors.accent, tint: colors.soft },
  { title: 'Meet your taste twins', body: 'Find people who eat like you and follow their picks.', ios: 'person.2.fill', android: 'group', color: colors.friend, tint: '#E3F1EE' },
  { title: 'Play and decide', body: 'Food brackets and group votes end the “where do we eat?” debate.', ios: 'gamecontroller.fill', android: 'sports_esports', color: '#9A5B00', tint: '#FDEFD9' },
];

export default function Welcome() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.hero}>
        <LogoMark size={104} />
        <Wordmark size={46} />
        <Text style={styles.tagline}>Rate the places you love, find people who eat like you, and settle food debates.</Text>
        <View style={styles.icons}>
          {['Breakfast', 'Kebab', 'Meze', 'Fish', 'Dessert', 'Coffee'].map((c) => (
            <View key={c} style={[styles.icon, { backgroundColor: cuisineLook(c).color }]}>
              <CuisineIcon cuisine={c} size={20} />
            </View>
          ))}
        </View>
        <View style={styles.props}>
          {PROPS.map((p) => (
            <View key={p.title} style={styles.prop}>
              <View style={[styles.propIcon, { backgroundColor: p.tint }]}>
                <Icon ios={p.ios} android={p.android} size={20} color={p.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.propTitle}>{p.title}</Text>
                <Text style={styles.propBody}>{p.body}</Text>
              </View>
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
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, maxWidth: 420, alignSelf: 'center' },
  props: { alignSelf: 'stretch', gap: 10, marginTop: 14, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, ...shadow.card },
  prop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  propIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  propTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  propBody: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  icons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tagline: { fontSize: 16, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  version: { textAlign: 'center', fontSize: 12, color: colors.muted },
  actions: { gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center', paddingBottom: 8 },
});
