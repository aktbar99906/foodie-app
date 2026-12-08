import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

// Lets the person pick a photo from their phone or computer, crops it square and shrinks it
// to 480 px, and returns it as a data URI so it can be saved with the game.
// Phase 2: upload to storage (Supabase) and keep only the URL.
export async function pickDishPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.9,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const ref = await ImageManipulator.manipulate(res.assets[0].uri).resize({ width: 480 }).renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  return out.base64 ? `data:image/jpeg;base64,${out.base64}` : out.uri;
}

// Several photos at once for a place's album: no cropping, longest side 1080 px.
// Phase 2: upload to storage (Supabase) and keep only the URLs.
export async function pickPlacePhotos(): Promise<string[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 0, // no limit
    quality: 0.9,
  });
  if (res.canceled || !res.assets?.length) return [];
  const out: string[] = [];
  for (const a of res.assets) {
    const wide = (a.width ?? 0) >= (a.height ?? 0);
    const ref = await ImageManipulator.manipulate(a.uri)
      .resize(wide ? { width: Math.min(1080, a.width || 1080) } : { height: Math.min(1080, a.height || 1080) })
      .renderAsync();
    const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.6, base64: true });
    out.push(saved.base64 ? `data:image/jpeg;base64,${saved.base64}` : saved.uri);
  }
  return out;
}
