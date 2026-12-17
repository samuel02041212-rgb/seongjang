import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { Avatar, Empty, Loading, T } from '@/components/ui';
import { api, errorText, type Comment, type Post } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { timeAgo } from '@/lib/format';
import { block, report } from '@/lib/moderation';
import { bumpFeed } from '@/lib/use-feed';

export default function PostDetail() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const sending = useRef(false); // 등록을 연달아 눌러도 한 번만 올라가게
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, cs] = await Promise.all([
        api<Post>(`/api/posts/${id}`),
        api<{ comments: Comment[] }>(`/api/posts/${id}/comments`),
      ]);
      setPost(p);
      setComments(cs.comments);
    } catch (e) {
      setError(errorText(e));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  function postMenu() {
    if (!post) return;
    if (post.mine) {
      Alert.alert('내 묵상', undefined, [
        { text: '수정', onPress: () => router.push(`/write?edit=${post.id}`) },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () =>
            Alert.alert('묵상을 삭제할까요?', '삭제하면 되돌릴 수 없어요.', [
              { text: '취소', style: 'cancel' },
              {
                text: '삭제',
                style: 'destructive',
                onPress: async () => {
                  await api(`/api/posts/${post.id}`, 'DELETE');
                  bumpFeed();
                  router.back();
                },
              },
            ]),
        },
        { text: '취소', style: 'cancel' },
      ]);
    } else {
      Alert.alert(post.author.nickname ?? '', undefined, [
        { text: '신고하기', onPress: () => report({ postId: post.id }) },
        {
          text: '작성자 차단',
          style: 'destructive',
          onPress: () =>
            block(post.author.id, post.author.nickname, () => {
              bumpFeed();
              router.back();
            }),
        },
        { text: '취소', style: 'cancel' },
      ]);
    }
  }

  function commentMenu(cm: Comment) {
    const canDelete = cm.mine || post?.mine;
    Alert.alert(cm.author.nickname ?? '', cm.body.slice(0, 40), [
      { text: '답글 달기', onPress: () => setReplyTo(cm) },
      ...(canDelete
        ? [
            {
              text: '삭제',
              style: 'destructive' as const,
              onPress: async () => {
                await api(`/api/comments/${cm.id}`, 'DELETE').catch((e) => Alert.alert('삭제', errorText(e)));
                void load();
              },
            },
          ]
        : []),
      ...(!cm.mine
        ? [
            { text: '신고하기', onPress: () => report({ commentId: cm.id }) },
            { text: '작성자 차단', style: 'destructive' as const, onPress: () => block(cm.author.id, cm.author.nickname, load) },
          ]
        : []),
      { text: '취소', style: 'cancel' as const },
    ]);
  }

  async function send() {
    if (sending.current) return;
    sending.current = true;
    try {
      await api(`/api/posts/${id}/comments`, 'POST', { body: text, parentId: replyTo?.id ?? null });
      setText('');
      setReplyTo(null);
      void load();
    } catch (e) {
      Alert.alert('댓글', errorText(e));
    } finally {
      sending.current = false;
    }
  }

  if (error) return <Empty text={error} />;
  if (!post) return <Loading />;

  const top = comments.filter((x) => !x.parentId).reverse(); // 최신 댓글이 위로 (답글은 원래 순서)
  const row = (cm: Comment, reply: boolean) => (
    <Pressable
      key={cm.id}
      onLongPress={() => commentMenu(cm)}
      onPress={() => commentMenu(cm)}
      style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, paddingLeft: reply ? 58 : 16, paddingRight: 16 }}
    >
      <Pressable onPress={() => router.push(`/user/${cm.author.id}`)}>
        <Avatar user={cm.author} size={reply ? 26 : 32} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <T size={13}>
          <T size={13} bold>
            {cm.author.nickname}
          </T>
          <T size={12} muted>
            {'  '}
            {timeAgo(cm.createdAt)}
          </T>
        </T>
        <T size={15}>{cm.body}</T>
      </View>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={{ flex: 1, backgroundColor: c.background }}
    >
      <ScrollView>
        <PostCard key={post.id + post.likeCount} post={post} full onMenu={postMenu} />
        <View style={{ height: 8, backgroundColor: c.card }} />
        <T bold size={14} style={{ padding: 16, paddingBottom: 4 }}>
          댓글 {comments.length}
        </T>
        {top.map((cm) => [row(cm, false), ...comments.filter((x) => x.parentId === cm.id).map((r) => row(r, true))])}
        {!comments.length ? <Empty text="첫 댓글을 남겨 주세요." /> : null}
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingBottom: insets.bottom }}>
        {replyTo ? (
          <Pressable onPress={() => setReplyTo(null)} style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <T muted size={12}>
              {replyTo.author.nickname}님에게 답글 · 취소 ✕
            </T>
          </Pressable>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={replyTo ? '답글 달기' : '댓글 달기'}
            placeholderTextColor={c.muted}
            multiline
            style={{
              flex: 1,
              maxHeight: 120,
              borderWidth: 1,
              borderColor: c.line,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 8,
              fontSize: 15,
              color: c.text,
            }}
          />
          <Pressable onPress={send} disabled={!text.trim()} style={{ paddingVertical: 8, opacity: text.trim() ? 1 : 0.4 }}>
            <Text style={{ color: c.text, fontWeight: '700', fontSize: 16 }}>등록</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
