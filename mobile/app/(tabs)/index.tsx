import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeedPostCard } from '@/components/FeedPostCard';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL } from '@/lib/config';
import type { FeedPost } from '@/lib/types';

export default function FeedScreen() {
  const colors = Colors[useColorScheme() ?? 'light'];
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<FeedPost[]>('/api/posts?timeline=1');
      setPosts(Array.isArray(data) ? data : []);
    } catch {
      setPosts([]);
      setError('피드를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={colors.text}
            />
          }
          ListHeaderComponent={
            <Text style={[styles.apiHint, { color: colors.muted }]}>
              {API_BASE_URL}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.hint, { color: colors.muted }]}>
                {error ?? '아직 게시글이 없습니다.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <FeedPostCard
              post={item}
              textColor={colors.text}
              mutedColor={colors.muted}
              borderColor="#e7e5e4"
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    flexGrow: 1,
  },
  apiHint: {
    fontSize: 10,
    marginBottom: 8,
    textAlign: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  empty: {
    paddingTop: 80,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  hint: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
