import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import type { NativeStackNavigationOptions } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme } from '@/theme/useTheme';
import { useLedger } from '@/store/ledger';
// Web: starts listening for the browser's install prompt, which fires once, early.
import '@/lib/install';

// Hold the native splash until the persisted ledger has been read.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const isIOS = Platform.OS === 'ios';

const REVIEW_OPTIONS: NativeStackNavigationOptions = isIOS
  ? {
      headerShown: false,
      presentation: 'formSheet',
      sheetGrabberVisible: true,
      sheetAllowedDetents: [0.92],
      sheetCornerRadius: 28,
    }
  : {
      headerShown: false,
      presentation: 'modal',
      animation: 'slide_from_bottom',
    };

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const hydrated = useLedger((s) => s.hydrated);

  useEffect(() => {
    if (hydrated) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [hydrated]);

  if (!hydrated) return null;

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.ink,
      border: colors.separator,
      primary: colors.accent,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navTheme}>
        <StatusBar style="auto" />
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.ink,
              contentStyle: { backgroundColor: colors.background },
              headerBackButtonDisplayMode: 'minimal',
            }}
          >
            <Stack.Screen
              name="index"
              options={{
                headerLargeTitleEnabled: isIOS,
                headerLargeTitleShadowVisible: false,
                headerTransparent: false,
              }}
            />
            <Stack.Screen name="review" options={REVIEW_OPTIONS} />
            <Stack.Screen name="entry/[id]" options={{ title: '', headerLargeTitleEnabled: false }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          </Stack>
        </View>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
