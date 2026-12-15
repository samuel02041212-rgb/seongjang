import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';

import { PostCard } from '@/components/post-card';
import { useMe } from '@/components/session';
import { Avatar, Empty, Loading, T } from '@/components/ui';
import { api, type Author } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { block, report } from '@/lib/moderation';
import { bumpFeed, useFeed } from '@/lib/use-feed';

/** 다른 사람 프로필: 내가 볼 수 있는 공개 묵상 */
export default function UserProfile() {
  const c = useColors();
  const me = useMe();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [user, setUser] = useState<Author | null>(null);
  const feed = useFeed(`/api/users/${id}`);

  useEffect(() => {
    void api<{ user: Author }>(`/api/users/${id}`).then((r) => setUser(r.user)).catch(() => {});
  }, [id]);

  function menu() {
    Alert.alert(user?.nickname ?? '', undefined, [
      { text: '신고하기', onPress: () => report({ userId: id }) },
      {
        text: '차단',
        style: 'destructive',
        onPress: () =>
          block(id, user?.nickname ?? null, () => {
            bumpFeed();
            router.back();
          }),
      },
      { text: '취소', style: 'cancel' },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen
        options={{
          title: user?.nickname ?? '',
          headerRight:
            id !== me.id
              ? () => (
                  <Pressable onPress={menu} hitSlop={10}>
                    <Text style={{ color: c.text, fontSize: 22 }}>⋯</Text>
                  </Pressable>
                )
              : undefined,
        }}
      />
      <FlatList
        data={feed.posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        onEndReached={feed.more}
        ListHeaderComponent={
          user ? (
            <View style={{ alignItems: 'center', gap: 6, padding: 24, borderBottomWidth: 8, borderBottomColor: c.card }}>
              <Avatar user={user} size={72} />
              <T size={18} bold>
                {user.nickname}
              </T>
              <T muted>{user.church}</T>
              {user.bio ? <T style={{ textAlign: 'center', marginTop: 4 }}>{user.bio}</T> : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={feed.loading ? <Loading /> : <Empty text={feed.error ?? '공개한 묵상이 없어요.'} />}
      />
    </View>
  );
}
