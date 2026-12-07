import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { RatingDetailsView } from '@/components/RatingDetailsView';
import { Avatar, Button, Card, ScoreBadge, SectionTitle, text } from '@/components/ui';
import { ME } from '@/src/data/sample';
import { useStore } from '@/src/state/AppStore';
import { useAuth } from '@/src/state/AuthStore';
import { colors } from '@/src/theme';
import { APP_VERSION } from '@/src/version';

export default function ProfileScreen() {
  const { me, ratings, places, follows, games, routes, savedRoutes, resetAll } = useStore();
  const myRoutes = routes.filter((r) => r.creatorId === ME || savedRoutes.includes(r.id));
  const { user, signOut } = useAuth();
  const fullName = user ? `${user.name} ${user.surname}` : me.name;
  const mine = ratings.filter((r) => r.userId === ME);
  const myGames = games.filter((g) => g.creatorId === ME);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Button label="Sign out" variant="outline" onPress={signOut} style={{ alignSelf: 'flex-end' }} />
      <View style={styles.head}>
        <Avatar name={fullName} color={me.color} size={76} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={text.meta}>
            {user?.email ?? `@${me.handle}`} · {me.city}
          </Text>
          <Text style={[text.body, { marginTop: 4 }]}>{me.bio}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat value={mine.length} label="Ratings" />
        <Stat value={myGames.length} label="Games" />
        <Stat value={follows.length} label="Following" />
      </View>

      <SectionTitle>My ratings</SectionTitle>
      {mine.length === 0 && <Text style={text.meta}>No ratings yet. Rate a place from the map.</Text>}
      {mine.map((r) => {
        const p = places.find((x) => x.id === r.placeId);
        return (
          <View key={r.id} style={styles.rating}>
            <ScoreBadge score={String(r.score)} size={40} />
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
  content: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  name: { fontSize: 22, fontWeight: '700', color: colors.text },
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
