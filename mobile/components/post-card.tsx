import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { PhotoViewer } from '@/components/photo-viewer';
import { Avatar, T } from '@/components/ui';
import { api, errorText, type Post } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { timeAgo } from '@/lib/format';

type Reactions = Pick<Post, 'likeCount' | 'liked' | 'bookmarked'>;

function Photos({ images, width }: { images: Post['images']; width: number }) {
  const c = useColors();
  const [index, setIndex] = useState(0);
  const first = images[0];
  // 세로 4:5 ~ 가로 1.91:1 사이로 맞춘다.
  const ratio = Math.min(Math.max(first.width / first.height, 0.8), 1.91);
  const height = width / ratio;
  const [open, setOpen] = useState<number | null>(null);
  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={32}
      >
        {images.map((img, i) => (
          <Pressable key={img.url} onPress={() => setOpen(i)}>
            <Image source={{ uri: img.url }} style={{ width, height, backgroundColor: c.card }} />
          </Pressable>
        ))}
      </ScrollView>
      {images.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5, paddingTop: 8 }}>
          {images.map((img, i) => (
            <View
              key={img.url}
              style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i === index ? c.text : c.line }}
            />
          ))}
        </View>
      ) : null}
      <PhotoViewer images={images} start={open} onClose={() => setOpen(null)} />
    </View>
  );
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

function ReactionButton({ icon, count, active, onPress }: { icon: IconName; count?: number; active: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <MaterialCommunityIcons name={icon} size={21} color={active ? c.accent : c.muted} />
      {count !== undefined ? <Text style={{ color: c.text, fontSize: 14, fontWeight: active ? '700' : '400' }}>{count}</Text> : null}
    </Pressable>
  );
}

/** 묵상 카드. full이면 글 상세(글 전체, 누르기 없음) */
export function PostCard({ post, full, onMenu }: { post: Post; full?: boolean; onMenu?: () => void }) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const [r, setR] = useState<Reactions>(post);

  async function toggle(type: 'like' | 'bookmark') {
    const on = type === 'like' ? !r.liked : !r.bookmarked;
    const prev = r;
    setR({
      ...r,
      ...(type === 'like' ? { liked: on, likeCount: r.likeCount + (on ? 1 : -1) } : {}),
      ...(type === 'bookmark' ? { bookmarked: on } : {}),
    });
    try {
      setR(await api<Reactions>(`/api/posts/${post.id}/reactions/${type}`, on ? 'PUT' : 'DELETE'));
    } catch (e) {
      setR(prev);
      Alert.alert('반응', errorText(e));
    }
  }

  const open = full ? undefined : () => router.push(`/post/${post.id}`);

  return (
    <View style={{ borderBottomWidth: full ? 0 : 8, borderBottomColor: c.card, backgroundColor: c.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
        <Pressable onPress={() => router.push(`/user/${post.author.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <Avatar user={post.author} />
          <View style={{ flex: 1 }}>
            <T bold numberOfLines={1}>
              {post.author.nickname}
            </T>
            <T muted size={12} numberOfLines={1}>
              {[post.author.church, timeAgo(post.createdAt), post.edited ? '수정됨' : null, post.visibility === 'PRIVATE' ? '나만 보기' : null]
                .filter(Boolean)
                .join(' · ')}
            </T>
          </View>
        </Pressable>
        {onMenu ? (
          <Pressable onPress={onMenu} hitSlop={12}>
            <MaterialCommunityIcons name="dots-horizontal" size={22} color={c.muted} />
          </Pressable>
        ) : null}
      </View>

      <Pressable onPress={open} disabled={!open}>
        {post.images.length ? <Photos images={post.images} width={width} /> : null}
        <View style={{ paddingHorizontal: 16, paddingTop: 12, gap: 8 }}>
          {post.title ? (
            <T bold size={19}>
              {post.title}
            </T>
          ) : null}
          {post.passages.length || post.fromStudy ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {post.fromStudy ? (
                <View style={{ backgroundColor: c.accent, paddingHorizontal: 8, paddingVertical: 4, justifyContent: 'center' }}>
                  <T size={12} bold style={{ color: c.onAccent }}>
                    📚 연구
                  </T>
                </View>
              ) : null}
              {post.passages.map((x) => (
                <Pressable
                  key={x.key}
                  disabled={!x.valid}
                  onPress={() => router.push(`/passage?ref=${encodeURIComponent(x.key)}`)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: x.valid ? c.card : 'transparent',
                    borderRadius: 8,
                    paddingHorizontal: x.valid ? 10 : 2,
                    paddingVertical: 4,
                  }}
                >
                  <MaterialCommunityIcons name="book-open-variant" size={14} color={c.muted} />
                  <T size={13} bold={x.valid} muted={!x.valid}>
                    {x.label}
                  </T>
                </Pressable>
              ))}
            </View>
          ) : null}
          {post.body ? (
            <T size={post.images.length ? 15 : 16} numberOfLines={full ? undefined : post.images.length ? 3 : 8}>
              {post.body}
            </T>
          ) : null}
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, padding: 16 }}>
        <ReactionButton icon={r.liked ? 'heart' : 'heart-outline'} count={r.likeCount} active={r.liked} onPress={() => toggle('like')} />
        {!full ? (
          <ReactionButton
            icon={post.commented ? 'comment' : 'comment-outline'}
            count={post.commentCount}
            active={post.commented}
            onPress={open!}
          />
        ) : null}
        <View style={{ flex: 1 }} />
        <ReactionButton icon={r.bookmarked ? 'bookmark' : 'bookmark-outline'} active={r.bookmarked} onPress={() => toggle('bookmark')} />
      </View>
    </View>
  );
}
