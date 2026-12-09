import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList } from 'react-native';

import { PostCard } from '@/components/post-card';
import { Empty, Loading } from '@/components/ui';
import { api, type Post } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { kstDay } from '@/lib/format';

/** 달력에서 누른 날의 내 묵상 */
export default function Day() {
  const c = useColors();
  const { date } = useLocalSearchParams<{ date: string }>();
  const [posts, setPosts] = useState<Post[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      api<{ posts: Post[] }>(`/api/me/posts?month=${date.slice(0, 7)}`)
        .then((r) => setPosts(r.posts.filter((p) => kstDay(p.createdAt) === date)))
        .catch(() => setPosts([]));
    }, [date]),
  );

  const [, m, d] = date.split('-').map(Number);
  return (
    <>
      <Stack.Screen options={{ title: `${m}월 ${d}일` }} />
      <FlatList
        style={{ backgroundColor: c.background }}
        data={posts ?? []}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ListEmptyComponent={posts ? <Empty text="이날 올린 묵상이 없어요." /> : <Loading />}
      />
    </>
  );
}
