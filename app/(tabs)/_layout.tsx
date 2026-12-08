import { router, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { View, type ColorValue } from 'react-native';

import { LogoMark, Wordmark } from '@/components/brand';
import { Button } from '@/components/ui';

import { colors } from '@/src/theme';

type IconName = { ios: string; android: string; web: string };

function icon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <SymbolView name={name as any} tintColor={color} size={26} />;
  };
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontWeight: '700', fontSize: 22, color: colors.text },
        headerShadowVisible: false,
        headerShown: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Map',
          tabBarLabel: 'Home',
          headerRight: () => (
            <Button label="Add rate" onPress={() => router.push('/rate')} style={{ marginRight: 12, minHeight: 38, paddingHorizontal: 14 }} />
          ),
          headerTitle: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <LogoMark size={34} />
              <Wordmark size={24} />
            </View>
          ), tabBarIcon: icon({ ios: 'map', android: 'map', web: 'map' }) }}
      />
      <Tabs.Screen
        name="games"
        options={{
          title: 'Games',
          tabBarIcon: icon({ ios: 'gamecontroller', android: 'sports_esports', web: 'sports_esports' }),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{ title: 'Explore', tabBarIcon: icon({ ios: 'safari', android: 'explore', web: 'explore' }) }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: icon({ ios: 'person.crop.circle', android: 'person', web: 'person' }),
        }}
      />
    </Tabs>
  );
}
