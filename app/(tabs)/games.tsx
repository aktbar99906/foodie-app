import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Icon, SectionHeader, text } from '@/components/ui';
import { GUIDE } from '@/src/data/guideRoutes';
import type { Game } from '@/src/data/sample';
import { useMyId, useStore, voteWinner } from '@/src/state/AppStore';
import { colors, radius, shadow, type } from '@/src/theme';

// Four dishes of a game as a 2x2 tile: photos where there are any, the dish colour and name otherwise.
function Mosaic({ game, height, names = false }: { game: Game; height: number; names?: boolean }) {
  return (
    <View style={[styles.mosaic, { height }]}>
      {game.dishes.slice(0, 4).map((d) => (
        <View key={d.name} style={[styles.cell, { backgroundColor: d.color }]}>
          {d.photo ? (
            <Image source={{ uri: d.photo }} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          ) : (
            names && (
              <Text style={styles.cellName} numberOfLines={2}>
                {d.name}
              </Text>
            )
          )}
        </View>
      ))}
      <View style={styles.vs}>
        <Text style={styles.vsText}>VS</Text>
      </View>
    </View>
  );
}

const roundName = (n: number) => (n >= 16 ? `Round of ${n}` : n >= 8 ? 'Quarter-finals' : n >= 4 ? 'Semi-finals' : 'Final');

export default function GamesScreen() {
  const myId = useMyId();
  const { games, users, votes, places } = useStore();
  const myVotes = votes.filter((v) => v.memberIds.includes(myId));
  const [featured, ...rest] = games;
  const handle = (id: string) =>
    id === myId ? 'you' : id === GUIDE ? 'Eat&Meet' : `@${users.find((u) => u.id === id)?.handle ?? 'unknown'}`;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {/* Group vote: the "where do we eat tonight?" problem, solved with friends. */}
      <View style={styles.groupCard}>
        <View style={styles.groupBlob} />
        <Text style={styles.groupEyebrow}>GROUP VOTE</Text>
        <Text style={styles.groupTitle}>Where do we eat tonight?</Text>
        <Text style={styles.groupBody}>Pick up to 3 places, your friends vote, the winner opens on the map.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/create-vote')} style={styles.groupButton}>
          <Text style={styles.groupButtonText}>Start a group vote</Text>
        </Pressable>
      </View>

      {myVotes.length > 0 && (
        <View style={{ gap: 8 }}>
          {myVotes.map((v) => {
            const voted = Object.keys(v.votes).length;
            const done = v.closed || v.memberIds.every((m) => v.votes[m]);
            const winner = done ? places.find((p) => p.id === voteWinner(v)) : undefined;
            const missing = !done && !v.votes[myId];
            return (
              <Pressable key={v.id} accessibilityRole="button" onPress={() => router.push(`/vote/${v.id}`)} style={styles.voteRow}>
                <View style={[styles.voteIcon, { backgroundColor: done ? '#E3F1EE' : colors.soft }]}>
                  <Icon ios={done ? 'trophy.fill' : 'hand.raised.fill'} android={done ? 'emoji_events' : 'how_to_vote'} size={20} color={done ? colors.friend : colors.accent} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={text.title}>{v.title}</Text>
                  {winner ? (
                    <Text style={[text.meta, { marginTop: 0 }]}>Winner: {winner.name}</Text>
                  ) : (
                    <>
                      <View style={styles.track}>
                        <View style={[styles.fill, { width: `${(voted / v.memberIds.length) * 100}%` }]} />
                      </View>
                      <Text style={[text.meta, { marginTop: 0 }]}>
                        {voted} of {v.memberIds.length} voted
                      </Text>
                    </>
                  )}
                </View>
                {missing ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Your vote</Text>
                  </View>
                ) : (
                  <Text style={styles.chev}>›</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      )}

      <SectionHeader
        title="Food games"
        subtitle="Two dishes, one choice. The winner moves on until one is left."
        action="+ Create"
        onAction={() => router.push('/create-game')}
      />

      {featured && (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/game/${featured.id}`)} style={styles.featured}>
          <Mosaic game={featured} height={170} names />
          <View style={styles.featuredBody}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                {featured.dishes.length} dishes · {roundName(featured.dishes.length)}
              </Text>
              <Text style={styles.featuredTitle}>{featured.title}</Text>
              <Text style={[text.meta, { marginTop: 2 }]}>by {handle(featured.creatorId)}</Text>
            </View>
            <Button label="Play" onPress={() => router.push(`/game/${featured.id}`)} style={{ paddingHorizontal: 22 }} />
          </View>
        </Pressable>
      )}

      <View style={styles.grid}>
        {rest.map((g) => (
          <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`Play ${g.title}`} onPress={() => router.push(`/game/${g.id}`)} style={styles.tile}>
            <Mosaic game={g} height={110} />
            <View style={{ padding: 10, gap: 2 }}>
              <Text style={text.title} numberOfLines={2}>
                {g.title}
              </Text>
              <Text style={[text.meta, { marginTop: 0 }]} numberOfLines={1}>
                {g.dishes.length} dishes · {handle(g.creatorId)}
              </Text>
            </View>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={() => router.push('/create-game')} style={[styles.tile, styles.createTile]}>
          <View style={styles.plus}>
            <Icon ios="plus" android="add" size={26} color={colors.accent} />
          </View>
          <Text style={[text.title, { textAlign: 'center' }]}>Make your own game</Text>
          <Text style={[text.meta, { textAlign: 'center' }]}>Your dishes, your photos</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, maxWidth: 720, width: '100%', alignSelf: 'center', paddingBottom: 32 },
  groupCard: { backgroundColor: colors.dark, borderRadius: radius.lg, padding: 18, gap: 6, overflow: 'hidden' },
  groupBlob: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: colors.accent, opacity: 0.55, right: -60, top: -70 },
  groupEyebrow: { color: colors.saffron, fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  groupTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', letterSpacing: -0.4 },
  groupBody: { color: 'rgba(255,255,255,0.82)', fontSize: 14, lineHeight: 20 },
  groupButton: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: colors.saffron, borderRadius: radius.pill, paddingHorizontal: 18, height: 42, justifyContent: 'center' },
  groupButtonText: { color: colors.dark, fontWeight: '900', fontSize: 15 },
  voteRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, ...shadow.card },
  voteIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.friend },
  badge: { backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  chev: { fontSize: 24, color: colors.muted },
  mosaic: { flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' },
  cell: { width: '50%', height: '50%', justifyContent: 'flex-end', padding: 8, overflow: 'hidden' },
  cellName: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  vs: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 34,
    height: 34,
    marginLeft: -17,
    marginTop: -17,
    borderRadius: 17,
    backgroundColor: colors.dark,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: { color: '#FFFFFF', fontWeight: '900', fontSize: 11 },
  featured: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadow.card },
  featuredBody: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  eyebrow: { ...type.eyebrow, color: colors.accent },
  featuredTitle: { fontSize: 19, fontWeight: '900', color: colors.text, marginTop: 2, letterSpacing: -0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '48%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden', ...shadow.card },
  createTile: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    gap: 4,
    minHeight: 170,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.inputBorder,
    shadowOpacity: 0,
    elevation: 0,
  },
  plus: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
});
