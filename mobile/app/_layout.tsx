import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from '@/components/session';

export { ErrorBoundary } from 'expo-router';

function Screens() {
  const { ready, me } = useSession();
  if (!ready) return null;
  const done = !!me?.profileDone;
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>
      <Stack.Protected guard={!me}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="email" options={{ title: '이메일' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!me && !done}>
        <Stack.Screen name="profile-setup" options={{ title: '프로필 입력', headerBackVisible: false }} />
      </Stack.Protected>
      <Stack.Protected guard={done}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="write" options={{ presentation: 'modal', title: '묵상 쓰기' }} />
        <Stack.Screen name="post/[id]" options={{ title: '' }} />
        <Stack.Screen name="user/[id]" options={{ title: '' }} />
        <Stack.Screen name="passage" options={{ presentation: 'modal', title: '본문' }} />
        <Stack.Screen name="notifications" options={{ title: '알림' }} />
        <Stack.Screen name="settings" options={{ title: '설정' }} />
        <Stack.Screen name="community/[id]" options={{ title: '공동체 관리' }} />
        <Stack.Screen name="invite/[code]" options={{ title: '공동체 가입' }} />
        <Stack.Screen name="day/[date]" options={{ title: '' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
          <Screens />
        </ThemeProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
