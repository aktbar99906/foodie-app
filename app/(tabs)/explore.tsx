import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceCover } from '@/components/brand';
import { Avatar, Button, Card, Chip, SectionTitle, text } from '@/components/ui';
import { GUIDE } from '@/src/data/guideRoutes';
import { ME } from '@/src/data/sample';
import { meetsAll, Need, NEEDS, placeNeeds } from '@/src/logic/filters';
import { pickedForYou } from '@/src/logic/recommend';
import { MIN_SHARED, tasteTwins } from '@/src/logic/tasteTwins';
import { placeStats, useStore } from '@/src/state/AppStore';
import { progress } from '@/src/survey/questions';
import { colors, radius } from '@/src/theme';

const CONFIDENCE = { low: 'early match', medium: 'good match', high: 'strong match' };

function MatchBar({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={[text.meta, { width: 120, marginTop: 0 }]}>{label}</Text>
      <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.border }}>
        <View style={{ width: `${value}%`, height: 8, borderRadius: 4, backgroundColor: colors.friend }} />
      </View>
      <Text style={[text.meta, { width: 40, textAlign: 'right', marginTop: 0 }]}>{value}%</Text>
    </View>
  );
}

const openOnMap = (placeId: string) => router.navigate({ pathname: '/', params: { place: placeId } });

