import { StyleSheet, Text, View } from 'react-native';

import { priceLabel } from '@/src/currency';
import type { RatingDetails } from '@/src/data/sample';
import { colors, radius } from '@/src/theme';

// Small pills under a rating: location, value for money, price level and facilities.
export function RatingDetailsView({ details, country }: { details?: RatingDetails; country?: string }) {
  if (!details) return null;
  const items = [
    `Location ${details.location}/10`,
    `Value ${details.value}/10`,
    priceLabel(details.priceLevel, country),
    `Playground: ${details.playground ? 'Yes' : 'No'}`,
    `Parking: ${details.parking ? 'Yes' : 'No'}`,
    ...(details.vegan !== undefined ? [`Vegan: ${details.vegan ? 'Yes' : 'No'}`] : []),
    ...(details.glutenFree !== undefined ? [`Gluten-free: ${details.glutenFree ? 'Yes' : 'No'}`] : []),
  ];
  return (
    <View style={styles.row}>
      {items.map((label) => (
        <View key={label} style={styles.pill}>
          <Text style={styles.text}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  pill: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  text: { fontSize: 12, color: colors.text },
});
