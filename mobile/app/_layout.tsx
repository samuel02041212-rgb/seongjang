import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Alert, Platform } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Scrollbar } from '@/components/scrollbar';
import { SessionProvider, useSession } from '@/components/session';
import { useDark } from '@/lib/colors';

export { ErrorBoundary } from 'expo-router';

// 브라우저 미리보기에는 Alert가 없어 안내·확인 창이 안 뜬다. 브라우저 창으로 대신 띄운다.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title, message, buttons) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const action = buttons?.find((b) => b.style !== 'cancel');
    if (!buttons || buttons.length < 2) {
      window.alert(text);
      action?.onPress?.();
    } else if (window.confirm(text)) action?.onPress?.();
  };
}

function Screens() {
  const { ready, me } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // 로그아웃하면 가입 화면이 아니라 로그인 화면으로
  useEffect(() => {
    if (ready && !me && pathname !== '/login' && pathname !== '/email') router.replace('/login');
  }, [ready, me, pathname, router]);
  if (!ready) return null;
  const done = !!me?.profileDone;
  return (
    // 화면 아래가 휴대폰 버튼(내비게이션 바)에 가리지 않게 여백을 둔다. 탭·로그인·글 보기는 직접 처리
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false, contentStyle: { paddingBottom: insets.bottom } }}>
      <Stack.Protected guard={!me}>
        <Stack.Screen name="login" options={{ headerShown: false, contentStyle: {} }} />
        <Stack.Screen name="email" options={{ title: '이메일' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!me && !done}>
        <Stack.Screen name="profile-setup" options={{ title: '프로필 입력', headerBackVisible: false }} />
      </Stack.Protected>
      <Stack.Protected guard={done}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, contentStyle: {} }} />
        <Stack.Screen name="write" options={{ presentation: 'modal', title: '묵상 쓰기' }} />
        <Stack.Screen name="post/[id]" options={{ title: '', contentStyle: {} }} />
        <Stack.Screen name="user/[id]" options={{ title: '' }} />
        <Stack.Screen name="passage" options={{ presentation: 'modal', title: '본문' }} />
        <Stack.Screen name="notifications" options={{ title: '알림' }} />
        <Stack.Screen name="notice/[id]" options={{ title: '공지' }} />
        <Stack.Screen name="settings" options={{ title: '설정' }} />
        <Stack.Screen name="community/[id]" options={{ title: '공동체 관리' }} />
        <Stack.Screen name="invite/[code]" options={{ title: '공동체 가입' }} />
        <Stack.Screen name="day/[date]" options={{ title: '' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const dark = useDark();
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
          <Screens />
          {Platform.OS === 'web' ? <Scrollbar /> : null}
        </ThemeProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
