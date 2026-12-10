// Built-in photos for the dishes in the sample games.
// Free-licensed photos from Wikimedia Commons, cropped to 480x360. Sources and authors: assets/dishes/sources.json.
import { Asset } from 'expo-asset';

const modules: Record<string, number> = {
  'İç Pilav': require('../../assets/dishes/ic-pilav.jpg'),
  'Humus': require('../../assets/dishes/humus.jpg'),
  'Lahmacun': require('../../assets/dishes/lahmacun.jpg'),
  'Mantı': require('../../assets/dishes/manti.jpg'),
  'İskender': require('../../assets/dishes/iskender.jpg'),
  'Karnıyarık': require('../../assets/dishes/karniyarik.jpg'),
  'İçli Köfte': require('../../assets/dishes/icli-kofte.jpg'),
  'Kuru Fasulye': require('../../assets/dishes/kuru-fasulye.jpg'),
  'Baklava': require('../../assets/dishes/baklava.jpg'),
  'Künefe': require('../../assets/dishes/kunefe.jpg'),
  'Sütlaç': require('../../assets/dishes/sutlac.jpg'),
  'Kazandibi': require('../../assets/dishes/kazandibi.jpg'),
  'Trileçe': require('../../assets/dishes/trilece.jpg'),
  'Aşure': require('../../assets/dishes/asure.jpg'),
  'Lokma': require('../../assets/dishes/lokma.jpg'),
  'Revani': require('../../assets/dishes/revani.jpg'),
  'Simit': require('../../assets/dishes/simit.jpg'),
  'Kokoreç': require('../../assets/dishes/kokorec.jpg'),
  'Midye Dolma': require('../../assets/dishes/midye-dolma.jpg'),
  'Balık Ekmek': require('../../assets/dishes/balik-ekmek.jpg'),
  'Islak Burger': require('../../assets/dishes/islak-burger.jpg'),
  'Tantuni': require('../../assets/dishes/tantuni.jpg'),
  'Kumpir': require('../../assets/dishes/kumpir.jpg'),
  'Börek': require('../../assets/dishes/borek.jpg'),
};

export type PhotoCredit = { dish: string; author: string; license: string; source: string };

export const dishPhotoCredits: PhotoCredit[] = [
  { dish: "İç Pilav", author: "E4024", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:İç_pilav.jpg" },
  { dish: "Humus", author: "Beyrouthhh at English Wikipedia", license: "CC BY 3.0", source: "https://commons.wikimedia.org/wiki/File:Lebanese_style_hummus.jpg" },
  { dish: "Lahmacun", author: "Rainer Zenz (assumed)", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Lahmacun.jpg" },
  { dish: "Mantı", author: "Kızılkum", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Kayseride_bir_restoranda_Kayseri_mantısı_(cropped).jpg" },
  { dish: "İskender", author: "Garrett Ziegler", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:İskender_Kebap.jpg" },
  { dish: "Karnıyarık", author: "William Neuheisel", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Karnıyarık_-_Lunch_at_Yanyali_Fehmi_Lokantasi_(6421044715).jpg" },
  { dish: "İçli Köfte", author: "Bazel", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Kibbeh3.jpg" },
  { dish: "Kuru Fasulye", author: "Miansari66", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Kuru_Fasulye...JPG" },
  { dish: "Baklava", author: "Sakaman", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Baklava(1).png" },
  { dish: "Künefe", author: "Basak", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Künefe_20230904.jpg" },
  { dish: "Sütlaç", author: "E4024", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Sütlaç_(Hamsiköy).jpg" },
  { dish: "Kazandibi", author: "Basak", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Kazandibi_2023.jpg" },
  { dish: "Trileçe", author: "Lorelei Norman", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:TresLechesCake.jpg" },
  { dish: "Aşure", author: "E4024", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Aşure.jpg" },
  { dish: "Lokma", author: "elif ayse", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Sam'dan_lokma_tatlisi.jpg" },
  { dish: "Revani", author: "stu_spivack", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Basboosa.jpg" },
  { dish: "Simit", author: "Andrey Filippov", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Simit,_Istanbul,_Turkey_(49579014147).jpg" },
  { dish: "Kokoreç", author: "Ankara", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Kokoreç.JPG" },
  { dish: "Midye Dolma", author: "E4024", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:A_plate_of_\"midye_dolma\".jpg" },
  { dish: "Balık Ekmek", author: "Shoestring (Wikivoyage)", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Fish_sandwich,_Istanbul,_Turkey.JPG" },
  { dish: "Islak Burger", author: "ISLAKUSER", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Islak_hamburger_istanbul_2023.jpg" },
  { dish: "Tantuni", author: "Joquee", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Tantuni_sokak_yemeği.jpg" },
  { dish: "Kumpir", author: "Mervat Salman", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Kumpir_-_Turkish_Cuisine.jpg" },
  { dish: "Börek", author: "AUTHOR", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Various_böreks_in_Turkey.jpg" },
];

const uris = new Map<string, string>();

/** The bundled photo of a dish by its name (case-insensitive), if there is one. */
export function builtInDishPhoto(name: string): string | undefined {
  const key = Object.keys(modules).find((k) => k.toLocaleLowerCase('tr') === name.trim().toLocaleLowerCase('tr'));
  if (!key) return undefined;
  if (!uris.has(key)) uris.set(key, Asset.fromModule(modules[key]).uri);
  return uris.get(key);
}
