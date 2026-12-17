import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useMe, useSession } from '@/components/session';
import { Field, T } from '@/components/ui';
import { api, errorText, uploadImage, type Community, type Passage, type Post } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { pickPhotos, shrink, takePhoto, type Picked } from '@/lib/images';
import { bumpFeed } from '@/lib/use-feed';

type Photo = Picked & { uploaded?: boolean };

const MAX_PHOTOS = 10;
// `#롬8:28` 뒤에 띄어쓰기나 줄바꿈을 치면 본문으로 바꾼다.
const VERSE_TAG = /#([가-힣]+\s?\d+(?::\d+(?:-(?:\d+:)?\d+)?)?)([ \n])$/;

const verseText = (p: Passage) =>
  `[${p.label}]\n` +
  p.verses.map((v) => (p.verses.length > 1 ? `${p.verses[0].chapter !== v.chapter ? `${v.chapter}:` : ''}${v.verse} ` : '') + v.text).join('\n');

export default function Write() {
  const c = useColors();
  const me = useMe();
  const { communityId } = useSession();
  // mode: + 버튼 메뉴에서 고른 것 (camera: 바로 촬영, passage: 오늘 본문 넣기, 없으면 빈 글)
  const { edit, ref: refParam, mode } = useLocalSearchParams<{ edit?: string; ref?: string; mode?: 'camera' | 'passage' }>();
  const others = me.communities.filter((x) => !x.isDefault);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [ref, setRef] = useState(refParam ?? ''); // 홈 본문 칸에서 오면 그 본문
  // 확인을 마친 본문 칸 (쉼표로 나눈 것마다 구절이면 passage)
  const [checked, setChecked] = useState<{ value: string; parts: { text: string; passage: Passage | null }[] }>({ value: '', parts: [] });
  const parts = checked.value === ref.trim() ? checked.parts : [];
  const passages = parts.flatMap((x) => (x.passage ? [x.passage] : []));
  const [showPassage, setShowPassage] = useState(true);
  const [isPublic, setIsPublic] = useState(true);
  const [targets, setTargets] = useState<string[]>(others.map((x) => x.id));
  const [saving, setSaving] = useState(false);
  const sending = useRef(false); // 올리기를 연달아 눌러도 한 번만 올라가게
  const loading = useRef(false);

  // 처음: 수정이면 글을, "본문 묵상"이면 보고 있는 공동체의 오늘 본문을 불러온다.
  useEffect(() => {
    if (mode === 'camera') void addPhotos(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만
  }, []);
  useEffect(() => {
    if (edit) {
      void api<Post>(`/api/posts/${edit}`).then((p) => {
        setPhotos(p.images.map((i) => ({ uri: i.url, width: i.width, height: i.height, uploaded: true })));
        setTitle(p.title);
        setBody(p.body);
        setRef(p.passageRef ?? '');
        setIsPublic(p.visibility === 'PUBLIC');
        setTargets(p.communityIds);
      });
    } else if (communityId && mode === 'passage') {
      void api<Community>(`/api/communities/${communityId}`).then((info) => {
        if (info.todayPassage) setRef((r) => r || info.todayPassage!.ref);
      });
    }
  }, [edit, communityId, mode]);

  // 본문 구절이 바뀌면 쉼표로 나눠 확인하고 위쪽 본문 보기를 불러온다.
  useEffect(() => {
    const value = ref.trim();
    const t = setTimeout(() => {
      const texts = value.split(',').map((s) => s.trim()).filter(Boolean);
      void Promise.all(
        texts.map((text) =>
          api<Passage>(`/api/bible?ref=${encodeURIComponent(text)}`).then(
            (p) => ({ text, passage: p.verses.length ? p : null }),
            () => ({ text, passage: null }),
          ),
        ),
      ).then((parts) => setChecked({ value, parts }));
    }, 400);
    return () => clearTimeout(t);
  }, [ref]);

  async function onChangeBody(text: string) {
    setBody(text);
    const m = text.match(VERSE_TAG);
    if (!m || loading.current) return;
    loading.current = true;
    try {
      const p = await api<Passage>(`/api/bible?ref=${encodeURIComponent(m[1])}`);
      setBody((cur) => (cur === text ? text.slice(0, -m[0].length) + verseText(p) + '\n' : cur));
    } catch {
      // 없는 구절이면 그대로 둔다.
    } finally {
      loading.current = false;
    }
  }

  async function addPhotos(camera: boolean) {
    const left = MAX_PHOTOS - photos.length;
    if (left <= 0) return Alert.alert('사진', `사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.`);
    const picked = camera ? await takePhoto() : await pickPhotos(left);
    setPhotos((p) => [...p, ...picked].slice(0, MAX_PHOTOS));
  }

  async function submit() {
    if (!title.trim()) return Alert.alert('묵상 쓰기', '제목을 입력해 주세요.');
    if (!body.trim() && !photos.length) return Alert.alert('묵상 쓰기', '사진이나 글을 넣어 주세요.');
    if (sending.current) return;
    sending.current = true;
    setSaving(true);
    try {
      const images = [];
      for (const p of photos) {
        if (p.uploaded) {
          images.push({ url: p.uri, width: p.width, height: p.height });
        } else {
          const small = await shrink(p);
          images.push({ url: await uploadImage(small.uri), width: small.width, height: small.height });
        }
      }
      const data = {
        title,
        body,
        passageRef: ref.trim() || null,
        images,
        visibility: isPublic ? 'PUBLIC' : 'PRIVATE',
        communityIds: isPublic ? targets : [],
      };
      const saved = await api<Post>(edit ? `/api/posts/${edit}` : '/api/posts', edit ? 'PUT' : 'POST', data);
      bumpFeed();
      if (edit) router.back();
      else router.replace(`/post/${saved.id}`);
    } catch (e) {
      Alert.alert('묵상 쓰기', errorText(e));
    } finally {
      sending.current = false;
      setSaving(false);
    }
  }

  const chip = (label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: on ? c.accent : c.line,
        backgroundColor: on ? c.accent : 'transparent',
      }}
    >
      <Text style={{ color: on ? c.onAccent : c.text, fontSize: 14, fontWeight: on ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      style={{ flex: 1, backgroundColor: c.background }}
    >
      <Stack.Screen
        options={{
          title: edit ? '묵상 수정' : '묵상 쓰기',
          headerRight: () =>
            saving ? (
              <ActivityIndicator />
            ) : (
              <Pressable onPress={submit} hitSlop={10}>
                <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{edit ? '저장' : '올리기'}</Text>
              </Pressable>
            ),
        }}
      />

      {/* 분할 화면: 위 본문, 아래 글쓰기 */}
      {passages.length ? (
        <View style={{ maxHeight: showPassage ? '38%' : undefined, borderBottomWidth: 1, borderBottomColor: c.line, backgroundColor: c.card }}>
          <Pressable
            onPress={() => setShowPassage(!showPassage)}
            style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, padding: 12 }}
          >
            <T bold size={14} style={{ flex: 1 }} numberOfLines={1}>
              {passages.map((p) => p.label).join(', ')}
            </T>
            <T muted size={13}>
              {showPassage ? '접기 ▲' : '펴기 ▼'}
            </T>
          </Pressable>
          {showPassage ? (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 14, gap: 12 }}>
              {passages.map((p) => (
                <View key={p.ref}>
                  {passages.length > 1 ? (
                    <T bold size={14}>
                      {p.label}
                    </T>
                  ) : null}
                  {p.verses.map((v) => (
                    <T key={`${v.chapter}:${v.verse}`} size={15}>
                      <T muted size={12}>
                        {v.verse}{' '}
                      </T>
                      {v.text}
                    </T>
                  ))}
                </View>
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {chip('촬영', false, () => addPhotos(true))}
          {chip('앨범', false, () => addPhotos(false))}
          <T muted size={13} style={{ alignSelf: 'center' }}>
            {photos.length}/{MAX_PHOTOS}
          </T>
        </View>
        {photos.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {photos.map((p, i) => (
              <View key={p.uri + i}>
                <Image source={{ uri: p.uri }} style={{ width: 84, height: 84, borderRadius: 10 }} />
                <Pressable
                  onPress={() => setPhotos(photos.filter((_, j) => j !== i))}
                  hitSlop={6}
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    borderRadius: 10,
                    width: 20,
                    height: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 12 }}>✕</Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : null}

        <Field
          label="본문 구절 (선택, 여러 개는 쉼표로)"
          value={ref}
          onChangeText={setRef}
          placeholder="예) 롬8:18-30, 창1"
          maxLength={100}
        />
        {parts.length ? (
          <View style={{ marginTop: -6, gap: 2 }}>
            {parts.map((x, i) =>
              x.passage ? (
                <Text key={i} style={{ fontSize: 12, fontWeight: '700', color: c.text }}>
                  ✓ {x.passage.label} · 본문 보기와 통독 현황에 반영돼요
                </Text>
              ) : (
                <Text key={i} style={{ fontSize: 12, color: c.muted }}>
                  · {x.text} — 형식에 맞지 않아 쓴 글자 그대로 올라가요
                </Text>
              ),
            )}
          </View>
        ) : null}

        <TextInput
          value={title}
          onChangeText={setTitle}
          maxLength={100}
          placeholder="말씀묵상 제목"
          placeholderTextColor={c.muted}
          style={{ fontSize: 22, fontWeight: '700', color: c.text, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.line }}
        />

        <TextInput
          value={body}
          onChangeText={onChangeBody}
          multiline
          placeholder={'오늘 말씀에서 받은 은혜를 나눠 주세요.\n#롬8:28 처럼 쓰고 띄어쓰면 구절이 들어가요.'}
          placeholderTextColor={c.muted}
          style={{ minHeight: 320, fontSize: 16, lineHeight: 24, color: c.text, textAlignVertical: 'top' }}
        />

        <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 16 }}>
          <T bold size={14}>
            공유 범위
          </T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {chip('공개', isPublic, () => setIsPublic(true))}
            {chip('나만 보기', !isPublic, () => setIsPublic(false))}
          </View>
          {isPublic ? (
            <>
              <T muted size={13}>
                공개 글은 성경나눔장소 피드에 항상 올라가요.{others.length ? ' 함께 올릴 공동체를 골라 주세요.' : ''}
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {others.map((x) =>
                  chip(targets.includes(x.id) ? `✓ ${x.name}` : x.name, targets.includes(x.id), () =>
                    setTargets(targets.includes(x.id) ? targets.filter((t) => t !== x.id) : [...targets, x.id]),
                  ),
                )}
              </View>
            </>
          ) : (
            <T muted size={13}>
              내 달력과 기록에만 남아요.
            </T>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
