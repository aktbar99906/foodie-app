import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceCover } from '@/components/brand';
import { RatingDetailsView } from '@/components/RatingDetailsView';
import { Avatar, Button, Card, Icon, ScoreBadge, SectionHeader, Segmented, text } from '@/components/ui';
import { useMyId, useStore } from '@/src/state/AppStore';
import { CUISINE_LABEL, cuisineFeelings, progress } from '@/src/survey/questions';
import { useAuth } from '@/src/state/AuthStore';
import { colors, radius, scoreTier, shadow, type } from '@/src/theme';
import { APP_VERSION } from '@/src/version';

export default function ProfileScreen() {
  const myId = useMyId();
  const { me, ratings, places, follows, games, routes, savedRoutes, resetAll, surveys, friends, messages, unreadFrom, users, cloud, incomingRequests } = useStore();
  const unread = Object.keys(messages).reduce((n, id) => n + unreadFrom(id), 0);
  const myRoutes = routes.filter((r) => r.creatorId === myId || savedRoutes.includes(r.id));
  const { user, signOut } = useAuth();
  const fullName = user ? `${user.name} ${user.surname}` : me.name;
  const mine = ratings.filter((r) => r.userId === myId);
  const myGames = games.filter((g) => g.creatorId === myId);
  const mySurvey = surveys[myId] ?? {};
  const survey = progress(mySurvey);
  const feelings = cuisineFeelings(mySurvey);
  const loves = [
    ...(typeof mySurvey.favDish === 'string' && mySurvey.favDish ? [mySurvey.favDish] : []),
    ...Object.keys(feelings)
      .filter((k) => feelings[k] === 'love')
      .map((k) => CUISINE_LABEL[k].charAt(0).toUpperCase() + CUISINE_LABEL[k].slice(1)),
  ].slice(0, 4);

  const [tab, setTab] = useState<'ratings' | 'games' | 'routes'>('ratings');
  const areas = new Set(mine.map((r) => places.find((p) => p.id === r.placeId)?.area).filter(Boolean));
  const avg = mine.length ? mine.reduce((n, r) => n + r.score, 0) / mine.length : 0;
  // Small goals that reward using the app; locked ones say what is left.
  const badges = [
    { id: 'first', label: 'First bite', ios: 'fork.knife', android: 'restaurant', done: mine.length >= 1, left: 'Rate 1 place' },
    { id: 'regular', label: 'Regular', ios: 'star.fill', android: 'star', done: mine.length >= 10, left: `${Math.max(10 - mine.length, 0)} more ratings` },
    { id: 'explorer', label: 'Explorer', ios: 'map.fill', android: 'travel_explore', done: areas.size >= 4, left: `${Math.max(4 - areas.size, 0)} more areas` },
    { id: 'social', label: 'Social', ios: 'person.2.fill', android: 'group', done: friends.length >= 3, left: `${Math.max(3 - friends.length, 0)} more friends` },
    { id: 'maker', label: 'Game maker', ios: 'gamecontroller.fill', android: 'sports_esports', done: myGames.length >= 1, left: 'Make a game' },
    { id: 'route', label: 'Route builder', ios: 'point.topleft.down.to.point.bottomright.curvepath.fill', android: 'route', done: routes.some((r) => r.creatorId === myId), left: 'Make a route' },
    { id: 'taste', label: 'Taste mapped', ios: 'sparkles', android: 'auto_awesome', done: survey.percent === 100, left: 'Finish the survey' },
  ];
  const earned = badges.filter((b) => b.done).length;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <View style={styles.bannerBlob} />
        <View style={styles.bannerBlob2} />
        <View style={styles.bannerTop}>
          <Text style={styles.city}>{me.city ? `📍 ${me.city}` : ''}</Text>
          <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
        <View style={styles.head}>
          <View style={styles.avatarRing}>
            <Avatar name={fullName} color={me.color} size={76} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{fullName}</Text>
            <Text style={styles.bannerMeta}>{user?.email ?? `@${me.handle}`}</Text>
            <Text style={[styles.bannerMeta, { marginTop: 4 }]}>{me.bio}</Text>
          </View>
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
        <View style={styles.stats}>
          <Stat value={String(mine.length)} label="Ratings" />
          <View style={styles.statLine} />
          <Stat value={avg ? avg.toFixed(1) : '–'} label="Avg score" />
          <View style={styles.statLine} />
          <Stat value={String(friends.length)} label="Friends" />
          <View style={styles.statLine} />
          <Stat value={String(follows.length)} label="Following" />
        </View>
      </View>

      {survey.percent < 100 ? (
        <Card style={styles.survey}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={styles.ring}>
              <Text style={styles.ringText}>{survey.percent}%</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>Complete your profile</Text>
              <Text style={text.meta}>
                {survey.total - survey.done} taste questions left. Your answers find your taste twins and pick places for you.
              </Text>
            </View>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${survey.percent}%` }]} />
          </View>
          <Button label={survey.done === 0 ? 'Start the taste survey' : 'Continue the survey'} onPress={() => router.push('/taste-survey')} />
        </Card>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/taste-survey', params: { from: 'start' } })}
          style={styles.surveyDone}>
          <Icon ios="checkmark.seal.fill" android="verified" size={22} color={colors.friend} />
          <Text style={[text.body, { flex: 1, fontWeight: '700' }]}>Your taste profile is complete</Text>
          <Text style={styles.linkText}>Edit</Text>
        </Pressable>
      )}

      <Pressable accessibilityRole="link" onPress={() => router.push('/messages')} style={styles.inbox}>
        <View style={styles.inboxIcon}>
          <Icon ios="bubble.left.and.bubble.right.fill" android="forum" size={20} color={colors.accent} />
        </View>
        <Text style={[text.title, { flex: 1 }]}>Messages</Text>
        {incomingRequests.length > 0 && (
          <View style={styles.unread}>
            <Text style={styles.unreadText}>
              {incomingRequests.length} friend request{incomingRequests.length > 1 ? 's' : ''}
            </Text>
          </View>
        )}
        {unread > 0 && (
          <View style={styles.unread}>
            <Text style={styles.unreadText}>{unread} new</Text>
          </View>
        )}
        <Text style={styles.chev}>›</Text>
      </Pressable>

      {friends.length > 0 && (
        <>
          <SectionHeader title="Friends" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 16 }} style={styles.bleed}>
            {friends.map((id) => {
              const u = users.find((x) => x.id === id);
              if (!u) return null;
              return (
                <Pressable key={id} accessibilityRole="link" onPress={() => router.push(`/user/${id}`)} style={{ alignItems: 'center', gap: 4, width: 64 }}>
                  <View style={styles.friendRing}>
                    <Avatar name={u.name} color={u.color} size={54} />
                  </View>
                  <Text style={[text.meta, { fontWeight: '700', color: colors.text }]} numberOfLines={1}>
                    {u.name.split(' ')[0]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}

      <SectionHeader title="Badges" subtitle={`${earned} of ${badges.length} earned`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 16, paddingVertical: 4 }} style={styles.bleed}>
        {badges.map((b) => (
          <View key={b.id} style={[styles.badge, !b.done && styles.badgeLocked]} accessibilityLabel={`${b.label}, ${b.done ? 'earned' : b.left}`}>
            <View style={[styles.badgeIcon, { backgroundColor: b.done ? colors.saffron : colors.border }]}>
              <Icon ios={b.ios} android={b.android} size={22} color={b.done ? colors.dark : colors.muted} />
            </View>
            <Text style={styles.badgeLabel} numberOfLines={1}>
              {b.label}
            </Text>
            <Text style={styles.badgeLeft} numberOfLines={1}>
              {b.done ? 'Earned' : b.left}
            </Text>
          </View>
        ))}
      </ScrollView>

      <Segmented
        options={[
          { id: 'ratings', label: `Ratings · ${mine.length}` },
          { id: 'games', label: `Games · ${myGames.length}` },
          { id: 'routes', label: `Routes · ${myRoutes.length}` },
        ]}
        value={tab}
        onChange={setTab}
        style={{ marginTop: 12 }}
      />

      {tab === 'ratings' && (
        <>
          {mine.length === 0 && <Text style={styles.empty}>No ratings yet. Tap + to rate your first place.</Text>}
          {mine.map((r) => {
            const p = places.find((x) => x.id === r.placeId);
            return (
              <Card key={r.id} style={styles.rating}>
                <View>
                  <PlaceCover cuisine={p?.cuisine ?? ''} height={64} compact style={{ width: 64 }} />
                  <View style={{ position: 'absolute', right: -6, bottom: -6 }}>
                    <ScoreBadge score={String(r.score)} size={30} color={scoreTier(r.score).color} />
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
        </>
      )}

      {tab === 'games' && (
        <>
          {myGames.length === 0 && <Text style={styles.empty}>You have not made a game yet.</Text>}
          {myGames.map((g) => (
            <Card key={g.id} style={styles.game}>
              <View style={styles.thumb}>
                {g.dishes.slice(0, 4).map((d) => (
                  <View key={d.name} style={{ width: '50%', height: '50%', backgroundColor: d.color }} />
                ))}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{g.title}</Text>
                <Text style={text.meta}>{g.dishes.length} dishes</Text>
              </View>
              <Button label="Play" variant="outline" onPress={() => router.push(`/game/${g.id}`)} />
            </Card>
          ))}
          <Button label="+ Make a new game" variant="quiet" onPress={() => router.push('/create-game')} />
        </>
      )}

      {tab === 'routes' && (
        <>
          {myRoutes.length === 0 && <Text style={styles.empty}>Make or save a route from Explore.</Text>}
          {myRoutes.map((r) => (
            <Card key={r.id} style={styles.game}>
              <View style={[styles.thumb, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft }]}>
                <Text style={{ fontSize: 22, fontWeight: '900', color: colors.accent }}>{r.placeIds.length}</Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: colors.muted }}>STOPS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{r.title}</Text>
                <Text style={text.meta}>{r.creatorId === myId ? 'Made by you' : 'Saved'}</Text>
              </View>
              <Button label="Open" variant="outline" onPress={() => router.push(`/route/${r.id}`)} />
            </Card>
          ))}
        </>
      )}

      <View style={{ marginTop: 20, gap: 4 }}>
        {!cloud && <Button label="Reset sample data" variant="quiet" onPress={resetAll} />}
        <Text style={[text.meta, { textAlign: 'center' }]}>App version {APP_VERSION}</Text>
      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '900', color: '#FFFFFF' }}>{value}</Text>
      <Text style={{ fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.8)' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center', paddingBottom: 32 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  banner: { backgroundColor: colors.accent, borderRadius: radius.lg, padding: 16, gap: 14, overflow: 'hidden' },
  bannerBlob: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.saffron, opacity: 0.55, right: -70, top: -90 },
  bannerBlob2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: '#FFFFFF', opacity: 0.1, left: -40, bottom: -60 },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  city: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  signOut: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: radius.pill, paddingHorizontal: 14, height: 32, justifyContent: 'center' },
  signOutText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  avatarRing: { borderWidth: 3, borderColor: '#FFFFFF', borderRadius: 44 },
  bannerMeta: { color: 'rgba(255,255,255,0.9)', fontSize: 13 },
  head: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  name: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.4 },
  loves: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  love: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  loveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stats: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(42,26,31,0.22)', borderRadius: radius.md, paddingVertical: 10 },
  statLine: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.25)' },
  survey: { gap: 12, borderColor: colors.saffron, borderWidth: 2, backgroundColor: '#FFF9EE' },
  surveyDone: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#E3F1EE', borderRadius: radius.md, padding: 12 },
  linkText: { color: colors.friend, fontWeight: '800' },
  ring: { width: 56, height: 56, borderRadius: 28, borderWidth: 5, borderColor: colors.saffron, alignItems: 'center', justifyContent: 'center' },
  ringText: { fontWeight: '800', color: colors.text, fontSize: 13 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.saffron },
  inbox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, ...shadow.card },
  inboxIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  unread: { backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  unreadText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  chev: { fontSize: 24, color: colors.muted },
  friendRing: { borderWidth: 2, borderColor: colors.saffron, borderRadius: 30, padding: 2 },
  badge: { width: 104, alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 6, backgroundColor: colors.surface, borderRadius: radius.md, ...shadow.card },
  badgeLocked: { backgroundColor: '#FBF4EC', shadowOpacity: 0, elevation: 0, borderWidth: 1, borderColor: colors.border },
  badgeIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  badgeLabel: { fontSize: 13, fontWeight: '800', color: colors.text },
  badgeLeft: { ...type.eyebrow, fontSize: 9, letterSpacing: 0.4 },
  empty: { textAlign: 'center', color: colors.muted, paddingVertical: 18 },
  rating: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  game: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 52, height: 52, borderRadius: 12, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' },
});
