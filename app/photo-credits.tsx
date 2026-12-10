import { Stack } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { text } from '@/components/ui';
import { dishPhotoCredits } from '@/src/data/dishPhotos';
import { colors } from '@/src/theme';

// Authors and licenses of the built-in dish photos (all from Wikimedia Commons).
export default function PhotoCreditsScreen() {
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Photo credits' }} />
      <Text style={text.meta}>
        The dish photos in the built-in games come from Wikimedia Commons. They were cropped and resized. Tap a row to open
        the original photo and its license.
      </Text>
      {dishPhotoCredits.map((c) => (
        <Pressable key={c.dish} onPress={() => Linking.openURL(c.source)} style={styles.row} accessibilityRole="link">
          <Text style={text.title}>{c.dish}</Text>
          <View>
            <Text style={text.meta}>
              Photo: {c.author} · {c.license}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  row: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 2 },
});
