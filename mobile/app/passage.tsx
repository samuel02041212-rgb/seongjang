import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { Empty, Loading, T } from '@/components/ui';
import { api, errorText, type Passage } from '@/lib/api';
import { useColors } from '@/lib/colors';

/** 본문 보기 (개역한글) */
export default function PassageScreen() {
  const c = useColors();
  const { ref } = useLocalSearchParams<{ ref: string }>();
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
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: 20, gap: 6 }}>
      <Stack.Screen options={{ title: passage.label }} />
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
  );
}
