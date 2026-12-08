import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { DishPhotoButton } from '@/components/DishPhotoButton';
import { text } from '@/components/ui';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

// Add or change the photo of each dish in a game.
export default function GamePhotosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { games, setDishPhoto } = useStore();
  const game = games.find((g) => g.id === id);
  if (!game) return <Text style={{ padding: 20 }}>Game not found.</Text>;
  const withPhoto = game.dishes.filter((d) => d.photo).length;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Dish photos' }} />
      <Text style={text.title}>{game.title}</Text>
      <Text style={text.meta}>
        {withPhoto} of {game.dishes.length} dishes have a photo. Tap a square to upload, press and hold to remove.
      </Text>
      <View style={styles.grid}>
        {game.dishes.map((d) => (
          <View key={d.name} style={styles.cell}>
            <DishPhotoButton photo={d.photo} color={d.color} label={d.name} size={150} onChange={(p) => setDishPhoto(game.id, d.name, p)} />
            <Text style={text.title} numberOfLines={1}>
              {d.name}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 },
  cell: { width: 150, gap: 6 },
});
