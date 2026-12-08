import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, SectionTitle, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { useStore, voteWinner } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export default function GamesScreen() {
  const { games, users, votes, places } = useStore();
  const myVotes = votes.filter((v) => v.memberIds.includes(ME));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Card style={styles.groupCard}>
        <Text style={styles.groupTitle}>Group vote</Text>
        <Text style={[text.body, { color: '#FFFFFF' }]}>
          Can&apos;t agree where to eat? Type 3 places, your friends vote, the winner opens on the map.
        </Text>
        <Button label="Start a group vote" variant="outline" onPress={() => router.push('/create-vote')} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
      </Card>
      {myVotes.map((v) => {
        const voted = Object.keys(v.votes).length;
        const done = v.closed || v.memberIds.every((m) => v.votes[m]);
        const winner = done ? places.find((p) => p.id === voteWinner(v)) : undefined;
        return (
          <Card key={v.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{v.title}</Text>
              <Text style={text.meta}>
                {winner
                  ? `Winner: ${winner.name}`
                  : `${voted} of ${v.memberIds.length} voted${v.votes[ME] ? '' : ' · your vote is missing'}`}
              </Text>
            </View>
            <Button label={done ? 'Result' : 'Vote'} variant="outline" onPress={() => router.push(`/vote/${v.id}`)} />
          </Card>
        );
      })}

      <SectionTitle>Food games</SectionTitle>
      <View style={styles.header}>
        <Text style={[text.body, { color: colors.muted, flex: 1 }]}>
          Two dishes, one choice. The winner moves on until one is left.
        </Text>
        <Button label="Create game" onPress={() => router.push('/create-game')} />
      </View>
      {games.map((g) => {
        const creator = users.find((u) => u.id === g.creatorId);
        return (
          <Card key={g.id} style={styles.row}>
            <View style={styles.thumb}>
              {g.dishes.slice(0, 4).map((d) => (
                <View key={d.name} style={[styles.thumbCell, { backgroundColor: d.color, overflow: 'hidden' }]}>
                  {d.photo && <Image source={{ uri: d.photo }} style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />}
                </View>
              ))}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{g.title}</Text>
              <Text style={text.meta}>
                {g.dishes.length} dishes · by @{creator?.handle ?? 'unknown'}
              </Text>
            </View>
            <Button label="Play" variant="outline" onPress={() => router.push(`/game/${g.id}`)} />
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  groupCard: { backgroundColor: colors.friend, borderColor: colors.friend, gap: 4 },
  groupTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' },
  thumbCell: { width: 32, height: 32 },
});
