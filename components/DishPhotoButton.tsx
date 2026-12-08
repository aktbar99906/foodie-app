import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { pickDishPhoto } from '@/src/pickPhoto';
import { colors } from '@/src/theme';

// A square photo slot: shows the photo, or "+ Photo" to upload one.
export function DishPhotoButton({
  photo,
  color,
  label,
  onChange,
  size = 56,
}: {
  photo?: string;
  color: string;
  label: string;
  onChange: (photo: string | undefined) => void;
  size?: number;
}) {
  const [busy, setBusy] = useState(false);
  const choose = async () => {
    setBusy(true);
    try {
      const p = await pickDishPhoto();
      if (p) onChange(p);
    } catch {
      // picker closed or the image could not be read: keep the old photo
    } finally {
      setBusy(false);
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={photo ? `Change photo of ${label}` : `Upload a photo of ${label}`}
      onPress={choose}
      onLongPress={() => onChange(undefined)}
      style={[styles.slot, { width: size, height: size, backgroundColor: photo ? colors.border : color }]}>
      {photo ? (
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.plus}>{busy ? '…' : '+'}</Text>
          <Text style={styles.small}>Photo</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  plus: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 22 },
  small: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
});
