import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { AppStoreProvider } from '@/src/state/AppStore';
import { colors } from '@/src/theme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.accent, text: colors.text },
};

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerTintColor: colors.accent, headerTitleStyle: { color: colors.text } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="rate" options={{ presentation: 'modal', title: 'Rate a place' }} />
          <Stack.Screen name="game/[id]" options={{ title: 'Play' }} />
          <Stack.Screen name="create-game" options={{ presentation: 'modal', title: 'Create a game' }} />
        </Stack>
      </ThemeProvider>
    </AppStoreProvider>
  );
}
