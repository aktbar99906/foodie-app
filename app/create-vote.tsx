import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar, Button, Chip, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

const MIN = 3;
const MAX = 5;

export default function CreateVote() {
  const { places, users, follows, createVote } = useStore();
  const [title, setTitle] = useState('Dinner tonight');
  const [picked, setPicked] = useState<string[]>([]);
  const [friends, setFriends] = useState<string[]>(follows);

  const togglePlace = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < MAX ? [...cur, id] : cur));
  const toggleFriend = (id: string) => setFriends((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const ready = title.trim().length > 0 && picked.length >= MIN && friends.length > 0;

  const start = () => {
    const vote = createVote(title.trim(), picked, friends);
    router.replace(`/vote/${vote.id}`);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={styles.label}>What are we deciding?</Text>
      <TextInput value={title} onChangeText={setTitle} style={styles.input} accessibilityLabel="Vote title" />

      <Text style={styles.label}>Friends</Text>
      <View style={styles.wrap}>
        {users
          .filter((u) => u.id !== ME)
          .map((u) => (
            <Pressable
              key={u.id}
              accessibilityRole="button"
              accessibilityState={{ selected: friends.includes(u.id) }}
              onPress={() => toggleFriend(u.id)}
              style={[styles.friend, { opacity: friends.includes(u.id) ? 1 : 0.4 }]}>
              <Avatar name={u.name} color={u.color} size={44} />
              <Text style={{ fontSize: 12, color: colors.text }}>{u.name.split(' ')[0]}</Text>
            </Pressable>
          ))}
      </View>

      <Text style={styles.label}>
        Places ({picked.length} of {MIN} to {MAX})
      </Text>
      <View style={styles.wrap}>
        {places.map((p) => (
          <Chip key={p.id} label={p.name} active={picked.includes(p.id)} onPress={() => togglePlace(p.id)} />
        ))}
      </View>

      <Button label="Start the vote" onPress={start} disabled={!ready} style={{ marginTop: 10 }} />
      {!ready && (
        <Text style={[text.meta, { textAlign: 'center' }]}>
          Pick {MIN} to {MAX} places and at least one friend.
        </Text>
      )}
    </ScrollView>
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
});
