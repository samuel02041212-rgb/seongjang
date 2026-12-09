import { Image, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '@/lib/api';
import { formatFeedTime, type FeedPost } from '@/lib/types';

type Props = {
  post: FeedPost;
  textColor: string;
  mutedColor: string;
  borderColor: string;
};

export function FeedPostCard({
  post,
  textColor,
  mutedColor,
  borderColor,
}: Props) {
  const image = post.imageUrls[0];
  const preview =
    post.content.replace(/\s+/g, ' ').trim().slice(0, 120) +
    (post.content.length > 120 ? '…' : '');

  return (
    <View style={[styles.card, { borderColor }]}>
      <View style={styles.meta}>
        <Text style={[styles.author, { color: textColor }]}>
          {post.authorName || '회원'}
        </Text>
        <Text style={[styles.time, { color: mutedColor }]}>
          {formatFeedTime(post.createdAt)}
        </Text>
      </View>

      {post.bibleRef ? (
        <Text style={[styles.bible, { color: mutedColor }]}>{post.bibleRef}</Text>
      ) : null}

      {post.title ? (
        <Text style={[styles.title, { color: textColor }]}>{post.title}</Text>
      ) : null}

      {preview ? (
        <Text style={[styles.body, { color: textColor }]}>{preview}</Text>
      ) : null}

      {image ? (
        <Image
          source={{ uri: mediaUrl(image) }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : null}

      <Text style={[styles.stats, { color: mutedColor }]}>
        좋아요 {post.likeCount} · 댓글 {post.commentCount}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  author: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  time: {
    fontSize: 12,
  },
  bible: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: '700',
  },
  body: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
  },
  image: {
    marginTop: 12,
    width: '100%',
    height: 180,
    borderRadius: 8,
    backgroundColor: '#e7e5e4',
  },
  stats: {
    marginTop: 12,
    fontSize: 12,
  },
});
