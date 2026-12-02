import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import type { NativeStackNavigationOptions } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Newsreader_500Medium, Newsreader_600SemiBold, useFonts } from '@expo-google-fonts/newsreader';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SheetHost, ToastHost } from '@/components/ui';
import { useAutoBackup } from '@/lib/backup';
import { useTheme } from '@/theme/useTheme';
import { useLedger } from '@/store/ledger';
// Web: starts listening for the browser's install prompt, which fires once, early.
import '@/lib/install';

// Hold the native splash until the fonts and the persisted ledger are ready.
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

// Screens that draw their own serif title: a transparent header with only the back button.
const BARE_HEADER: NativeStackNavigationOptions = {
  headerShown: true,
  headerTransparent: true,
  headerShadowVisible: false,
  title: '',
};

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const hydrated = useLedger((s) => s.hydrated);
  const onboarded = useLedger((s) => s.onboardedAt !== null);
  const [fontsLoaded, fontError] = useFonts({
    Newsreader_500Medium,
    Newsreader_600SemiBold,
  });
  useAutoBackup();

  const ready = hydrated && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  if (!ready) return null;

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
            <Stack.Protected guard={!onboarded}>
              <Stack.Screen
                name="onboarding"
                options={{ headerShown: false, gestureEnabled: false }}
              />
            </Stack.Protected>
            <Stack.Protected guard={onboarded}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="review" options={REVIEW_OPTIONS} />
              <Stack.Screen name="entry/[id]" options={BARE_HEADER} />
              <Stack.Screen name="settings" options={BARE_HEADER} />
              <Stack.Screen name="week" options={BARE_HEADER} />
              <Stack.Screen name="profile" options={{ ...BARE_HEADER, gestureEnabled: false }} />
            </Stack.Protected>
          </Stack>
          <ToastHost />
          <SheetHost />
        </View>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
