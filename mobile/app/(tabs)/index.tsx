import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Modal, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { useMe, useSession } from '@/components/session';
import { Empty, Loading, T } from '@/components/ui';
import { api, type Community } from '@/lib/api';
import { setThemeMode, useColors, useDark } from '@/lib/colors';
import { todayKst } from '@/lib/format';
import { useFeed } from '@/lib/use-feed';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** `YYYY-MM-DD`를 n일 옮긴다. */
function shiftDay(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function dayLabel(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEK[d.getUTCDay()]})`;
}

/** 홈 위쪽 한 줄 (아이콘 · 이름 · 제목 ›). 누르면 따로 열린다 */
function Row(p: {
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  onPress: () => void;
  accent?: boolean;
}) {
  const c = useColors();
  const color = p.accent ? c.onAccent : c.text;
  return (
    <Pressable
      onPress={p.onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginHorizontal: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: p.accent ? c.accent : c.card,
      }}
    >
      <MaterialCommunityIcons name={p.icon} size={16} color={color} />
      <Text style={{ color: p.accent ? c.onAccent : c.muted, fontSize: 14, opacity: p.accent ? 0.75 : 1 }}>{p.label}</Text>
      <Text numberOfLines={1} style={{ color, fontSize: 14, fontWeight: '700', flex: 1 }}>
        {p.title}
      </Text>
      <MaterialCommunityIcons name="chevron-right" size={18} color={color} />
    </Pressable>
  );
}

export default function Home() {
  const c = useColors();
  const dark = useDark();
  const me = useMe();
  const { communityId, setCommunityId, refresh } = useSession();
  const [info, setInfo] = useState<Community | null>(null);
  const [picker, setPicker] = useState(false);
  // null이면 최신순, 날짜면 그날 글만
  const [date, setDate] = useState<string | null>(null);
  const today = todayKst();
  const q = date ? `?date=${date}` : '';
  const feed = useFeed(communityId ? `/api/communities/${communityId}/posts${q}` : null);
  const current = me.communities.find((x) => x.id === communityId);

  const loadInfo = useCallback(async () => {
    if (communityId) setInfo(await api<Community>(`/api/communities/${communityId}${q}`).catch(() => null));
  }, [communityId, q]);

  const tab = (label: string, active: boolean, onPress: () => void) => (
    <Pressable onPress={onPress} hitSlop={6}>
      <T size={13} bold={active} muted={!active}>
        {label}
      </T>
    </Pressable>
  );

  useEffect(() => {
    void loadInfo();
  }, [loadInfo]);

  useFocusEffect(
    useCallback(() => {
      feed.reloadIfStale();
      void refresh();
    }, [feed.reloadIfStale, refresh]),
  );

  const header = (
    <View>
      {/* 공지 → 본문 순서. 누르면 공지 화면, 본문 화면이 따로 열린다 */}
      <View style={{ marginTop: 10, gap: 6 }}>
        {info?.notice ? (
          <Row
            label="공지"
            icon="bullhorn-outline"
            title={info.notice.title}
            onPress={() => router.push({ pathname: '/notice/[id]', params: { id: info.notice!.id } })}
          />
        ) : null}
        {info?.todayPassage ? (
          <Row
            label={date && date !== today ? `${dayLabel(date)} 본문` : '오늘의 본문'}
            icon="book-open-variant"
            title={info.todayPassage.label}
            onPress={() => router.push({ pathname: '/passage', params: { ref: info.todayPassage!.ref, today: '1' } })}
            accent
          />
        ) : null}
      </View>
      {info?.canManage ? (
        <Pressable
          onPress={() => router.push(`/community/${info.id}`)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginHorizontal: 16, marginTop: 10 }}
        >
          <MaterialCommunityIcons name="cog-outline" size={15} color={c.muted} />
          <T size={13} muted>
            공동체 관리{info.pendingCount ? ` · 가입 신청 ${info.pendingCount}건` : ''}
          </T>
        </Pressable>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          marginHorizontal: 16,
          marginTop: 14,
          marginBottom: 6,
          minHeight: 24,
        }}
      >
        {tab('최신순', !date, () => setDate(null))}
        {tab('날짜별', !!date, () => setDate(date ?? today))}
        {date ? (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <Pressable onPress={() => setDate(shiftDay(date, -1))} hitSlop={10} accessibilityLabel="이전 날">
              <MaterialCommunityIcons name="chevron-left" size={22} color={c.text} />
            </Pressable>
            <Pressable onPress={() => setDate(today)} hitSlop={6}>
              <T size={13} bold>
                {date === today ? '오늘' : dayLabel(date)}
              </T>
            </Pressable>
            <Pressable
              onPress={() => setDate(shiftDay(date, 1))}
              disabled={date >= today}
              hitSlop={10}
              accessibilityLabel="다음 날"
            >
              <MaterialCommunityIcons name="chevron-right" size={22} color={date >= today ? c.line : c.text} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: c.line,
        }}
      >
        <Pressable onPress={() => setPicker(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Image
            source={current?.image ? { uri: current.image } : require('@/assets/images/logo.png')}
            style={{ width: 32, height: 32, borderRadius: 8 }}
          />
          <T size={18} bold numberOfLines={1}>
            {current?.name ?? '성경나눔장소'} ▾
          </T>
        </Pressable>
        {/* 라이트·다크 바로 바꾸기 (설정의 화면 모드와 같은 값) */}
        <Pressable onPress={() => setThemeMode(dark ? 'light' : 'dark')} hitSlop={10} style={{ marginRight: 18 }} accessibilityLabel={dark ? '라이트 모드로' : '다크 모드로'}>
          <Feather name={dark ? 'sun' : 'moon'} size={21} color={c.text} />
        </Pressable>
        <Pressable onPress={() => router.push('/notifications')} hitSlop={10}>
          <MaterialCommunityIcons name="bell-outline" size={24} color={c.text} />
          {me.unreadCount ? (
            <View
              style={{
                position: 'absolute',
                top: -4,
                right: -8,
                backgroundColor: c.danger,
                borderRadius: 9,
                minWidth: 18,
                paddingHorizontal: 4,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{Math.min(me.unreadCount, 99)}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <FlatList
        data={feed.posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          feed.loading ? (
            <Loading />
          ) : (
            <Empty
              text={feed.error ?? (date ? '이 날 올라온 묵상이 없어요.' : '아직 올라온 묵상이 없어요. 첫 묵상을 나눠 보세요!')}
            />
          )
        }
        onEndReached={feed.more}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              void feed.reload();
              void loadInfo();
              void refresh();
            }}
          />
        }
      />

      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={() => setPicker(false)}>
          <SafeAreaView edges={['top']}>
            <View style={{ backgroundColor: c.background, margin: 12, borderRadius: 16, paddingVertical: 8 }}>
              {me.communities.map((x) => (
                <Pressable
                  key={x.id}
                  onPress={() => {
                    setCommunityId(x.id);
                    setPicker(false);
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 }}
                >
                  <Image
                    source={x.image ? { uri: x.image } : require('@/assets/images/logo.png')}
                    style={{ width: 36, height: 36, borderRadius: 9 }}
                  />
                  <T bold={x.id === communityId} style={{ flex: 1 }}>
                    {x.name}
                  </T>
                  {x.id === communityId ? <T>✓</T> : null}
                </Pressable>
              ))}
              <T muted size={12} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
                다른 공동체는 대표에게 받은 초대 링크로 가입할 수 있어요.
              </T>
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
