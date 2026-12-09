import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';

import { useSession } from '@/components/session';
import { Avatar, Empty, Loading, T } from '@/components/ui';
import { api, errorText, type Author, type NotificationType } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { timeAgo } from '@/lib/format';

type Item = {
  id: string;
  type: NotificationType;
  actor: Author | null;
  postId: string | null;
  community: { id: string; name: string } | null;
  comment: string | null;
  read: boolean;
  createdAt: string;
};

function message(n: Item) {
  const who = n.actor?.nickname ?? '';
  switch (n.type) {
    case 'COMMENT':
      return `${who}님이 댓글을 남겼어요: ${n.comment ?? ''}`;
    case 'REPLY':
      return `${who}님이 답글을 남겼어요: ${n.comment ?? ''}`;
    case 'LIKE':
      return `${who}님이 내 묵상을 좋아해요.`;
    case 'PRAY':
      return `${who}님이 내 묵상에 함께 기도해요.`;
    case 'JOIN_REQUEST':
      return `${who}님이 ${n.community?.name ?? ''} 가입을 신청했어요.`;
    case 'JOIN_APPROVED':
      return `${n.community?.name ?? ''} 가입이 승인되었어요.`;
    case 'COMMUNITY_APPROVED':
      return `${n.community?.name ?? ''} 공동체 개설이 승인되었어요. 이제 대표로 관리할 수 있어요.`;
  }
}

export default function Notifications() {
  const c = useColors();
  const { refresh, setCommunityId } = useSession();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems((await api<{ notifications: Item[] }>('/api/notifications')).notifications);
      await api('/api/notifications', 'POST');
      void refresh();
    } catch (e) {
      setError(errorText(e));
    }
  }, [refresh]);

  useEffect(() => {
    void load();
  }, [load]);

  async function open(n: Item) {
    if (n.postId) return router.push(`/post/${n.postId}`);
    if (!n.community) return;
    if (n.type === 'JOIN_REQUEST' || n.type === 'COMMUNITY_APPROVED') return router.push(`/community/${n.community.id}`);
    // 가입 승인: 그 공동체 홈으로, 메인으로 할지 묻는다.
    const community = n.community;
    await refresh();
    setCommunityId(community.id);
    router.dismissTo('/');
    Alert.alert(community.name, '메인 공동체로 할까요? 앱을 열면 먼저 보여요.', [
      { text: '나중에', style: 'cancel' },
      { text: '메인으로', onPress: () => api('/api/me', 'PATCH', { mainCommunityId: community.id }).then(refresh) },
    ]);
  }

  if (error) return <Empty text={error} />;
  if (!items) return <Loading />;
  return (
    <FlatList
      style={{ backgroundColor: c.background }}
      data={items}
      keyExtractor={(n) => n.id}
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      ListEmptyComponent={<Empty text="받은 알림이 없어요." />}
      renderItem={({ item: n }) => (
        <Pressable
          onPress={() => open(n)}
          style={{
            flexDirection: 'row',
            gap: 12,
            padding: 16,
            borderBottomWidth: 1,
            borderBottomColor: c.line,
            backgroundColor: n.read ? c.background : c.card,
          }}
        >
          {n.actor ? <Avatar user={n.actor} /> : <View style={{ width: 36 }} />}
          <View style={{ flex: 1 }}>
            <T size={14} numberOfLines={3}>
              {message(n)}
            </T>
            <T muted size={12}>
              {timeAgo(n.createdAt)}
            </T>
          </View>
        </Pressable>
      )}
    />
  );
}
