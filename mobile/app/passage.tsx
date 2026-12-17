import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Empty, Loading, T } from '@/components/ui';
import { api, errorText, type Passage } from '@/lib/api';
import { useColors } from '@/lib/colors';

/** 본문 보기 (개역한글). 홈의 오늘의 본문에서 열면(today) 아래에 묵상 쓰기 버튼 */
export default function PassageScreen() {
  const c = useColors();
  const { ref, today } = useLocalSearchParams<{ ref: string; today?: string }>();
  const [passage, setPassage] = useState<Passage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Passage>(`/api/bible?ref=${encodeURIComponent(ref)}`)
      .then(setPassage)
      .catch((e) => setError(errorText(e)));
  }, [ref]);

  if (error) return <Empty text={error} />;
  if (!passage) return <Loading />;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ title: passage.label }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 6 }}>
        {passage.verses.map((v, i) => (
          <T key={`${v.chapter}:${v.verse}`} size={17}>
            <T muted size={13}>
              {i === 0 || passage.verses[i - 1].chapter !== v.chapter ? `${v.chapter}:${v.verse}` : v.verse}{' '}
            </T>
            {v.text}
          </T>
        ))}
        <T muted size={12} style={{ marginTop: 16 }}>
          개역한글
        </T>
      </ScrollView>
      {today ? (
        <View style={{ padding: 12, borderTopWidth: 1, borderTopColor: c.line }}>
          <Button title="이 본문으로 묵상 쓰기" onPress={() => router.push({ pathname: '/write', params: { ref } })} />
        </View>
      ) : null}
    </View>
  );
}