export default function ExploreScreen() {
  const {
    ratings,
    places,
    users,
    follows,
    toggleFollow,
    routes,
    savedRoutes,
    toggleSaveRoute,
    surveys,
    friends,
    friendRequests,
    sendFriendRequest,
    cancelFriendRequest,
  } = useStore();
  const [needs, setNeeds] = useState<Need[]>([]);
  const toggleNeed = (n: Need) => setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  const [openTwin, setOpenTwin] = useState<string | null>(null);
  const [showHow, setShowHow] = useState(false);
  const needsByPlace = useMemo(() => placeNeeds(ratings), [ratings]);
  const fits = (placeId: string) => meetsAll(needsByPlace, placeId, needs);
  const placeName = (id: string) => places.find((p) => p.id === id)?.name ?? '';
  const userOf = (id: string) => users.find((u) => u.id === id);

  const twins = useMemo(() => tasteTwins(ratings, ME, places, surveys).slice(0, 3), [ratings, places, surveys]);

  const mySurvey = surveys[ME] ?? {};
  const surveyDone = progress(mySurvey).done;
  const picks = useMemo(
    () => (surveyDone >= 5 ? pickedForYou(mySurvey, places, ratings, ME, needsByPlace).filter((p) => fits(p.place.id)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mySurvey, surveyDone, places, ratings, needsByPlace, needs],
  );

  const top = useMemo(() => {
    const stats = placeStats(ratings);
    return places
      .map((p) => {
        const s = stats.get(p.id);
        return { ...p, avg: s ? s.total / s.count : 0, count: s?.count ?? 0 };
      })
      .filter((p) => p.count > 0 && meetsAll(needsByPlace, p.id, needs))
      .sort((a, b) => b.avg - a.avg || b.count - a.count)
      .slice(0, 5);
  }, [ratings, places, needs, needsByPlace]);

  const foodies = users
    .filter((u) => u.id !== ME)
    .map((u) => ({ ...u, count: ratings.filter((r) => r.userId === u.id).length }));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.chips}>
        {NEEDS.map((n) => (
          <Chip key={n.id} label={n.label} active={needs.includes(n.id)} onPress={() => toggleNeed(n.id)} />
        ))}
      </View>

      <SectionTitle>Picked for you</SectionTitle>
      {picks.length === 0 ? (
        <Card style={{ gap: 10, backgroundColor: '#FFF9EE', borderColor: colors.saffron }}>
          <Text style={text.body}>
            {surveyDone < 5
              ? 'Take the taste survey on your profile and we will pick places for you.'
              : 'No new picks for these filters yet.'}
          </Text>
          {surveyDone < 5 && <Button label="Take the taste survey" onPress={() => router.push('/taste-survey')} />}
        </Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {picks.map((p) => (
            <Pressable key={p.place.id} accessibilityRole="button" onPress={() => openOnMap(p.place.id)} style={styles.pickCard}>
              <PlaceCover cuisine={p.place.cuisine} height={110} />
              <View style={{ padding: 10, gap: 2 }}>
                <Text style={text.title} numberOfLines={1}>
                  {p.place.name}
                </Text>
                <Text style={text.meta} numberOfLines={1}>
                  {p.place.area} · {p.place.cuisine}
                </Text>
                <Text style={[text.meta, { color: colors.accent }]} numberOfLines={2}>
                  {p.why}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <SectionTitle>Your taste twins</SectionTitle>
      <Text style={text.meta}>
        People who rank places like you, love the same food, and eat in the same price range.{' '}
        <Text style={styles.link} accessibilityRole="button" onPress={() => setShowHow(!showHow)}>
          {showHow ? 'Hide' : 'How matching works'}
        </Text>
      </Text>
      {showHow && (
        <Card style={{ gap: 6 }}>
          <Text style={text.body}>• Score agreement (50%): on places you both rated, do you rank them alike? Strict and generous raters are evened out, and location and value scores count too.</Text>
          <Text style={text.body}>• Cuisine taste (25%): do you both score the same kinds of food above your own average?</Text>
          <Text style={text.body}>• Price range (15%): the price level of the places you each like.</Text>
          <Text style={text.body}>• Needs (10%): vegan, gluten-free, child-friendly and parking.</Text>
          <Text style={text.body}>• Taste survey: when you both filled it in, it counts for 25% (heat, seafood, street food, budget, small plates or mains, and more) and the others shrink to 40 / 15 / 10 / 10.</Text>
          <Text style={text.meta}>With few places in common the match stays closer to 50%, so it grows more certain the more you both rate.</Text>
        </Card>
      )}
      {twins.length === 0 && (
        <Text style={text.meta}>Rate at least {MIN_SHARED} places that others rated too, and your twins show up here.</Text>
      )}
      {twins.map((t) => {
        const u = userOf(t.userId);
        if (!u) return null;
        const following = follows.includes(u.id);
        const picks = t.picks.filter((p) => fits(p.placeId)).slice(0, 3);
        return (
          <Card key={t.userId} style={{ gap: 10 }}>
            <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${u.id}`)} style={styles.row}>
              <Avatar name={u.name} color={u.color} />
              <View style={{ flex: 1 }}>
                <Text style={[text.title, styles.nameLink]}>{u.name}</Text>
                <Text style={text.meta}>
                  {t.shared} places in common · {CONFIDENCE[t.confidence]} · @{u.handle}
                </Text>
              </View>
              <View style={styles.match}>
                <Text style={styles.matchValue}>{t.similarity}%</Text>
                <Text style={styles.matchLabel}>match</Text>
              </View>
            </Pressable>
            <View style={{ gap: 4 }}>
              {t.reasons.slice(0, 3).map((r) => (
                <Text key={r.text} style={text.body}>
                  ✓ {r.text}
                </Text>
              ))}
              <Text
                style={styles.link}
                accessibilityRole="button"
                onPress={() => setOpenTwin(openTwin === t.userId ? null : t.userId)}>
                {openTwin === t.userId ? 'Hide details' : 'See the match details'}
              </Text>
              {openTwin === t.userId && (
                <View style={{ gap: 6, marginTop: 4 }}>
                  <MatchBar label="Score agreement" value={t.parts.agreement} />
                  <MatchBar label="Cuisine taste" value={t.parts.cuisine} />
                  <MatchBar label="Price range" value={t.parts.price} />
                  <MatchBar label="Needs" value={t.parts.needs} />
                  {t.parts.survey != null && <MatchBar label="Taste survey" value={t.parts.survey} />}
                </View>
              )}
            </View>
            {picks.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={styles.small}>{u.name.split(' ')[0]} recommends</Text>
                {picks.map((p) => (
                  <Pressable key={p.placeId} accessibilityRole="button" onPress={() => openOnMap(p.placeId)} style={styles.pick}>
                    <Text style={[text.body, { flex: 1 }]}>{placeName(p.placeId)}</Text>
                    <Text style={styles.pickScore}>{p.score}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={text.meta}>No new picks from {u.name.split(' ')[0]} for these filters.</Text>
            )}
            <View style={styles.row}>
              {friends.includes(u.id) ? (
                <Button label="Friends ✓" variant="outline" onPress={() => router.push(`/user/${u.id}`)} style={{ flex: 1 }} />
              ) : friendRequests.includes(u.id) ? (
                <Button label="Request sent" variant="outline" onPress={() => cancelFriendRequest(u.id)} style={{ flex: 1 }} />
              ) : (
                <Button label="Add friend" onPress={() => sendFriendRequest(u.id)} style={{ flex: 1 }} />
              )}
              <Button label="Message" variant="outline" onPress={() => router.push(`/chat/${u.id}`)} style={{ flex: 1 }} />
            </View>
            <View style={styles.row}>
              <Button label="View profile" variant="quiet" onPress={() => router.push(`/user/${u.id}`)} style={{ flex: 1 }} />
              <Button label={following ? 'Following' : 'Follow'} variant="quiet" onPress={() => toggleFollow(u.id)} style={{ flex: 1 }} />
            </View>
          </Card>
        );
      })}

      <View style={styles.sectionHead}>
        <SectionTitle>Foodie routes</SectionTitle>
        <Button label="+ Route" variant="outline" onPress={() => router.push('/create-route')} />
      </View>
      {routes
        .filter((r) => r.placeIds.every(fits))
        .map((r) => {
          const saved = savedRoutes.includes(r.id);
          const creator = r.creatorId === ME ? 'you' : r.creatorId === GUIDE ? 'Eat&Meet guide' : `@${userOf(r.creatorId)?.handle}`;
          return (
            <Card key={r.id} style={{ gap: 8 }}>
              <Pressable accessibilityRole="link" onPress={() => router.push(`/route/${r.id}`)} style={{ gap: 6 }}>
                <Text style={text.title}>{r.title}</Text>
                <Text style={text.meta}>
                  {r.placeIds.length} stops · by {creator}
                </Text>
                <View style={styles.strip}>
                  {r.placeIds.map((id, n) => (
                    <View key={id} style={{ flex: 1 }}>
                      <PlaceCover cuisine={places.find((p) => p.id === id)?.cuisine ?? ''} height={64} compact />
                      <Text style={styles.stripNum}>{n + 1}</Text>
                    </View>
                  ))}
                </View>
                <Text style={text.body}>{r.placeIds.map(placeName).join('  →  ')}</Text>
              </Pressable>
              <View style={styles.row}>
                <Button label="See on map" variant="outline" onPress={() => router.push(`/route/${r.id}`)} style={{ flex: 1 }} />
                <Button
                  label={saved ? 'Saved' : 'Save'}
                  variant={saved ? 'outline' : 'primary'}
                  onPress={() => toggleSaveRoute(r.id)}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          );
        })}

      <SectionTitle>Most recommended in Istanbul</SectionTitle>
      {top.length === 0 && <Text style={text.meta}>No places match these filters yet.</Text>}
      {top.map((p, i) => (
        <Pressable key={p.id} accessibilityRole="button" onPress={() => openOnMap(p.id)}>
          <Card style={styles.row}>
            <Text style={styles.rank}>{i + 1}</Text>
            <PlaceCover cuisine={p.cuisine} height={52} compact style={{ width: 52 }} />
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{p.name}</Text>
              <Text style={text.meta}>
                {p.area} · {p.cuisine} · {p.count} {p.count === 1 ? 'rating' : 'ratings'}
              </Text>
            </View>
            <Text style={styles.avg}>{p.avg.toFixed(1)}</Text>
          </Card>
        </Pressable>
      ))}

      <SectionTitle>Foodies to follow</SectionTitle>
      {foodies.map((u) => {
        const following = follows.includes(u.id);
        return (
          <View key={u.id} style={styles.row}>
            <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${u.id}`)} style={[styles.row, { flex: 1 }]}>
            <Avatar name={u.name} color={u.color} />
            <View style={{ flex: 1 }}>
              <Text style={[text.title, styles.nameLink]}>{u.name}</Text>
              <Text style={text.meta}>
                @{u.handle} · {u.count} ratings · {u.bio}
              </Text>
            </View>
            </Pressable>
            <Button
              label={following ? 'Following' : 'Follow'}
              variant={following ? 'outline' : 'primary'}
              onPress={() => toggleFollow(u.id)}
              style={{ minWidth: 110 }}
            />
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  nameLink: { textDecorationLine: 'underline', textDecorationColor: colors.border },
  pickCard: {
    width: 220,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  strip: { flexDirection: 'row', gap: 6, marginTop: 4 },
  stripNum: {
    position: 'absolute',
    left: 6,
    top: 6,
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
  },
  link: { color: colors.friend, fontWeight: '600', fontSize: 13 },
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  rank: { width: 24, fontSize: 18, fontWeight: '700', color: colors.accent },
  avg: { fontSize: 18, fontWeight: '700', color: colors.text },
  match: { alignItems: 'center', backgroundColor: colors.friend, borderRadius: radius.sm, paddingVertical: 6, paddingHorizontal: 10 },
  matchValue: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  matchLabel: { color: '#FFFFFF', fontSize: 11 },
  small: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  pickScore: { fontWeight: '700', color: colors.accent },
});
