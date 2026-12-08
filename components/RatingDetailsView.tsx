import { StyleSheet, Text, View } from 'react-native';

import { priceLabel } from '@/src/currency';
import type { RatingDetails } from '@/src/data/sample';
import { colors, radius } from '@/src/theme';

// Under a rating: location and value as small meters, then the price and only the facilities the place has.
export function RatingDetailsView({ details, country }: { details?: RatingDetails; country?: string }) {
  if (!details) return null;
  const has = [
    details.playground && 'Playground',
    details.parking && 'Parking',
    details.vegan && 'Vegan options',
    details.glutenFree && 'Gluten-free',
  ].filter(Boolean) as string[];
  return (
    <View style={styles.wrap}>
      <View style={styles.meters}>
        <Meter label="Location" value={details.location} />
        <Meter label="Value" value={details.value} />
        <View style={styles.price}>
          <Text style={styles.priceText}>{priceLabel(details.priceLevel, country)}</Text>
        </View>
      </View>
      {has.length > 0 && (
        <View style={styles.row}>
          {has.map((label) => (
            <View key={label} style={styles.pill}>
              <Text style={styles.text}>✓ {label}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.meter} accessibilityLabel={`${label} ${value} out of 10`}>
      <Text style={styles.meterLabel}>
        {label} <Text style={styles.meterValue}>{value}</Text>
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${value * 10}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginTop: 8 },
  meters: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  meter: { flex: 1, gap: 4 },
  meterLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  meterValue: { color: colors.text, fontWeight: '800' },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: colors.saffron },
  price: { borderRadius: radius.pill, backgroundColor: colors.soft, paddingHorizontal: 10, paddingVertical: 3 },
  priceText: { fontSize: 12, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { borderRadius: radius.pill, backgroundColor: '#E3F1EE', paddingVertical: 3, paddingHorizontal: 9 },
  text: { fontSize: 12, color: colors.friend, fontWeight: '700' },
});
