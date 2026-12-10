import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, SectionTitle, text } from '@/components/ui';
import { useMyId, useStore } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

// Inbox: conversations, newest first, then friends to start one with.
export default function MessagesScreen() {
  const myId = useMyId();
  const { users, messages, unreadFrom, friends, incomingRequests, acceptFriendRequest, declineFriendRequest, cloud } = useStore();
  const askers = incomingRequests.map((id) => users.find((u) => u.id === id)).filter((u) => !!u);
  const convos = Object.entries(messages)
    .filter(([, list]) => list.length > 0)
    .map(([userId, list]) => ({ user: users.find((u) => u.id === userId), last: list[list.length - 1] }))
    .filter((c) => c.user)
    .sort((a, b) => b.last.at.localeCompare(a.last.at));
  // With real accounts you can only write to friends; the demo lets you write to every sample user.
  const others = users.filter((u) => u.id !== myId && !messages[u.id]?.length && (!cloud || friends.includes(u.id)));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {askers.length > 0 && <SectionTitle>Friend requests</SectionTitle>}
      {askers.map((u) => (
        <View key={u.id} style={styles.row}>
          <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${u.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <Avatar name={u.name} color={u.color} />
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{u.name}</Text>
              <Text style={text.meta}>@{u.handle} wants to be your friend</Text>
            </View>
          </Pressable>
          <Button label="Accept" onPress={() => acceptFriendRequest(u.id)} />
          <Button label="✕" variant="quiet" onPress={() => declineFriendRequest(u.id)} />
        </View>
      ))}

      {convos.length === 0 && <Text style={text.meta}>No messages yet. Start one from a foodie’s profile or below.</Text>}
      {convos.map(({ user, last }) => {
        const unread = unreadFrom(user!.id);
        return (
          <Pressable key={user!.id} accessibilityRole="link" onPress={() => router.push(`/chat/${user!.id}`)} style={styles.row}>
            <Avatar name={user!.name} color={user!.color} />
            <View style={{ flex: 1 }}>
              <Text style={[text.title, unread > 0 && { fontWeight: '900' }]}>{user!.name}</Text>
              <Text style={text.meta} numberOfLines={1}>
                {last.from === myId ? 'You: ' : ''}
                {last.text}
              </Text>
            </View>
            {unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread}</Text>
              </View>
            )}
          </Pressable>
        );
      })}

      {others.length > 0 && <SectionTitle>Start a conversation</SectionTitle>}
      {others.map((u) => (
        <Pressable key={u.id} accessibilityRole="link" onPress={() => router.push(`/chat/${u.id}`)} style={styles.row}>
          <Avatar name={u.name} color={u.color} />
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{u.name}</Text>
            <Text style={text.meta}>
              @{u.handle}
              {friends.includes(u.id) ? ' · friend' : ''}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  badge: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
});
