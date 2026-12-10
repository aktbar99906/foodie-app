import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceCover } from '@/components/brand';
import { RatingDetailsView } from '@/components/RatingDetailsView';
import { Avatar, Button, Card, ScoreBadge, SectionTitle, text } from '@/components/ui';
import { tasteTwins } from '@/src/logic/tasteTwins';
import { useMyId, useStore } from '@/src/state/AppStore';
import { CUISINE_LABEL, cuisineFeelings } from '@/src/survey/questions';
import { colors } from '@/src/theme';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Another foodie's profile: who they are, how well our tastes match, what they rated.
export default function UserScreen() {
  const myId = useMyId();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    users,
    ratings,
    places,
    routes,
    surveys,
    follows,
    toggleFollow,
    friends,
    friendRequests,
    incomingRequests,
    acceptFriendRequest,
    declineFriendRequest,
    sendFriendRequest,
    cancelFriendRequest,
    removeFriend,
  } = useStore();
  const user = users.find((u) => u.id === id);
  const twin = useMemo(() => tasteTwins(ratings, myId, places, surveys).find((t) => t.userId === id), [ratings, places, surveys, id, myId]);

  if (!user || user.id === myId) return <Text style={{ padding: 20 }}>Profile not found.</Text>;

  const theirs = ratings.filter((r) => r.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const theirRoutes = routes.filter((r) => r.creatorId === user.id);
  const survey = surveys[user.id] ?? {};
  const feelings = cuisineFeelings(survey);
  const loves = [
    ...(typeof survey.favDish === 'string' && survey.favDish ? [survey.favDish] : []),
    ...(typeof survey.favDessert === 'string' && survey.favDessert ? [survey.favDessert] : []),
    ...Object.keys(feelings)
      .filter((k) => feelings[k] === 'love')
      .map((k) => cap(CUISINE_LABEL[k])),
  ].slice(0, 5);
  const isFriend = friends.includes(user.id);
  const requested = friendRequests.includes(user.id);
  const asked = incomingRequests.includes(user.id); // they asked to be my friend
  const following = follows.includes(user.id);
  const first = user.name.split(' ')[0];

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: user.name }} />
      <View style={styles.banner}>
        <View style={styles.blob} />
        <View style={styles.head}>
          <View style={styles.ring}>
            <Avatar name={user.name} color={user.color} size={76} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.meta}>
              @{user.handle}{user.city ? ` · ${user.city}` : ''}
            </Text>
            <Text style={[styles.meta, { marginTop: 4 }]}>{user.bio}</Text>
          </View>
          {twin && (
            <View style={styles.match}>
              <Text style={styles.matchValue}>{twin.similarity}%</Text>
              <Text style={styles.matchLabel}>match</Text>
            </View>
          )}
        </View>
        {loves.length > 0 && (
          <View style={styles.loves}>
            {loves.map((l) => (
              <View key={l} style={styles.love}>
                <Text style={styles.loveText}>♥ {l}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {isFriend ? (
          <Button label="Friends ✓" variant="outline" onPress={() => removeFriend(user.id)} style={{ flex: 1 }} />
        ) : asked ? (
          <>
            <Button label="Accept request" onPress={() => acceptFriendRequest(user.id)} style={{ flex: 1 }} />
            <Button label="Decline" variant="outline" onPress={() => declineFriendRequest(user.id)} style={{ flex: 1 }} />
          </>
        ) : requested ? (
          <Button label="Request sent" variant="outline" onPress={() => cancelFriendRequest(user.id)} style={{ flex: 1 }} />
        ) : (
          <Button label="Add friend" onPress={() => sendFriendRequest(user.id)} style={{ flex: 1 }} />
        )}
        {!asked && <Button label="Message" variant="outline" onPress={() => router.push(`/chat/${user.id}`)} style={{ flex: 1 }} />}
      </View>
      <Button label={following ? 'Following' : 'Follow'} variant="quiet" onPress={() => toggleFollow(user.id)} />
      {requested && <Text style={[text.meta, { textAlign: 'center' }]}>Tap again to cancel the request.</Text>}
      {asked && <Text style={[text.meta, { textAlign: 'center' }]}>{first} wants to be your friend.</Text>}

      {twin && (
        <Card style={{ gap: 6 }}>
          <Text style={text.title}>Why you match</Text>
          {twin.reasons.slice(0, 4).map((r) => (
            <Text key={r.text} style={text.body}>
              ✓ {r.text}
            </Text>
          ))}
          <Text style={text.meta}>{twin.shared} places you both rated</Text>
        </Card>
      )}

      <View style={styles.stats}>
        <Stat value={theirs.length} label="Ratings" />
        <Stat value={theirRoutes.length} label="Routes" />
        <Stat value={twin?.shared ?? 0} label="In common" />
      </View>

      <SectionTitle>{first}’s ratings</SectionTitle>
      {theirs.length === 0 && <Text style={text.meta}>No ratings yet.</Text>}
      {theirs.map((r) => {
        const p = places.find((x) => x.id === r.placeId);
        return (
          <Card key={r.id} style={styles.rating}>
            <View>
              <PlaceCover cuisine={p?.cuisine ?? ''} height={64} compact style={{ width: 64 }} />
              <View style={{ position: 'absolute', right: -6, bottom: -6 }}>
                <ScoreBadge score={String(r.score)} size={30} color={colors.friend} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{p?.name}</Text>
              <Text style={[text.meta, { marginTop: 1 }]}>
                {p?.area} · {r.createdAt}
              </Text>
              {!!r.review && <Text style={[text.body, { marginTop: 6 }]}>“{r.review}”</Text>}
              <RatingDetailsView details={r.details} country={p?.country} />
            </View>
          </Card>
        );
      })}

      {theirRoutes.length > 0 && <SectionTitle>{first}’s routes</SectionTitle>}
      {theirRoutes.map((r) => (
        <Card key={r.id} style={styles.routeCard}>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{r.title}</Text>
            <Text style={text.meta}>{r.placeIds.length} stops</Text>
          </View>
          <Button label="Open" variant="outline" onPress={() => router.push(`/route/${r.id}`)} />
        </Card>
      ))}
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 10 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{value}</Text>
      <Text style={text.meta}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' },
  banner: { backgroundColor: colors.friend, borderRadius: 22, padding: 16, gap: 12, overflow: 'hidden' },
  blob: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.saffron, opacity: 0.45, right: -80, top: -100 },
  head: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  ring: { borderWidth: 3, borderColor: '#FFFFFF', borderRadius: 44 },
  name: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  meta: { color: 'rgba(255,255,255,0.9)', fontSize: 13 },
  match: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center' },
  matchValue: { fontSize: 20, fontWeight: '900', color: colors.friend },
  matchLabel: { fontSize: 11, color: colors.muted },
  loves: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  love: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  loveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10 },
  stats: { flexDirection: 'row', gap: 10 },
  rating: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  routeCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
