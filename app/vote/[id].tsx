import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, text } from '@/components/ui';
import { useMyId, useStore, voteCounts, voteWinner } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export default function VoteScreen() {
  const myId = useMyId();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { votes, places, users, castVote, closeVote } = useStore();
  const vote = votes.find((v) => v.id === id);
  if (!vote) return <Text style={{ padding: 20 }}>Vote not found.</Text>;

  const counts = voteCounts(vote);
  const total = Object.keys(vote.votes).length;
  const everyoneVoted = vote.memberIds.every((m) => vote.votes[m]);
  const done = vote.closed || everyoneVoted;
  const winnerId = done ? voteWinner(vote) : undefined;
  const winner = places.find((p) => p.id === winnerId);
  const myVote = vote.votes[myId];
  const nameOf = (uid: string) => (uid === myId ? 'You' : (users.find((u) => u.id === uid)?.name.split(' ')[0] ?? ''));
  const waiting = vote.memberIds.filter((m) => !vote.votes[m]);

  const share = () =>
    Share.share({
      // Phase 2: a real link; friends vote from their own phones and see results live.
      message: `Vote with me: ${vote.title}. Options: ${vote.placeIds.map((p) => places.find((x) => x.id === p)?.name).join(', ')}`,
    }).catch(() => {});

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: vote.title }} />

      {winner ? (
        <Card style={styles.winner}>
          <Text style={styles.winnerLabel}>The group picked</Text>
          <Text style={styles.winnerName}>{winner.name}</Text>
          <Text style={[text.meta, { color: '#FFFFFF' }]}>
            {winner.area} · {counts[winner.id]} of {total} votes
            {Object.values(counts).filter((n) => n === counts[winner.id]).length > 1 ? ' · tie, the first option wins' : ''}
          </Text>
          <Button
            label="Show on map"
            variant="outline"
            onPress={() => router.navigate({ pathname: '/', params: { place: winner.id } })}
            style={{ marginTop: 8 }}
          />
        </Card>
      ) : (
        <Text style={text.body}>{myVote ? 'Your vote is in. Tap another place to change it.' : 'Where should we go? Tap a place to vote.'}</Text>
      )}

      {vote.placeIds.map((pid) => {
        const p = places.find((x) => x.id === pid);
        if (!p) return null;
        const n = counts[pid] ?? 0;
        const part = total ? n / total : 0;
        const voters = vote.memberIds.filter((m) => vote.votes[m] === pid);
        const mine = myVote === pid;
        return (
          <Pressable
            key={pid}
            accessibilityRole="button"
            accessibilityState={{ selected: mine, disabled: done }}
            disabled={done}
            onPress={() => castVote(vote.id, pid)}>
            <Card style={[{ gap: 8 }, mine && { borderColor: colors.accent, borderWidth: 2 }, pid === winnerId && styles.won]}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={text.title}>{p.name}</Text>
                  <Text style={text.meta}>
                    {p.area} · {p.cuisine}
                  </Text>
                </View>
                <Text style={styles.count}>{n}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${part * 100}%` }]} />
              </View>
              {voters.length > 0 && <Text style={text.meta}>{voters.map(nameOf).join(', ')}</Text>}
            </Card>
          </Pressable>
        );
      })}

      <Text style={styles.label}>Who is in</Text>
      <View style={styles.members}>
        {vote.memberIds.map((m) => {
          const u = users.find((x) => x.id === m);
          if (!u) return null;
          return (
            <View key={m} style={{ alignItems: 'center', gap: 4, opacity: vote.votes[m] ? 1 : 0.45 }}>
              <Avatar name={u.name} color={u.color} size={40} />
              <Text style={{ fontSize: 12, color: colors.text }}>{nameOf(m)}</Text>
            </View>
          );
        })}
      </View>
      {!done && waiting.length > 0 && <Text style={text.meta}>Waiting for {waiting.map(nameOf).join(', ')}.</Text>}

      {!done && (
        <View style={styles.actions}>
          <Button label="Invite friends" variant="outline" onPress={share} style={{ flex: 1 }} />
          {vote.creatorId === myId && total > 0 && <Button label="End vote" onPress={() => closeVote(vote.id)} style={{ flex: 1 }} />}
        </View>
      )}
      <Text style={[text.meta, { textAlign: 'center' }]}>Sample data: live voting between phones comes with the backend.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, maxWidth: 720, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  count: { fontSize: 22, fontWeight: '800', color: colors.text },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  won: { backgroundColor: '#FFF1E6' },
  winner: { backgroundColor: colors.friend, borderColor: colors.friend, gap: 2 },
  winnerLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  winnerName: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 8 },
  members: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
