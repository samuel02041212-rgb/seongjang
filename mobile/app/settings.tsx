import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Modal, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { useMe, useSession } from '@/components/session';
import { Avatar, Button, Field, Row, Section, T } from '@/components/ui';
import { api, errorText, uploadImage, type Author, type NotificationType } from '@/lib/api';
import { setThemeMode, useColors, useThemeMode } from '@/lib/colors';
import { CONTACT_EMAIL, WEB_URL } from '@/lib/config';
import { pickAvatar } from '@/lib/images';
import { bumpFeed } from '@/lib/use-feed';

const NOTIFY: [NotificationType, string][] = [
  ['COMMENT', '내 묵상에 댓글'],
  ['REPLY', '내 댓글에 답글'],
  ['LIKE', '좋아요'],
  ['JOIN_REQUEST', '공동체 가입 신청 (대표)'],
  ['JOIN_APPROVED', '공동체 가입 승인'],
  ['COMMUNITY_APPROVED', '공동체 개설 승인'],
];

const PROVIDER = { KAKAO: '카카오', APPLE: 'Apple', EMAIL: '이메일' } as const;

type Part = 'y' | 'm' | 'd';
const UNIT = { y: '년', m: '월', d: '일' } as const;

/** 생년월일을 연·월·일 고르기로. 셋 다 고르면 `YYYY-MM-DD`, 하나라도 비면 '' */
function BirthSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const c = useColors();
  const [open, setOpen] = useState<Part | null>(null);
  const [parts, setParts] = useState(() => {
    const [y = '', m = '', d = ''] = value ? value.split('-') : [];
    return { y, m: m ? String(+m) : '', d: d ? String(+d) : '' };
  });
  const lastDay = (p: typeof parts) => (p.y && p.m ? new Date(+p.y, +p.m, 0).getDate() : 31);
  const thisYear = new Date().getFullYear();
  const options = {
    y: Array.from({ length: thisYear - 1919 }, (_, i) => thisYear - i),
    m: Array.from({ length: 12 }, (_, i) => i + 1),
    d: Array.from({ length: lastDay(parts) }, (_, i) => i + 1),
  };

  function pick(key: Part, v: string) {
    const next = { ...parts, [key]: v };
    if (next.d && +next.d > lastDay(next)) next.d = '';
    setParts(next);
    setOpen(null);
    onChange(next.y && next.m && next.d ? `${next.y}-${next.m.padStart(2, '0')}-${next.d.padStart(2, '0')}` : '');
  }

  return (
    <View style={{ gap: 6 }}>
      <T muted size={13} bold>
        생년월일 (선택)
      </T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['y', 'm', 'd'] as const).map((key) => (
          <Pressable
            key={key}
            onPress={() => setOpen(key)}
            style={{
              flex: key === 'y' ? 1.4 : 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderWidth: 1,
              borderColor: c.line,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 12,
            }}
          >
            <Text style={{ fontSize: 15, color: parts[key] ? c.text : c.muted }}>
              {parts[key] ? `${parts[key]}${UNIT[key]}` : UNIT[key]}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={18} color={c.muted} />
          </Pressable>
        ))}
      </View>
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable onPress={() => setOpen(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 40 }}>
          <View style={{ maxHeight: '70%', backgroundColor: c.background, borderRadius: 12, overflow: 'hidden' }}>
            {open ? (
              <FlatList
                data={['', ...options[open].map(String)]}
                keyExtractor={(x) => x || 'none'}
                initialScrollIndex={Math.max(0, options[open].map(String).indexOf(parts[open]))}
                getItemLayout={(_, i) => ({ length: 48, offset: 48 * i, index: i })}
                renderItem={({ item }) => (
                  <Pressable onPress={() => pick(open, item)} style={{ height: 48, justifyContent: 'center', paddingHorizontal: 20 }}>
                    <Text style={{ fontSize: 16, color: item ? c.text : c.muted, fontWeight: item === parts[open] && item ? '700' : '400' }}>
                      {item ? `${item}${UNIT[open]}` : '선택 안 함'}
                    </Text>
                  </Pressable>
                )}
              />
            ) : null}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export default function Settings() {
  const c = useColors();
  const themeMode = useThemeMode();
  const me = useMe();
  const { refresh, signOut } = useSession();
  const [nickname, setNickname] = useState(me.nickname ?? '');
  const [church, setChurch] = useState(me.church ?? '');
  const [bio, setBio] = useState(me.bio ?? '');
  const [uploading, setUploading] = useState(false);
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

  async function changePhoto() {
    const picked = await pickAvatar();
    if (!picked) return;
    setUploading(true);
    try {
      await patch({ image: await uploadImage(picked.uri) });
    } catch (e) {
      Alert.alert('프로필 사진', errorText(e));
    } finally {
      setUploading(false);
    }
  }

  function toggleNotify(type: NotificationType, on: boolean) {
    const muted = on ? me.mutedNotifications.filter((t) => t !== type) : [...me.mutedNotifications, type];
    void patch({ mutedNotifications: muted });
  }

  const has = (p: keyof typeof PROVIDER) => me.loginMethods.some((m) => m.provider === p);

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
      Alert.alert('이메일 연결', res.devCode ? '지금은 메일 인증 없이 연결돼요. 비밀번호만 정해 주세요.' : '메일로 인증번호를 보냈어요.');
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
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Pressable onPress={changePhoto} disabled={uploading} style={{ opacity: uploading ? 0.5 : 1 }}>
            <Avatar user={me} size={84} />
            <View
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: c.text,
                borderWidth: 2,
                borderColor: c.background,
              }}
            >
              <MaterialCommunityIcons name="camera" size={14} color={c.background} />
            </View>
          </Pressable>
          {me.image ? (
            <Pressable onPress={() => patch({ image: null })} hitSlop={8}>
              <T muted size={13}>
                사진 삭제
              </T>
            </Pressable>
          ) : null}
        </View>
        <Field label="닉네임" value={nickname} onChangeText={setNickname} maxLength={20} />
        <Field label="출석 교회" value={church} onChangeText={setChurch} maxLength={40} />
        <Field label="한 줄 소개 (선택)" value={bio} onChangeText={setBio} maxLength={60} placeholder="예) 매일 말씀 한 장" />
        <T muted size={13} bold>
          성별 (선택)
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {chip('남', gender === 'M', () => setGender('M'))}
          {chip('여', gender === 'F', () => setGender('F'))}
          {chip('선택 안 함', !gender, () => setGender(null))}
        </View>
        <BirthSelect value={birthDate} onChange={setBirthDate} />
        <Button title="프로필 저장" onPress={() => patch({ nickname, church, bio, gender, birthDate: birthDate || null }, '저장했어요.')} />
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

      <Section title="화면 모드" />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20 }}>
        {chip('시스템 설정', themeMode === 'system', () => setThemeMode('system'))}
        {chip('라이트', themeMode === 'light', () => setThemeMode('light'))}
        {chip('다크', themeMode === 'dark', () => setThemeMode('dark'))}
      </View>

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
