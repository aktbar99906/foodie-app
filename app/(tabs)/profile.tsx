import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlaceCover } from '@/components/brand';
import { RatingDetailsView } from '@/components/RatingDetailsView';
import { Avatar, Button, Card, ScoreBadge, SectionTitle, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { CUISINE_LABEL, cuisineFeelings, progress } from '@/src/survey/questions';
import { useAuth } from '@/src/state/AuthStore';
import { colors } from '@/src/theme';
import { APP_VERSION } from '@/src/version';

export default function ProfileScreen() {
  const { me, ratings, places, follows, games, routes, savedRoutes, resetAll, surveys, friends, messages, unreadFrom, users } = useStore();
  const unread = Object.keys(messages).reduce((n, id) => n + unreadFrom(id), 0);
  const myRoutes = routes.filter((r) => r.creatorId === ME || savedRoutes.includes(r.id));
  const { user, signOut } = useAuth();
  const fullName = user ? `${user.name} ${user.surname}` : me.name;
  const mine = ratings.filter((r) => r.userId === ME);
  const myGames = games.filter((g) => g.creatorId === ME);
  const mySurvey = surveys[ME] ?? {};
  const survey = progress(mySurvey);
  const feelings = cuisineFeelings(mySurvey);
  const loves = [
    ...(typeof mySurvey.favDish === 'string' && mySurvey.favDish ? [mySurvey.favDish] : []),
    ...Object.keys(feelings)
      .filter((k) => feelings[k] === 'love')
      .map((k) => CUISINE_LABEL[k].charAt(0).toUpperCase() + CUISINE_LABEL[k].slice(1)),
  ].slice(0, 4);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <View style={styles.bannerBlob} />
        <View style={styles.bannerBlob2} />
        <Button label="Sign out" variant="outline" onPress={signOut} style={{ alignSelf: 'flex-end' }} />
        <View style={styles.head}>
          <View style={styles.avatarRing}>
            <Avatar name={fullName} color={me.color} size={76} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{fullName}</Text>
            <Text style={styles.bannerMeta}>
              {user?.email ?? `@${me.handle}`} · {me.city}
            </Text>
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
      </View>

      <Card style={styles.survey}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.ring}>
            <Text style={styles.ringText}>{survey.percent}%</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{survey.percent === 100 ? 'Your taste profile is complete' : 'Complete your profile'}</Text>
            <Text style={text.meta}>
              {survey.percent === 100
                ? 'Your answers power your taste twins and picks. Change them any time.'
                : `Take the taste survey (${survey.total - survey.done} questions left) to get better taste twins and picks made for you.`}
            </Text>
          </View>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${survey.percent}%` }]} />
        </View>
        <Button
          label={survey.done === 0 ? 'Start the taste survey' : survey.percent === 100 ? 'Edit my answers' : 'Continue the survey'}
          onPress={() => router.push(survey.percent === 100 ? { pathname: '/taste-survey', params: { from: 'start' } } : '/taste-survey')}
        />
      </Card>

      <View style={styles.stats}>
        <Stat value={mine.length} label="Ratings" />
        <Stat value={friends.length} label="Friends" />
        <Stat value={follows.length} label="Following" />
      </View>

      <Pressable accessibilityRole="link" onPress={() => router.push('/messages')}>
        <Card style={styles.inbox}>
          <Text style={[text.title, { flex: 1 }]}>Messages</Text>
          {unread > 0 && (
            <View style={styles.unread}>
              <Text style={styles.unreadText}>{unread} new</Text>
            </View>
          )}
          <Text style={text.meta}>›</Text>
        </Card>
      </Pressable>

      {friends.length > 0 && (
        <>
          <SectionTitle>Friends</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
            {friends.map((id) => {
              const u = users.find((x) => x.id === id);
              if (!u) return null;
              return (
                <Pressable key={id} accessibilityRole="link" onPress={() => router.push(`/user/${id}`)} style={{ alignItems: 'center', gap: 4, width: 72 }}>
                  <Avatar name={u.name} color={u.color} size={56} />
                  <Text style={text.meta} numberOfLines={1}>
                    {u.name.split(' ')[0]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}

      <SectionTitle>My ratings</SectionTitle>
      {mine.length === 0 && <Text style={text.meta}>No ratings yet. Rate a place from the map.</Text>}
      {mine.map((r) => {
        const p = places.find((x) => x.id === r.placeId);
        return (
          <View key={r.id} style={styles.rating}>
            <View>
              <PlaceCover cuisine={p?.cuisine ?? ''} height={56} compact style={{ width: 56 }} />
              <View style={{ position: 'absolute', right: -6, bottom: -6 }}>
                <ScoreBadge score={String(r.score)} size={28} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{p?.name}</Text>
              <Text style={text.meta}>
                {p?.area} · {r.createdAt}
                {r.review ? ` · “${r.review}”` : ''}
              </Text>
              <RatingDetailsView details={r.details} country={p?.country} />
            </View>
          </View>
        );
      })}

      <SectionTitle>Games I made</SectionTitle>
      {myGames.map((g) => (
        <Card key={g.id} style={styles.game}>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{g.title}</Text>
            <Text style={text.meta}>{g.dishes.length} dishes</Text>
          </View>
          <Button label="Play" variant="outline" onPress={() => router.push(`/game/${g.id}`)} />
        </Card>
      ))}

      <SectionTitle>My routes</SectionTitle>
      {myRoutes.length === 0 && <Text style={text.meta}>Make or save a route from Explore.</Text>}
      {myRoutes.map((r) => (
        <Card key={r.id} style={styles.game}>
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{r.title}</Text>
            <Text style={text.meta}>
              {r.placeIds.length} stops · {r.creatorId === ME ? 'made by you' : 'saved'}
            </Text>
          </View>
          <Button label="Open" variant="outline" onPress={() => router.push(`/route/${r.id}`)} />
        </Card>
      ))}

      <Button label="Reset sample data" variant="quiet" onPress={resetAll} />
      <Text style={[text.meta, { textAlign: 'center' }]}>App version {APP_VERSION}</Text>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: colors.text }}>{value}</Text>
      <Text style={text.meta}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  inbox: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unread: { backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  unreadText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  banner: { backgroundColor: colors.accent, borderRadius: 22, padding: 16, gap: 12, overflow: 'hidden' },
  bannerBlob: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.saffron, opacity: 0.55, right: -70, top: -90 },
  bannerBlob2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: '#FFFFFF', opacity: 0.1, left: -40, bottom: -60 },
  avatarRing: { borderWidth: 3, borderColor: '#FFFFFF', borderRadius: 44 },
  bannerMeta: { color: 'rgba(255,255,255,0.9)', fontSize: 13 },
  loves: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  love: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  loveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  survey: { gap: 12, borderColor: colors.saffron, borderWidth: 2, backgroundColor: '#FFF9EE' },
  ring: { width: 56, height: 56, borderRadius: 28, borderWidth: 5, borderColor: colors.saffron, alignItems: 'center', justifyContent: 'center' },
  ringText: { fontWeight: '800', color: colors.text, fontSize: 13 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.saffron },
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  name: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  stats: { flexDirection: 'row', gap: 8 },
  rating: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  game: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
