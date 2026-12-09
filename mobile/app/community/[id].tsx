import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, Share, View } from 'react-native';

import { useMe, useSession } from '@/components/session';
import { Avatar, Button, Empty, Field, Loading, Section, T } from '@/components/ui';
import { api, errorText, type Author, type Community } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { WEB_URL } from '@/lib/config';
import { todayKst } from '@/lib/format';

type Request = { id: string; message: string; createdAt: string; user: Author };

/** 공동체 관리: 가입 승인, 오늘 본문, 초대 링크, 멤버 (성장은 임원이 오늘 본문만) */
export default function ManageCommunity() {
  const c = useColors();
  const me = useMe();
  const { refresh } = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [info, setInfo] = useState<Community | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [members, setMembers] = useState<Author[]>([]);
  const [ref, setRef] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<Community>(`/api/communities/${id}`);
      setInfo(data);
      setRef(data.todayPassage?.ref ?? '');
      if (!data.isDefault) {
        const [r, m] = await Promise.all([
          api<{ requests: Request[] }>(`/api/communities/${id}/requests`),
          api<{ members: Author[] }>(`/api/communities/${id}/members`),
        ]);
        setRequests(r.requests);
        setMembers(m.members);
      }
    } catch (e) {
      setError(errorText(e));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(fn: () => Promise<unknown>, done?: string) {
    try {
      await fn();
      if (done) Alert.alert(info?.name ?? '', done);
      await load();
    } catch (e) {
      Alert.alert(info?.name ?? '', errorText(e));
    }
  }

  if (error) return <Empty text={error} />;
  if (!info) return <Loading />;
  if (!info.canManage) return <Empty text="관리 권한이 없어요." />;

  const today = todayKst();
  const inviteUrl = info.inviteCode ? `${WEB_URL}/invite/${info.inviteCode}` : '';
  const isLeader = info.leaderId === me.id;

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ paddingBottom: 60 }}>
      <Stack.Screen options={{ title: info.name }} />
      <View style={{ padding: 20, gap: 4 }}>
        <T size={20} bold>
          {info.name}
        </T>
        <T muted>멤버 {info.memberCount}명</T>
        {info.description ? <T>{info.description}</T> : null}
      </View>

      <Section title={`오늘 본문 (${today.slice(5).replace('-', '/')})`} />
      <View style={{ paddingHorizontal: 20, gap: 10 }}>
        <Field value={ref} onChangeText={setRef} placeholder="예) 롬8:18-30" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            title="저장"
            style={{ flex: 1 }}
            disabled={!ref.trim()}
            onPress={() => run(() => api(`/api/communities/${id}/passages`, 'PUT', { date: today, ref }), '오늘 본문을 저장했어요.')}
          />
          {info.todayPassage ? (
            <Button
              title="지우기"
              kind="outline"
              onPress={() => run(() => api(`/api/communities/${id}/passages?date=${today}`, 'DELETE'))}
            />
          ) : null}
        </View>
        <T muted size={12}>
          여러 날짜를 미리 등록하는 건 웹에서 할 수 있어요.
        </T>
      </View>

      {!info.isDefault ? (
        <>
          <Section title={`가입 신청 ${requests.length}건`} />
          {requests.length ? (
            requests.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 10 }}>
                <Avatar user={r.user} />
                <View style={{ flex: 1 }}>
                  <T bold>{r.user.nickname}</T>
                  <T muted size={13}>
                    {[r.user.church, r.message].filter(Boolean).join(' · ')}
                  </T>
                </View>
                <Button
                  title="승인"
                  style={{ paddingVertical: 8 }}
                  onPress={() => run(() => api(`/api/communities/${id}/requests/${r.id}`, 'POST', { approve: true }))}
                />
                <Button
                  title="거절"
                  kind="outline"
                  style={{ paddingVertical: 8 }}
                  onPress={() => run(() => api(`/api/communities/${id}/requests/${r.id}`, 'POST', { approve: false }))}
                />
              </View>
            ))
          ) : (
            <T muted style={{ paddingHorizontal: 20 }}>
              대기 중인 신청이 없어요.
            </T>
          )}

          <Section title="초대 링크" />
          <View style={{ paddingHorizontal: 20, gap: 10 }}>
            <T muted size={13}>
              이 링크를 받은 사람만 가입을 신청할 수 있어요.
            </T>
            <T size={14}>
              {inviteUrl}
            </T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="링크 공유"
                style={{ flex: 1 }}
                onPress={() => Share.share({ message: `${info.name}에 초대합니다.\n${inviteUrl}` }).then(() => {})}
              />
              <Button
                title="새 링크로 바꾸기"
                kind="outline"
                onPress={() =>
                  Alert.alert('새 링크로 바꿀까요?', '이전 링크로는 더 이상 신청할 수 없어요.', [
                    { text: '취소', style: 'cancel' },
                    { text: '바꾸기', onPress: () => run(() => api(`/api/communities/${id}`, 'PATCH', { resetInvite: true })) },
                  ])
                }
              />
            </View>
          </View>

          <Section title={`멤버 ${members.length}명`} />
          {members.map((u) => (
            <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 8 }}>
              <Avatar user={u} size={32} />
              <T style={{ flex: 1 }}>
                {u.nickname}
                {u.id === info.leaderId ? ' · 대표' : ''}
              </T>
              {u.id !== info.leaderId ? (
                <Button
                  title="⋯"
                  kind="text"
                  onPress={() =>
                    Alert.alert(u.nickname ?? '', undefined, [
                      ...(isLeader
                        ? [
                            {
                              text: '대표 넘기기',
                              onPress: () =>
                                run(async () => {
                                  await api(`/api/communities/${id}/leader`, 'POST', { userId: u.id });
                                  await refresh();
                                  router.back();
                                }, `${u.nickname}님이 새 대표가 되었어요.`),
                            },
                          ]
                        : []),
                      {
                        text: '내보내기',
                        style: 'destructive' as const,
                        onPress: () => run(() => api(`/api/communities/${id}/members/${u.id}`, 'DELETE')),
                      },
                      { text: '취소', style: 'cancel' as const },
                    ])
                  }
                />
              ) : null}
            </View>
          ))}
          <T muted size={12} style={{ padding: 20 }}>
            공동체 이름·소개 수정은 웹에서 할 수 있어요.
          </T>
        </>
      ) : null}
    </ScrollView>
  );
}
