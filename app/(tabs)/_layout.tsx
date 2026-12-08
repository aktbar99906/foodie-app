import { router, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View, type ColorValue } from 'react-native';

import { LogoMark, Wordmark } from '@/components/brand';
import { Button } from '@/components/ui';

import { colors, shadow } from '@/src/theme';

type IconName = { ios: string; android: string; web: string };

function icon(name: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <View style={{ paddingHorizontal: 14, paddingVertical: 3, borderRadius: 999, backgroundColor: focused ? colors.soft : 'transparent' }}>
        <SymbolView name={name as any} tintColor={color} size={24} />
      </View>
    );
  };
}

// The raised "+" button: rating is the main thing people do here, so it sits in the thumb's reach on every tab.
function RateButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Rate a place"
      onPress={() => router.push('/rate')}
      style={{ flex: 1, alignItems: 'center' }}>
      <View
        style={{
          width: 54,
          height: 54,
          borderRadius: 27,
          marginTop: -14,
          backgroundColor: colors.accent,
          borderWidth: 4,
          borderColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          ...shadow.float,
        }}>
        <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' } as any} tintColor="#FFFFFF" size={28} />
      </View>
      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.accent, marginTop: 1 }}>Rate</Text>
    </Pressable>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          height: 66,
          paddingTop: 6,
          ...shadow.float,
        },
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontWeight: '900', fontSize: 26, color: colors.text, letterSpacing: -0.6 },
        headerTitleAlign: 'left',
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
          ),
          tabBarIcon: icon({ ios: 'map', android: 'map', web: 'map' }),
        }}
      />
      <Tabs.Screen
        name="games"
        options={{
          title: 'Games',
          tabBarIcon: icon({ ios: 'gamecontroller', android: 'sports_esports', web: 'sports_esports' }),
        }}
      />
      <Tabs.Screen name="add" options={{ title: 'Rate', tabBarButton: () => <RateButton /> }} />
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
