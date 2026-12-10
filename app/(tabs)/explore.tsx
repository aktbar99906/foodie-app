import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceCover } from '@/components/brand';
import { Avatar, Button, Card, Chip, Icon, IconButton, SectionHeader, text } from '@/components/ui';
import { GUIDE } from '@/src/data/guideRoutes';
import { meetsAll, Need, NEEDS, placeNeeds } from '@/src/logic/filters';
import { pickedForYou } from '@/src/logic/recommend';
import { MIN_SHARED, tasteTwins } from '@/src/logic/tasteTwins';
import { placeStats, useMyId, useStore } from '@/src/state/AppStore';
import { progress } from '@/src/survey/questions';
import { colors, radius, scoreTier, shadow, type } from '@/src/theme';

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
  const myId = useMyId();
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

  const twins = useMemo(() => tasteTwins(ratings, myId, places, surveys).slice(0, 3), [ratings, places, surveys, myId]);

  const mySurvey = surveys[myId] ?? {};
  const surveyDone = progress(mySurvey).done;
  const picks = useMemo(
    () => (surveyDone >= 5 ? pickedForYou(mySurvey, places, ratings, myId, needsByPlace).filter((p) => fits(p.place.id)) : []),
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
    .filter((u) => u.id !== myId)
    .map((u) => ({ ...u, count: ratings.filter((r) => r.userId === u.id).length }));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.bleed}>
        {NEEDS.map((n) => (
          <Chip key={n.id} label={n.label} active={needs.includes(n.id)} onPress={() => toggleNeed(n.id)} />
        ))}
      </ScrollView>

      <SectionHeader title="Picked for you" subtitle={picks.length > 0 ? 'Places you have not tried yet that fit your taste.' : undefined} />
      {picks.length === 0 ? (
        <View style={styles.prompt}>
          <View style={styles.promptIcon}>
            <Icon ios="sparkles" android="auto_awesome" size={24} color={colors.dark} />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.promptTitle}>{surveyDone < 5 ? 'Tell us what you love' : 'No new picks for these filters'}</Text>
            <Text style={styles.promptBody}>
              {surveyDone < 5
                ? 'Answer a few taste questions and we will pick places you have not tried yet.'
                : 'Try removing a filter to see more places.'}
            </Text>
            {surveyDone < 5 && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/taste-survey')} style={styles.promptButton}>
                <Text style={styles.promptButtonText}>Take the taste survey</Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.bleed}>
          {picks.map((p) => (
            <Pressable key={p.place.id} accessibilityRole="button" onPress={() => openOnMap(p.place.id)} style={styles.pickCard}>
              <PlaceCover cuisine={p.place.cuisine} height={120} style={{ borderRadius: 0 }} />
              <View style={{ padding: 12, gap: 2 }}>
                <Text style={text.title} numberOfLines={1}>
                  {p.place.name}
                </Text>
                <Text style={[text.meta, { marginTop: 0 }]} numberOfLines={1}>
                  {p.place.area} · {p.place.cuisine}
                </Text>
                <Text style={styles.why} numberOfLines={2}>
                  {p.why}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <SectionHeader
        title="Your taste twins"
        subtitle="People who rank places like you, love the same food and eat in the same price range."
        action={showHow ? 'Hide' : 'How it works'}
        onAction={() => setShowHow(!showHow)}
      />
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
        const first = u.name.split(' ')[0];
        return (
          <Card key={t.userId} style={{ gap: 12 }}>
            <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${u.id}`)} style={styles.row}>
              <Avatar name={u.name} color={u.color} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{u.name}</Text>
                <Text style={[text.meta, { marginTop: 1 }]}>
                  @{u.handle} · {t.shared} places in common
                </Text>
                <Text style={styles.confidence}>{CONFIDENCE[t.confidence]}</Text>
              </View>
              <View style={styles.ring}>
                <Text style={styles.ringValue}>{t.similarity}%</Text>
                <Text style={styles.ringLabel}>match</Text>
              </View>
            </Pressable>
            <View style={{ gap: 4 }}>
              {t.reasons.slice(0, 3).map((r) => (
                <View key={r.text} style={styles.reason}>
                  <Icon ios="checkmark.circle.fill" android="check_circle" size={16} color={colors.friend} />
                  <Text style={[text.body, { flex: 1 }]}>{r.text}</Text>
                </View>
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
                <Text style={styles.small}>{first} recommends</Text>
                <View style={styles.pickChips}>
                  {picks.map((p) => (
                    <Pressable key={p.placeId} accessibilityRole="button" onPress={() => openOnMap(p.placeId)} style={styles.pick}>
                      <Text style={styles.pickName} numberOfLines={1}>
                        {placeName(p.placeId)}
                      </Text>
                      <View style={[styles.pickScore, { backgroundColor: scoreTier(p.score).color }]}>
                        <Text style={styles.pickScoreText}>{p.score}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <Text style={text.meta}>No new picks from {first} for these filters.</Text>
            )}
            <View style={styles.row}>
              {friends.includes(u.id) ? (
                <Button label="Friends ✓" variant="outline" onPress={() => router.push(`/user/${u.id}`)} style={{ flex: 1 }} />
              ) : friendRequests.includes(u.id) ? (
                <Button label="Request sent" variant="outline" onPress={() => cancelFriendRequest(u.id)} style={{ flex: 1 }} />
              ) : (
                <Button label="Add friend" onPress={() => sendFriendRequest(u.id)} style={{ flex: 1 }} />
              )}
              <Button
                label={following ? 'Following' : 'Follow'}
                variant="outline"
                onPress={() => toggleFollow(u.id)}
                style={{ flex: 1, borderColor: following ? colors.border : colors.accent }}
              />
              <IconButton ios="bubble.left.fill" android="chat_bubble" label={`Message ${first}`} onPress={() => router.push(`/chat/${u.id}`)} size={44} />
            </View>
          </Card>
        );
      })}

      <SectionHeader title="Foodie routes" subtitle="Walks from one great stop to the next." action="+ Route" onAction={() => router.push('/create-route')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.bleed}>
        {routes
          .filter((r) => r.placeIds.every(fits))
          .map((r) => {
            const saved = savedRoutes.includes(r.id);
            const creator = r.creatorId === myId ? 'you' : r.creatorId === GUIDE ? 'Eat&Meet guide' : `@${userOf(r.creatorId)?.handle}`;
            return (
              <Pressable key={r.id} accessibilityRole="link" onPress={() => router.push(`/route/${r.id}`)} style={styles.routeCard}>
                <View style={styles.strip}>
                  {r.placeIds.slice(0, 4).map((id, n) => (
                    <View key={id} style={{ flex: 1 }}>
                      <PlaceCover cuisine={places.find((p) => p.id === id)?.cuisine ?? ''} height={92} compact style={{ borderRadius: 0 }} />
                      <View style={styles.stripNum}>
                        <Text style={styles.stripNumText}>{n + 1}</Text>
                      </View>
                    </View>
                  ))}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={saved ? 'Saved, tap to remove' : 'Save route'}
                  onPress={() => toggleSaveRoute(r.id)}
                  style={[styles.save, saved && { backgroundColor: colors.accent }]}>
                  <Icon ios={saved ? 'bookmark.fill' : 'bookmark'} android={saved ? 'bookmark' : 'bookmark_border'} size={18} color={saved ? '#FFFFFF' : colors.text} />
                </Pressable>
                <View style={{ padding: 12, gap: 3 }}>
                  <Text style={text.title} numberOfLines={2}>
                    {r.title}
                  </Text>
                  <Text style={[text.meta, { marginTop: 0 }]}>
                    {r.placeIds.length} stops · by {creator}
                  </Text>
                  <Text style={styles.stops} numberOfLines={2}>
                    {r.placeIds.map(placeName).join(' → ')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
      </ScrollView>

      <SectionHeader title="Most recommended in Istanbul" subtitle="Average score from everyone on Eat&Meet." />
      {top.length === 0 ? (
        <Text style={text.meta}>No places match these filters yet.</Text>
      ) : (
        <Card style={{ padding: 0 }}>
          {top.map((p, i) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              onPress={() => openOnMap(p.id)}
              style={[styles.topRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
              <Text style={[styles.rank, i === 0 && { color: colors.saffron }]}>{i + 1}</Text>
              <PlaceCover cuisine={p.cuisine} height={48} compact style={{ width: 48, borderRadius: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={text.title} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={[text.meta, { marginTop: 1 }]} numberOfLines={1}>
                  {p.area} · {p.cuisine} · {p.count} {p.count === 1 ? 'rating' : 'ratings'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.avg, { color: scoreTier(p.avg).color }]}>{p.avg.toFixed(1)}</Text>
                <Text style={styles.avgTier}>{scoreTier(p.avg).label}</Text>
              </View>
            </Pressable>
          ))}
        </Card>
      )}

      <SectionHeader title="Foodies to follow" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.bleed}>
        {foodies.map((u) => {
          const following = follows.includes(u.id);
          return (
            <View key={u.id} style={styles.foodie}>
              <Pressable accessibilityRole="link" onPress={() => router.push(`/user/${u.id}`)} style={{ alignItems: 'center', gap: 6 }}>
                <Avatar name={u.name} color={u.color} size={64} />
                <Text style={[text.title, { textAlign: 'center' }]} numberOfLines={1}>
                  {u.name}
                </Text>
                <Text style={[text.meta, { textAlign: 'center', marginTop: 0 }]} numberOfLines={1}>
                  @{u.handle} · {u.count} ratings
                </Text>
                <Text style={styles.bio} numberOfLines={2}>
                  {u.bio}
                </Text>
              </Pressable>
              <Button
                label={following ? 'Following' : 'Follow'}
                variant={following ? 'outline' : 'primary'}
                onPress={() => toggleFollow(u.id)}
                style={{ alignSelf: 'stretch', minHeight: 38 }}
              />
            </View>
          );
        })}
      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center', paddingBottom: 32 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  rail: { gap: 12, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prompt: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.saffron },
  promptIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  promptTitle: { fontSize: 18, fontWeight: '900', color: colors.dark },
  promptBody: { fontSize: 14, color: colors.dark, lineHeight: 20 },
  promptButton: { alignSelf: 'flex-start', backgroundColor: colors.dark, borderRadius: radius.pill, height: 40, paddingHorizontal: 16, justifyContent: 'center' },
  promptButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  pickCard: { width: 230, backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden', ...shadow.card },
  why: { fontSize: 13, color: colors.accent, fontWeight: '700', marginTop: 4 },
  confidence: { ...type.eyebrow, color: colors.friend, marginTop: 3 },
  ring: { width: 62, height: 62, borderRadius: 31, borderWidth: 4, borderColor: colors.friend, alignItems: 'center', justifyContent: 'center' },
  ringValue: { fontSize: 16, fontWeight: '900', color: colors.text },
  ringLabel: { fontSize: 10, color: colors.muted, fontWeight: '700', marginTop: -2 },
  reason: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  link: { color: colors.friend, fontWeight: '700', fontSize: 13, marginTop: 4 },
  small: { ...type.eyebrow },
  pickChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 4, height: 34, borderRadius: radius.pill, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, maxWidth: '100%' },
  pickName: { fontSize: 13, fontWeight: '700', color: colors.text, flexShrink: 1 },
  pickScore: { minWidth: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  pickScoreText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  routeCard: { width: 280, backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden', ...shadow.card },
  strip: { flexDirection: 'row', gap: 2 },
  stripNum: { position: 'absolute', left: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(42,26,31,0.75)', alignItems: 'center', justifyContent: 'center' },
  stripNumText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  save: { position: 'absolute', right: 8, top: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  stops: { fontSize: 13, color: colors.text, marginTop: 4, lineHeight: 18 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rank: { width: 22, fontSize: 22, fontWeight: '900', color: colors.accent, textAlign: 'center' },
  avg: { fontSize: 20, fontWeight: '900' },
  avgTier: { fontSize: 11, fontWeight: '700', color: colors.muted },
  foodie: { width: 160, alignItems: 'center', gap: 10, padding: 14, backgroundColor: colors.surface, borderRadius: radius.md, justifyContent: 'space-between', ...shadow.card },
  bio: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 16 },
});
