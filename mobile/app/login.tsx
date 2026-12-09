import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/components/session';
import { Button, Field, T } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { openKakao } from '@/lib/kakao';

export default function Login() {
  const c = useColors();
  const dark = useColorScheme() === 'dark';
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [apple, setApple] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') void AppleAuthentication.isAvailableAsync().then(setApple);
  }, []);

  async function kakao() {
    try {
      const params = await openKakao();
      if (params?.token) await signIn(String(params.token));
    } catch (e) {
      Alert.alert('카카오 로그인', errorText(e));
    }
  }

  async function appleLogin() {
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME],
      });
      const nickname = [cred.fullName?.familyName, cred.fullName?.givenName].filter(Boolean).join('');
      const { token } = await api<{ token: string }>('/api/auth/apple', 'POST', {
        identityToken: cred.identityToken,
        nickname: nickname || undefined,
      });
      await signIn(token);
    } catch (e) {
      if ((e as { code?: string }).code !== 'ERR_REQUEST_CANCELED') Alert.alert('Apple 로그인', errorText(e));
    }
  }

  async function emailLogin() {
    try {
      const { token } = await api<{ token: string }>('/api/auth/email/login', 'POST', { email, password });
      await signIn(token);
    } catch (e) {
      Alert.alert('로그인', errorText(e));
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 12, flexGrow: 1, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center', gap: 8, marginBottom: 24 }}>
            <Image source={require('@/assets/images/logo.png')} style={{ width: 80, height: 80 }} />
            <T size={24} bold>
              성경나눔장소
            </T>
            <T muted>말씀을 묵상하고 공동체와 나누는 곳</T>
          </View>

          <Pressable
            onPress={kakao}
            style={{ backgroundColor: '#FEE500', borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
          >
            <Text style={{ color: '#191919', fontSize: 16, fontWeight: '600' }}>카카오로 시작하기</Text>
          </Pressable>
          {apple ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={
                dark
                  ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                  : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
              }
              cornerRadius={12}
              style={{ width: '100%', height: 50 }}
              onPress={appleLogin}
            />
          ) : null}

          <T muted style={{ textAlign: 'center', marginVertical: 12 }}>
            또는 이메일로
          </T>
          <Field
            placeholder="이메일"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Field placeholder="비밀번호" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
          <Button title="로그인" kind="outline" onPress={emailLogin} disabled={!email || !password} />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
            <Button title="이메일로 가입" kind="text" onPress={() => router.push('/email?mode=signup')} />
            <Button title="비밀번호 찾기" kind="text" onPress={() => router.push('/email?mode=reset')} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
