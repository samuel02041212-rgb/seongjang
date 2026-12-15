import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Alert, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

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
  // 스크롤바: 얇게, 위아래 화살표 없이
  const style = document.createElement('style');
  style.textContent = `::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-button{display:none}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:rgba(128,128,128,.4) padding-box;border-radius:3px/93px;border-block:90px solid transparent;min-height:220px}@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:rgba(128,128,128,.4) transparent}}`;
  document.head.appendChild(style);
}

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
  const dark = useDark();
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
