import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Modal, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { useMe, useSession } from '@/components/session';
import { Empty, Loading, T } from '@/components/ui';
import { api, type Community } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { useFeed } from '@/lib/use-feed';

export default function Home() {
  const c = useColors();
  const me = useMe();
  const { communityId, setCommunityId, refresh } = useSession();
  const [info, setInfo] = useState<Community | null>(null);
  const [picker, setPicker] = useState(false);
  const feed = useFeed(communityId ? `/api/communities/${communityId}/posts` : null);
  const current = me.communities.find((x) => x.id === communityId);

  const loadInfo = useCallback(async () => {
    if (communityId) setInfo(await api<Community>(`/api/communities/${communityId}`).catch(() => null));
  }, [communityId]);

  useEffect(() => {
    void loadInfo();
  }, [loadInfo]);

  useFocusEffect(
    useCallback(() => {
      feed.reloadIfStale();
      void refresh();
    }, [feed.reloadIfStale, refresh]),
  );

  const header = (
    <View>
      {info?.todayPassage ? (
        <Pressable
          onPress={() => router.push(`/passage?ref=${encodeURIComponent(info.todayPassage!.ref)}`)}
          style={{ margin: 12, marginBottom: 4, padding: 14, borderRadius: 14, backgroundColor: c.accent }}
        >
          <Text style={{ color: c.onAccent, fontSize: 12, fontWeight: '600' }}>오늘의 본문</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialCommunityIcons name="book-open-variant" size={18} color={c.onAccent} />
            <Text style={{ color: c.onAccent, fontSize: 17, fontWeight: '700' }}>{info.todayPassage.label}</Text>
          </View>
        </Pressable>
      ) : null}
      {info?.notice ? (
        <View style={{ marginHorizontal: 12, marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: c.card }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialCommunityIcons name="bullhorn-outline" size={15} color={c.text} />
            <T size={13} bold numberOfLines={1} style={{ flex: 1 }}>
              {info.notice.title}
            </T>
          </View>
          <T size={13} muted numberOfLines={2}>
            {info.notice.body}
          </T>
        </View>
      ) : null}
      {info?.canManage ? (
        <Pressable
          onPress={() => router.push(`/community/${info.id}`)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginHorizontal: 16, marginTop: 10 }}
        >
          <MaterialCommunityIcons name="cog-outline" size={15} color={c.muted} />
          <T size={13} muted>
            공동체 관리{info.pendingCount ? ` · 가입 신청 ${info.pendingCount}건` : ''}
          </T>
        </Pressable>
      ) : null}
      <View style={{ height: 8 }} />
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: c.line,
        }}
      >
        <Pressable onPress={() => setPicker(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Image
            source={current?.image ? { uri: current.image } : require('@/assets/images/logo.png')}
            style={{ width: 32, height: 32, borderRadius: 8 }}
          />
          <T size={18} bold numberOfLines={1}>
            {current?.name ?? '성장'} ▾
          </T>
        </Pressable>
        <Pressable onPress={() => router.push('/notifications')} hitSlop={10}>
          <MaterialCommunityIcons name="bell-outline" size={24} color={c.text} />
          {me.unreadCount ? (
            <View
              style={{
                position: 'absolute',
                top: -4,
                right: -8,
                backgroundColor: c.danger,
                borderRadius: 9,
                minWidth: 18,
                paddingHorizontal: 4,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{Math.min(me.unreadCount, 99)}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <FlatList
        data={feed.posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          feed.loading ? <Loading /> : <Empty text={feed.error ?? '아직 올라온 묵상이 없어요. 첫 묵상을 나눠 보세요!'} />
        }
        onEndReached={feed.more}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              void feed.reload();
              void loadInfo();
              void refresh();
            }}
          />
        }
      />

      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={() => setPicker(false)}>
          <SafeAreaView edges={['top']}>
            <View style={{ backgroundColor: c.background, margin: 12, borderRadius: 16, paddingVertical: 8 }}>
              {me.communities.map((x) => (
                <Pressable
                  key={x.id}
                  onPress={() => {
                    setCommunityId(x.id);
                    setPicker(false);
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 }}
                >
                  <Image
                    source={x.image ? { uri: x.image } : require('@/assets/images/logo.png')}
                    style={{ width: 36, height: 36, borderRadius: 9 }}
                  />
                  <T bold={x.id === communityId} style={{ flex: 1 }}>
                    {x.name}
                    {x.id === me.mainCommunityId ? '  ·  메인' : ''}
                  </T>
                  {x.id === communityId ? <T>✓</T> : null}
                </Pressable>
              ))}
              <T muted size={12} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
                다른 공동체는 대표에게 받은 초대 링크로 가입할 수 있어요.
              </T>
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
