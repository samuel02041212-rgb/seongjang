import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { useMe, useSession } from '@/components/session';
import { Avatar, Button, Field, Row, Section, T } from '@/components/ui';
import { api, errorText, type Author, type NotificationType } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { CONTACT_EMAIL, WEB_URL } from '@/lib/config';
import { openKakao } from '@/lib/kakao';
import { bumpFeed } from '@/lib/use-feed';

const NOTIFY: [NotificationType, string][] = [
  ['COMMENT', '내 묵상에 댓글'],
  ['REPLY', '내 댓글에 답글'],
  ['LIKE', '좋아요'],
  ['PRAY', '기도'],
  ['JOIN_REQUEST', '공동체 가입 신청 (대표)'],
  ['JOIN_APPROVED', '공동체 가입 승인'],
  ['COMMUNITY_APPROVED', '공동체 개설 승인'],
];

const PROVIDER = { KAKAO: '카카오', APPLE: 'Apple', EMAIL: '이메일' } as const;

export default function Settings() {
  const c = useColors();
  const me = useMe();
  const { refresh, signOut } = useSession();
  const [nickname, setNickname] = useState(me.nickname ?? '');
  const [church, setChurch] = useState(me.church ?? '');
  const [gender, setGender] = useState(me.gender);
  const [birthDate, setBirthDate] = useState(me.birthDate ?? '');
  const [blocked, setBlocked] = useState<Author[]>([]);
  const [emailForm, setEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');

  const loadBlocks = useCallback(async () => {
    setBlocked((await api<{ users: Author[] }>('/api/me/blocks').catch(() => ({ users: [] }))).users);
  }, []);
  useEffect(() => {
    void loadBlocks();
  }, [loadBlocks]);

  async function patch(data: object, done?: string) {
    try {
      await api('/api/me', 'PATCH', data);
      await refresh();
      if (done) Alert.alert('설정', done);
    } catch (e) {
      Alert.alert('설정', errorText(e));
    }
  }

  function toggleNotify(type: NotificationType, on: boolean) {
    const muted = on ? me.mutedNotifications.filter((t) => t !== type) : [...me.mutedNotifications, type];
    void patch({ mutedNotifications: muted });
  }

  const has = (p: keyof typeof PROVIDER) => me.loginMethods.some((m) => m.provider === p);

  async function linkKakao() {
    try {
      const { ticket } = await api<{ ticket: string }>('/api/me/login-methods', 'POST', { provider: 'KAKAO' });
      const res = await openKakao(ticket);
      if (res?.linked) {
        await refresh();
        Alert.alert('로그인 연결', '카카오가 연결되었습니다.');
      }
    } catch (e) {
      Alert.alert('로그인 연결', errorText(e));
    }
  }

  async function linkApple() {
    try {
      const cred = await AppleAuthentication.signInAsync({ requestedScopes: [] });
      await api('/api/me/login-methods', 'POST', { provider: 'APPLE', identityToken: cred.identityToken });
      await refresh();
    } catch (e) {
      if ((e as { code?: string }).code !== 'ERR_REQUEST_CANCELED') Alert.alert('로그인 연결', errorText(e));
    }
  }

  async function sendCode() {
    try {
      const res = await api<{ devCode?: string }>('/api/auth/email/code', 'POST', { email, purpose: 'signup' });
      if (res.devCode) setCode(res.devCode);
      Alert.alert('인증번호', res.devCode ? `개발용 인증번호: ${res.devCode}` : '메일로 인증번호를 보냈어요.');
    } catch (e) {
      Alert.alert('인증번호', errorText(e));
    }
  }

  async function linkEmail() {
    try {
      await api('/api/me/login-methods', 'POST', { provider: 'EMAIL', email, code, password });
      setEmailForm(false);
      await refresh();
    } catch (e) {
      Alert.alert('로그인 연결', errorText(e));
    }
  }

  function unlink(p: keyof typeof PROVIDER) {
    Alert.alert(`${PROVIDER[p]} 연결 해제`, '이 방법으로는 더 이상 로그인할 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '해제',
        style: 'destructive',
        onPress: async () => {
          await api(`/api/me/login-methods?provider=${p}`, 'DELETE').catch((e) => Alert.alert('연결 해제', errorText(e)));
          await refresh();
        },
      },
    ]);
  }

  function leave(id: string, name: string) {
    Alert.alert(`${name}에서 나갈까요?`, '올린 글은 남아 있어요. 다시 가입하려면 초대 링크가 필요해요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '나가기',
        style: 'destructive',
        onPress: async () => {
          await api(`/api/communities/${id}/members/${me.id}`, 'DELETE').catch((e) => Alert.alert('나가기', errorText(e)));
          bumpFeed();
          await refresh();
        },
      },
    ]);
  }

  function deleteAccount() {
    Alert.alert(
      '회원 탈퇴',
      '탈퇴하면 내 묵상·댓글·반응이 모두 삭제되고 되돌릴 수 없어요. 대표인 공동체는 가장 오래된 멤버에게 넘어갑니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '탈퇴',
          style: 'destructive',
          onPress: async () => {
            try {
              await api('/api/me', 'DELETE');
              await signOut();
            } catch (e) {
              Alert.alert('회원 탈퇴', errorText(e));
            }
          },
        },
      ],
    );
  }

  const chip = (label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: on ? c.accent : c.line,
        backgroundColor: on ? c.accent : 'transparent',
      }}
    >
      <Text style={{ color: on ? c.onAccent : c.text, fontWeight: on ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ paddingBottom: 60 }}>
      <Section title="프로필" />
      <View style={{ paddingHorizontal: 20, gap: 12 }}>
        <Field label="닉네임" value={nickname} onChangeText={setNickname} maxLength={20} />
        <Field label="출석 교회" value={church} onChangeText={setChurch} maxLength={40} />
        <T muted size={13} bold>
          성별 (선택)
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {chip('남', gender === 'M', () => setGender('M'))}
          {chip('여', gender === 'F', () => setGender('F'))}
          {chip('선택 안 함', !gender, () => setGender(null))}
        </View>
        <Field
          label="생년월일 (선택)"
          value={birthDate}
          onChangeText={setBirthDate}
          placeholder="예) 1999-03-15"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <Button
          title="프로필 저장"
          onPress={() => patch({ nickname, church, gender, birthDate: birthDate.trim() || null }, '저장했어요.')}
        />
      </View>

      <Section title="메인 공동체 (앱을 열면 먼저 보여요)" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 }}>
        {me.communities.map((x) => chip(x.name, x.id === me.mainCommunityId, () => patch({ mainCommunityId: x.id })))}
      </View>

      <Section title="내 공동체" />
      {me.communities
        .filter((x) => !x.isDefault)
        .map((x) => (
          <Row key={x.id} title={x.name} value={x.canManage ? '대표' : '나가기'} onPress={x.canManage ? undefined : () => leave(x.id, x.name)} />
        ))}
      <Row title="새 공동체 개설 신청 (웹)" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/communities/apply`)} />

      <Section title="알림" />
      {NOTIFY.map(([type, label]) => (
        <View
          key={type}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 8,
          }}
        >
          <T>{label}</T>
          <Switch value={!me.mutedNotifications.includes(type)} onValueChange={(on) => toggleNotify(type, on)} />
        </View>
      ))}

      <Section title="로그인 연결" />
      {me.loginMethods.map((m) => (
        <Row
          key={m.provider}
          title={`${PROVIDER[m.provider]}${m.email ? ` (${m.email})` : ''}`}
          value={me.loginMethods.length > 1 ? '해제' : '연결됨'}
          onPress={me.loginMethods.length > 1 ? () => unlink(m.provider) : undefined}
        />
      ))}
      {!has('KAKAO') ? <Row title="+ 카카오 연결" onPress={linkKakao} /> : null}
      {!has('APPLE') && Platform.OS === 'ios' ? <Row title="+ Apple 연결" onPress={linkApple} /> : null}
      {!has('EMAIL') ? <Row title="+ 이메일 연결" onPress={() => setEmailForm(!emailForm)} /> : null}
      {emailForm ? (
        <View style={{ padding: 20, gap: 10 }}>
          <Field placeholder="이메일" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Button title="인증번호 받기" kind="outline" onPress={sendCode} disabled={!email.includes('@')} />
          <Field placeholder="인증번호 6자리" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
          <Field placeholder="비밀번호 (8자 이상)" value={password} onChangeText={setPassword} secureTextEntry />
          <Button title="이메일 연결" onPress={linkEmail} disabled={code.length !== 6 || password.length < 8} />
        </View>
      ) : null}

      <Section title="차단한 사용자" />
      {blocked.length ? (
        blocked.map((u) => (
          <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 8 }}>
            <Avatar user={u} size={32} />
            <T style={{ flex: 1 }}>{u.nickname}</T>
            <Button
              title="해제"
              kind="outline"
              style={{ paddingVertical: 6 }}
              onPress={async () => {
                await api(`/api/users/${u.id}/block`, 'DELETE');
                bumpFeed();
                await loadBlocks();
              }}
            />
          </View>
        ))
      ) : (
        <T muted style={{ paddingHorizontal: 20 }}>
          없음
        </T>
      )}

      <Section title="정보" />
      <Row title="이용약관" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/terms`)} />
      <Row title="개인정보처리방침" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/privacy`)} />
      {CONTACT_EMAIL ? <Row title="문의하기" value={CONTACT_EMAIL} onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)} /> : null}

      <Section title="계정" />
      <Row title="로그아웃" onPress={signOut} />
      <Row title="회원 탈퇴" danger onPress={deleteAccount} />
    </ScrollView>
  );
}
