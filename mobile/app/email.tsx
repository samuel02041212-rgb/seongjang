import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView } from 'react-native';

import { useSession } from '@/components/session';
import { Button, Field, T } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { useColors } from '@/lib/colors';

/** 이메일 가입(mode=signup) / 비밀번호 재설정(mode=reset): 인증번호 → 비밀번호 */
export default function Email() {
  const c = useColors();
  const { mode } = useLocalSearchParams<{ mode: 'signup' | 'reset' }>();
  const reset = mode === 'reset';
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [auto, setAuto] = useState(false);
  const [password, setPassword] = useState('');

  async function send() {
    try {
      const res = await api<{ devCode?: string }>('/api/auth/email/code', 'POST', {
        email,
        purpose: reset ? 'reset' : 'signup',
      });
      setSent(true);
      setAuto(!!res.devCode);
      if (res.devCode) setCode(res.devCode);
    } catch (e) {
      Alert.alert('인증번호', errorText(e));
    }
  }

  async function submit() {
    try {
      const { token } = await api<{ token: string }>(
        reset ? '/api/auth/email/reset' : '/api/auth/email/signup',
        'POST',
        { email, code, password },
      );
      await signIn(token);
    } catch (e) {
      Alert.alert(reset ? '비밀번호 재설정' : '가입', errorText(e));
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{ padding: 24, gap: 14 }}
      keyboardShouldPersistTaps="handled"
    >
      <T size={20} bold>
        {reset ? '비밀번호 재설정' : '이메일로 가입'}
      </T>
      <Field
        label="이메일"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!sent}
      />
      {!sent ? (
        <Button title="다음" onPress={send} disabled={!email.includes('@')} />
      ) : (
        <>
          {auto ? (
            <T muted>지금은 메일 인증 없이 가입할 수 있어요. 비밀번호만 정해 주세요.</T>
          ) : (
            <Field label="인증번호 6자리" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
          )}
          <Field
            label={reset ? '새 비밀번호 (8자 이상)' : '비밀번호 (8자 이상)'}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <Button
            title={reset ? '비밀번호 바꾸기' : '가입하기'}
            onPress={submit}
            disabled={code.length !== 6 || password.length < 8}
          />
          {!auto ? <Button title="인증번호 다시 받기" kind="text" onPress={send} /> : null}
        </>
      )}
    </ScrollView>
  );
}
