import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CuisineIcon, cuisineLook } from '@/components/brand';
import { Avatar, Button, text } from '@/components/ui';
import { guidePlaces } from '@/src/data/guideRoutes';
import type { Place } from '@/src/data/sample';
import { googleEnabled, searchRestaurants, toAppPlace } from '@/src/places/google';
import { useStore } from '@/src/state/AppStore';
import { colors, radius } from '@/src/theme';

const SLOTS = 3;

// Start a group vote: pick friends from the app and type 3 real places.
export default function CreateVote() {
  const { places, users, friends: myFriends, createVote, addPlace } = useStore();
  const [title, setTitle] = useState('Dinner tonight');
  const [chosen, setChosen] = useState<(Place | null)[]>(Array(SLOTS).fill(null));
  const [invited, setInvited] = useState<string[]>(myFriends);

  const friendUsers = users.filter((u) => myFriends.includes(u.id));
  const toggleFriend = (id: string) => setInvited((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const picked = chosen.filter((p): p is Place => !!p);
  const ready = title.trim().length > 0 && picked.length === SLOTS && invited.length > 0;

  // Real places only: the guide's places and places found on Google Maps.
  const realPlaces = useMemo(() => {
    const byId = new Map<string, Place>();
    for (const p of [...guidePlaces, ...places.filter((p) => p.googlePlaceId)]) byId.set(p.id, p);
    return [...byId.values()];
  }, [places]);

  const start = () => {
    for (const p of picked) if (p.googlePlaceId) addPlace(p);
    const vote = createVote(
      title.trim(),
      picked.map((p) => p.id),
      invited,
    );
    router.replace(`/vote/${vote.id}`);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>What are we deciding?</Text>
      <TextInput value={title} onChangeText={setTitle} style={styles.input} accessibilityLabel="Vote title" />

      <Text style={styles.label}>Friends</Text>
      {friendUsers.length === 0 ? (
        <View style={styles.empty}>
          <Text style={text.body}>You have no friends in the app yet. Add your taste twins or other foodies as friends first.</Text>
          <Button label="Find friends in Explore" variant="outline" onPress={() => router.navigate('/explore')} />
        </View>
      ) : (
        <View style={styles.wrap}>
          {friendUsers.map((u) => (
            <Pressable
              key={u.id}
              accessibilityRole="button"
              accessibilityState={{ selected: invited.includes(u.id) }}
              onPress={() => toggleFriend(u.id)}
              style={[styles.friend, { opacity: invited.includes(u.id) ? 1 : 0.4 }]}>
              <Avatar name={u.name} color={u.color} size={44} />
              <Text style={{ fontSize: 12, color: colors.text }}>{u.name.split(' ')[0]}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.label}>3 places to choose from</Text>
      {chosen.map((p, i) => (
        <PlaceInput
          key={i}
          n={i + 1}
          value={p}
          options={realPlaces}
          exclude={picked.map((x) => x.id)}
          onChange={(v) => setChosen((cur) => cur.map((x, j) => (j === i ? v : x)))}
        />
      ))}

      <Button label="Start the vote" onPress={start} disabled={!ready} style={{ marginTop: 10 }} />
      {!ready && (
        <Text style={[text.meta, { textAlign: 'center' }]}>
          Choose {SLOTS} places and invite at least one friend.
        </Text>
      )}
    </ScrollView>
  );
}

// A text box that suggests real places as you type.
function PlaceInput({
  n,
  value,
  options,
  exclude,
  onChange,
}: {
  n: number;
  value: Place | null;
  options: Place[];
  exclude: string[];
  onChange: (p: Place | null) => void;
}) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ q: string; list: Place[] }>({ q: '', list: [] });
  const q = query.trim();

  useEffect(() => {
    if (!googleEnabled || q.length < 3) return;
    let live = true;
    const t = setTimeout(() => {
      searchRestaurants(q, { latitude: 41.015, longitude: 28.999 })
        .then((list) => live && setFound({ q, list: list.map(toAppPlace) }))
        .catch(() => live && setFound({ q, list: [] }));
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  if (value) {
    return (
      <View style={styles.chosen}>
        <View style={[styles.icon, { backgroundColor: cuisineLook(value.cuisine).color }]}>
          <CuisineIcon cuisine={value.cuisine} size={20} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={text.title}>{value.name}</Text>
          <Text style={text.meta}>
            {value.area} · {value.cuisine}
          </Text>
        </View>
        <Button label="Change" variant="quiet" onPress={() => onChange(null)} />
      </View>
    );
  }

  const lower = q.toLocaleLowerCase('tr');
  const local = q
    ? options.filter((p) => !exclude.includes(p.id) && `${p.name} ${p.area} ${p.cuisine}`.toLocaleLowerCase('tr').includes(lower))
    : [];
  const google = found.q === q ? found.list.filter((p) => !exclude.includes(p.id) && !local.some((l) => l.name === p.name)) : [];
  const results = [...local, ...google].slice(0, 6);

  return (
    <View style={{ gap: 6 }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={`Place ${n}: type a name, e.g. ${['Çiya', 'Karaköy Lokantası', 'Hafız Mustafa'][n - 1] ?? 'Hünkar'}`}
        placeholderTextColor="#8A7A7E"
        style={styles.input}
        accessibilityLabel={`Place ${n}`}
      />
      {results.map((p) => (
        <Pressable key={p.id} accessibilityRole="button" onPress={() => onChange(p)} style={styles.result}>
          <View style={[styles.icon, { backgroundColor: cuisineLook(p.cuisine).color }]}>
            <CuisineIcon cuisine={p.cuisine} size={18} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{p.name}</Text>
            <Text style={text.meta}>
              {p.area} · {p.cuisine}
            </Text>
          </View>
        </Pressable>
      ))}
      {q.length >= 2 && results.length === 0 && (
        <Text style={text.meta}>
          {googleEnabled ? 'Searching Google Maps…' : 'No match yet. Real places from Google Maps appear here once it is connected.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 6 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.text,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  friend: { alignItems: 'center', gap: 4, width: 64 },
  empty: { gap: 10, backgroundColor: colors.soft, borderRadius: radius.md, padding: 14 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: '#FFF9EE',
    borderWidth: 2,
    borderColor: colors.saffron,
  },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
