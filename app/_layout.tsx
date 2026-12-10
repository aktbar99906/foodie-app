import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { SyncBanner } from '@/components/SyncBanner';
import { AppStoreProvider, useStore } from '@/src/state/AppStore';
import { AuthProvider, useAuth } from '@/src/state/AuthStore';
import { colors } from '@/src/theme';

export { ErrorBoundary } from 'expo-router';

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.accent, text: colors.text },
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppStoreProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="dark" />
          <RootStack />
          <SyncBanner />
        </ThemeProvider>
      </AppStoreProvider>
    </AuthProvider>
  );
}

function RootStack() {
  const { ready, user, recovering } = useAuth();
  const { ready: dataReady } = useStore();
  if (!ready) return null;
  const signedIn = !!user && !recovering;
  // Wait for the first load from the server, so no screen opens with empty data.
  if (signedIn && !dataReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerTintColor: colors.accent, headerTitleStyle: { color: colors.text } }}>
      {/* Signed out: welcome, register, sign in, forgot password */}
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
      {/* Opened a password-reset link: choose a new password first */}
      <Stack.Protected guard={!!user && recovering}>
        <Stack.Screen name="new-password" options={{ title: 'New password', headerBackVisible: false }} />
      </Stack.Protected>
      {/* Signed in: the app */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="rate" options={{ presentation: 'modal', title: 'Rate a place' }} />
        <Stack.Screen name="game/[id]" options={{ title: 'Play' }} />
        <Stack.Screen name="game-photos/[id]" options={{ title: 'Dish photos' }} />
        <Stack.Screen name="photo-credits" options={{ title: 'Photo credits' }} />
        <Stack.Screen name="album/[id]" options={{ title: 'Photos' }} />
        <Stack.Screen name="create-game" options={{ presentation: 'modal', title: 'Create a game' }} />
        <Stack.Screen name="route/[id]" options={{ title: 'Route' }} />
        <Stack.Screen name="create-route" options={{ presentation: 'modal', title: 'Create a route' }} />
        <Stack.Screen name="vote/[id]" options={{ title: 'Group vote' }} />
        <Stack.Screen name="taste-survey" options={{ title: 'Taste survey' }} />
        <Stack.Screen name="user/[id]" options={{ title: 'Profile' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
        <Stack.Screen name="messages" options={{ title: 'Messages' }} />
        <Stack.Screen name="create-vote" options={{ presentation: 'modal', title: 'Start a group vote' }} />
      </Stack.Protected>
    </Stack>
  );
}
