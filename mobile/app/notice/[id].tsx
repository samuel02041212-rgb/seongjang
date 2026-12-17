import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions } from 'react-native';

import { PhotoViewer } from '@/components/photo-viewer';
import { Empty, Loading, T } from '@/components/ui';
import { api, errorText, type Post } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { kstDay } from '@/lib/format';

type Notice = { id: string; title: string; body: string; images: string[]; createdAt: string };
type Img = Post['images'][number];

/** 공지 전체 보기 (홈에서는 두 줄만 보여서) */
export default function NoticeScreen() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [photos, setPhotos] = useState<Img[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Notice>(`/api/notices/${id}`)
      .then((n) => {
        setNotice(n);
        // 공지 사진은 주소만 있어서 크기를 읽어 원래 비율로 보여 준다
        setPhotos(n.images.map((url) => ({ url, width: 1, height: 1 })));
        n.images.forEach((url, i) =>
          Image.getSize(url, (w, h) => setPhotos((p) => p.map((x, j) => (j === i ? { url, width: w, height: h } : x))), () => {}),
        );
      })
      .catch((e) => setError(errorText(e)));
  }, [id]);

  if (error) return <Empty text={error} />;
  if (!notice) return <Loading />;

  const w = width - 32;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} style={{ backgroundColor: c.background }}>
      <T size={20} bold>
        📢 {notice.title}
      </T>
      <T size={12} muted>
        {kstDay(notice.createdAt)}
      </T>
      {notice.body ? (
        <T size={15} style={{ lineHeight: 24 }}>
          {notice.body}
        </T>
      ) : null}
      {photos.map((p, i) => (
        <Pressable key={p.url} onPress={() => setOpen(i)}>
          <Image source={{ uri: p.url }} style={{ width: w, height: w / (p.width / p.height), backgroundColor: c.card }} />
        </Pressable>
      ))}
      <PhotoViewer images={photos} start={open} onClose={() => setOpen(null)} />
    </ScrollView>
  );
}
