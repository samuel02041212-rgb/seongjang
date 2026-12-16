import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { useSession } from '@/components/session';
import { Button, Field, T } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { WEB_URL } from '@/lib/config';

/** 처음 한 번: 닉네임·출석 교회 + 이용약관 동의 */
export default function ProfileSetup() {
  const c = useColors();
  const { me, refresh, signOut } = useSession();
  const [nickname, setNickname] = useState(me?.nickname ?? '');
  const [church, setChurch] = useState(me?.church ?? '');
  const [agree, setAgree] = useState(false);

  async function save() {
    try {
      await api('/api/me', 'PATCH', { nickname, church, agreeTerms: true });
      await refresh();
    } catch (e) {
      Alert.alert('프로필', errorText(e));
    }
  }

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: 24, gap: 16 }}>
      <T muted>성경나눔장소에서 사용할 이름과 출석 교회를 알려 주세요.</T>
      <Field label="닉네임" value={nickname} onChangeText={setNickname} maxLength={20} />
      <Field label="출석 교회" value={church} onChangeText={setChurch} maxLength={40} placeholder="예) 사랑교회" />

      <Pressable onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: agree ? c.accent : c.line,
            backgroundColor: agree ? c.accent : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {agree ? <Text style={{ color: c.onAccent, fontWeight: '700' }}>✓</Text> : null}
        </View>
        <View style={{ flex: 1 }}>
          <T>이용약관과 개인정보처리방침에 동의합니다.</T>
          <T muted size={13}>
            욕설·음란물·비방 등 부적절한 글은 허용되지 않으며, 신고되면 삭제되고 이용이 제한될 수 있습니다.
          </T>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Button title="이용약관" kind="text" onPress={() => void WebBrowser.openBrowserAsync(`${WEB_URL}/terms`)} />
        <Button title="개인정보처리방침" kind="text" onPress={() => void WebBrowser.openBrowserAsync(`${WEB_URL}/privacy`)} />
      </View>

      <Button title="시작하기" onPress={save} disabled={!nickname.trim() || !church.trim() || !agree} />
      <Button title="다른 계정으로 로그인" kind="text" onPress={signOut} />
    </ScrollView>
  );
}
