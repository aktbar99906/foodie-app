import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar, Button, text } from '@/components/ui';
import { useMyId, useStore } from '@/src/state/AppStore';
import { colors, radius } from '@/src/theme';

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// One conversation with another foodie.
export default function ChatScreen() {
  const myId = useMyId();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { users, messages, sendMessage, markRead, cloud, friends } = useStore();
  const user = users.find((u) => u.id === id);
  const convo = messages[id] ?? [];
  const [draft, setDraft] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    markRead(id);
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [id, convo.length, markRead]);

  if (!user) return <Text style={{ padding: 20 }}>Conversation not found.</Text>;
  const first = user.name.split(' ')[0];
  const canWrite = !cloud || friends.includes(user.id);

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    sendMessage(user.id, t);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${user.id}`)} style={styles.headerTitle}>
              <Avatar name={user.name} color={user.color} size={32} />
              <Text style={text.title}>{user.name}</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView ref={scroll} contentContainerStyle={styles.list}>
        {convo.length === 0 && (
          <View style={styles.empty}>
            <Avatar name={user.name} color={user.color} size={64} />
            <Text style={text.title}>Say hi to {first}</Text>
            <Text style={[text.meta, { textAlign: 'center' }]}>Ask for a recommendation or plan a meal together.</Text>
            <View style={styles.starters}>
              {[`Hi ${first}! What should I order at your favourite place?`, 'Want to grab dinner this week?'].map((s) => (
                <Pressable key={s} accessibilityRole="button" onPress={() => setDraft(s)} style={styles.starter}>
                  <Text style={text.body}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        {convo.map((m) => {
          const mine = m.from === myId;
          return (
            <View key={m.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.msg, mine && { color: '#FFFFFF' }]}>{m.text}</Text>
              <Text style={[styles.time, mine && { color: 'rgba(255,255,255,0.8)' }]}>{time(m.at)}</Text>
            </View>
          );
        })}
      </ScrollView>
      {!canWrite && (
        <Text style={[text.meta, { textAlign: 'center', padding: 12 }]}>
          You can message {first} once you are friends. Open their profile and tap Add friend.
        </Text>
      )}
      <View style={[styles.composer, !canWrite && { display: 'none' }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={`Message ${first}`}
          placeholderTextColor="#8A7A7E"
          style={styles.input}
          accessibilityLabel={`Message ${first}`}
          onSubmitEditing={send}
          returnKeyType="send"
        />
        <Button label="Send" onPress={send} disabled={!draft.trim()} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  list: { padding: 16, gap: 8, flexGrow: 1 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 40 },
  starters: { gap: 8, marginTop: 8, width: '100%' },
  starter: { backgroundColor: colors.soft, borderRadius: radius.md, padding: 12 },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.accent, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  msg: { fontSize: 15, color: colors.text },
  time: { fontSize: 11, color: colors.muted, alignSelf: 'flex-end' },
  composer: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
});
