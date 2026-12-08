// Eat&Meet guide routes: real, long-running Istanbul places, picked from food guides checked
// in December 2026 (Michelin Guide, Time Out Istanbul, Yummy Istanbul, Hürriyet Kelebek,
// yemek.com). Route texts and tips are our own. Positions are approximate until each place
// is linked to its Google Maps entry (phase 2). Check opening hours before going.

import type { Place, Route } from './sample';

export const GUIDE = 'guide'; // creatorId of routes made by the Eat&Meet team

const tr = (id: string, name: string, area: string, cuisine: string, latitude: number, longitude: number): Place => ({
  id,
  name,
  area,
  cuisine,
  country: 'TR',
  latitude,
  longitude,
});

export const guidePlaces: Place[] = [
  // Karaköy
  tr('k1', 'Namlı Gurme Karaköy', 'Karaköy', 'Breakfast & deli', 41.0237, 28.9768),
  tr('k2', 'Nato Lokantası', 'Karaköy', 'Esnaf lokantası', 41.0229, 28.9748),
  tr('k3', 'Köşkeroğlu Karaköy', 'Karaköy', 'Baklava', 41.0222, 28.9758),
  tr('k4', 'Karaköy Lokantası', 'Karaköy', 'Meze', 41.0243, 28.9787),
  // Kadıköy
  tr('kd1', 'Çiya Sofrası', 'Kadıköy', 'Anatolian', 40.9897, 29.0263),
  tr('kd2', 'Ekspres İnegöl Köftecisi', 'Kadıköy', 'Köfte', 40.9902, 29.0256),
  tr('kd3', 'Kadı Nimet', 'Kadıköy', 'Fish & meze', 40.9909, 29.0241),
  tr('kd4', 'Baylan Pastanesi', 'Kadıköy', 'Dessert', 40.9881, 29.0277),
  // Beşiktaş
  tr('b1', 'Çakmak Kahvaltı Salonu', 'Beşiktaş', 'Breakfast', 41.0437, 29.0061),
  tr('b2', 'Karadeniz Döner Asım Usta', 'Beşiktaş', 'Döner', 41.0429, 29.0049),
  tr('b3', 'Şairler Kahvesi Akaretler', 'Beşiktaş', 'Coffee', 41.0421, 29.0003),
  tr('b4', 'Feriye', 'Ortaköy', 'Ottoman cuisine', 41.0468, 29.0183),
  // Nişantaşı
  tr('n1', 'Delicatessen', 'Nişantaşı', 'Breakfast & bistro', 41.0507, 28.9929),
  tr('n2', 'Hünkar Lokantası', 'Nişantaşı', 'Ottoman cuisine', 41.0512, 28.9937),
  tr('n3', 'Mahir Lokantası', 'Nişantaşı', 'Esnaf lokantası', 41.0497, 28.9946),
  tr('n4', 'Lokanta Kru', 'Teşvikiye', 'Modern Turkish', 41.0521, 28.9958),
  // Fatih
  tr('f1', 'Siirt Şeref Büryan', 'Fatih', 'Büryan', 41.0168, 28.9521),
  tr('f2', 'Vefa Bozacısı', 'Vefa', 'Boza', 41.0158, 28.9583),
  tr('f3', 'Tarihi Sultanahmet Köftecisi Selim Usta', 'Sultanahmet', 'Köfte', 41.0086, 28.9764),
  tr('f4', 'Hafız Mustafa 1864', 'Sirkeci', 'Dessert', 41.0147, 28.9761),
];

export const guideRoutes: Route[] = [
  {
    id: 'g-karakoy',
    title: 'Karaköy: from breakfast to baklava',
    creatorId: GUIDE,
    placeIds: ['k1', 'k2', 'k3', 'k4'],
    note: 'A full day by the Golden Horn: a deli breakfast, a tradesmen’s lunch, baklava in the afternoon and meze at night.',
    tips: [
      'Breakfast plate with cheeses and cured meats from the deli counter.',
      'Pick two dishes from the trays, with rice and ayran.',
      'Pistachio baklava with a Turkish coffee.',
      'Cold meze to share; book ahead for dinner.',
    ],
  },
  {
    id: 'g-kadikoy',
    title: 'Kadıköy market crawl',
    creatorId: GUIDE,
    placeIds: ['kd1', 'kd2', 'kd3', 'kd4'],
    note: 'Four stops within a few streets of the Kadıköy market. Go hungry and share plates.',
    tips: [
      'Southeastern dishes from the counter; ask what is seasonal.',
      'İnegöl köfte with piyaz.',
      'A couple of meze and the fish of the day.',
      'Kup griye with tea to finish.',
    ],
  },
  {
    id: 'g-besiktas',
    title: 'Beşiktaş: breakfast street to the Bosphorus',
    creatorId: GUIDE,
    placeIds: ['b1', 'b2', 'b3', 'b4'],
    note: 'Start on the breakfast street in the çarşı, walk to Akaretler, end by the water in Ortaköy.',
    tips: [
      'Serpme kahvaltı with menemen; weekends get busy early.',
      'Döner in bread, a Beşiktaş classic.',
      'Turkish coffee on the terrace.',
      'Ottoman dishes by the Bosphorus; book for dinner.',
    ],
  },
  {
    id: 'g-nisantasi',
    title: 'Nişantaşı classics and new Turkish',
    creatorId: GUIDE,
    placeIds: ['n1', 'n2', 'n3', 'n4'],
    note: 'Old-school lokanta cooking and a modern Turkish dinner, all within a short walk.',
    tips: [
      'Breakfast with house-made cheese; tables fill early on weekdays.',
      'Hünkar beğendi or stuffed vegetables.',
      'Mumbar dolma if it is on; closed on Sundays.',
      'Seasonal small plates for dinner.',
    ],
  },
  {
    id: 'g-fatih',
    title: 'Fatih: büryan, boza and köfte',
    creatorId: GUIDE,
    placeIds: ['f1', 'f2', 'f3', 'f4'],
    note: 'From the Kadınlar Pazarı to Sirkeci through the old city. Best on a cool day.',
    tips: [
      'Büryan, slow-cooked lamb, early before it sells out.',
      'Boza with roasted chickpeas, a winter classic.',
      'Köfte with piyaz and pickled peppers.',
      'Baklava or sütlaç to end the day.',
    ],
  },
];
