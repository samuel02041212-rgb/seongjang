import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, ScrollView, View } from 'react-native';

import { useSession } from '@/components/session';
import { Button, Empty, Field, Loading, T } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { useColors } from '@/lib/colors';

type Invite = {
  community: { id: string; name: string; image: string | null; description: string; memberCount: number };
  status: 'member' | 'pending' | 'none';
};

/** 초대 링크 → 공동체 소개 + 가입 신청 */
export default function InviteScreen() {
  const c = useColors();
  const { setCommunityId } = useSession();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    api<Invite>(`/api/invites/${code}`)
      .then(setInvite)
      .catch((e) => setError(errorText(e)));
  }, [code]);
  useEffect(load, [load]);

  if (error) return <Empty text={error} />;
  if (!invite) return <Loading />;
  const { community: x, status } = invite;

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: 24, gap: 16 }}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Image
          source={x.image ? { uri: x.image } : require('@/assets/images/logo.png')}
          style={{ width: 72, height: 72, borderRadius: 18 }}
        />
        <T size={22} bold>
          {x.name}
        </T>
        <T muted>멤버 {x.memberCount}명</T>
      </View>
      {x.description ? <T>{x.description}</T> : null}

      {status === 'member' ? (
        <Button
          title="공동체로 가기"
          onPress={() => {
            setCommunityId(x.id);
            router.dismissTo('/');
          }}
        />
      ) : status === 'pending' ? (
        <T muted style={{ textAlign: 'center' }}>
          가입 신청을 보냈어요. 대표가 승인하면 알림으로 알려 드릴게요.
        </T>
      ) : (
        <>
          <Field label="대표에게 한마디 (선택)" value={message} onChangeText={setMessage} maxLength={300} multiline />
          <Button
            title="가입 신청"
            onPress={async () => {
              try {
                await api(`/api/invites/${code}`, 'POST', { message });
                load();
              } catch (e) {
                Alert.alert('가입 신청', errorText(e));
              }
            }}
          />
        </>
      )}
    </ScrollView>
  );
}
