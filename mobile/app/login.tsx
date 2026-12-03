import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth, type AuthUser } from '@/components/AuthProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { apiFetch } from '@/lib/api';

WebBrowser.maybeCompleteAuthSession();

const discovery = {
  authorizationEndpoint: 'https://kauth.kakao.com/oauth/authorize',
  tokenEndpoint: 'https://kauth.kakao.com/oauth/token',
};

const kakaoRestApiKey =
  process.env.EXPO_PUBLIC_KAKAO_REST_API_KEY?.trim() || '';

export default function LoginScreen() {
  const colors = Colors[useColorScheme() ?? 'light'];
  const { signInWithToken } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'seongjang',
    path: 'oauth',
  });

  const [request, , promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: kakaoRestApiKey,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: false,
      extraParams: {
        prompt: 'login',
      },
    },
    discovery,
  );

  async function onKakaoLogin() {
    if (!kakaoRestApiKey) {
      setError('카카오 REST API 키가 없습니다. EXPO_PUBLIC_KAKAO_REST_API_KEY를 설정하세요.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const result = await promptAsync();
      if (result.type !== 'success' || !result.params.code) {
        if (result.type !== 'dismiss' && result.type !== 'cancel') {
          setError('카카오 로그인을 완료하지 못했습니다.');
        }
        return;
      }

      const data = await apiFetch<{
        accessToken: string;
        user: AuthUser;
      }>('/api/auth/mobile/kakao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: result.params.code,
          redirectUri,
          remember: true,
        }),
      });

      await signInWithToken(data.accessToken, data.user);
    } catch {
      setError('로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setPending(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <Text style={[styles.brand, { color: colors.text }]}>성경나눔장소</Text>
        <Text style={[styles.hint, { color: colors.muted }]}>
          카카오 계정으로 로그인하세요
        </Text>

        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : null}

        <Pressable
          disabled={pending || !request || !kakaoRestApiKey}
          onPress={() => void onKakaoLogin()}
          style={[
            styles.button,
            { opacity: pending || !request || !kakaoRestApiKey ? 0.6 : 1 },
          ]}
        >
          {pending ? (
            <ActivityIndicator color="#191919" />
          ) : (
            <Text style={styles.buttonText}>카카오로 시작하기</Text>
          )}
        </Pressable>

        <Text style={[styles.redirect, { color: colors.muted }]}>
          Redirect URI{'\n'}
          {redirectUri}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  brand: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  hint: {
    marginTop: 10,
    fontSize: 14,
    textAlign: 'center',
  },
  error: {
    marginTop: 16,
    color: '#b91c1c',
    fontSize: 13,
    textAlign: 'center',
  },
  button: {
    marginTop: 28,
    backgroundColor: '#FEE500',
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#191919',
    fontSize: 16,
    fontWeight: '700',
  },
  redirect: {
    marginTop: 24,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
