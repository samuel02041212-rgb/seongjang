import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useMe } from '@/components/session';
import { Avatar, T } from '@/components/ui';
import { api, type Post, type Reading } from '@/lib/api';
import { useColors } from '@/lib/colors';
import { kstDay, todayKst } from '@/lib/format';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function Bar({ label, read, total }: { label: string; read: number; total: number }) {
  const c = useColors();
  const exact = total ? (read / total) * 100 : 0;
  // 한 장이라도 읽었으면 막대가 조금은 보이게
  const pct = read ? Math.max(1, Math.round(exact)) : 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <T size={13} muted style={{ width: 28 }}>
        {label}
      </T>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 6, backgroundColor: c.accent }} />
      </View>
      <T size={13} muted style={{ width: 36, textAlign: 'right' }}>
        {pct}%
      </T>
    </View>
  );
}

function shift(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

/** 나: 묵상 달력. 올린 날을 표시하고, 날짜를 누르면 그날 글 */
export default function MeTab() {
  const c = useColors();
  const me = useMe();
  const today = todayKst();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [days, setDays] = useState<Record<string, number>>({});
  const [reading, setReading] = useState<Reading | null>(null);

  useFocusEffect(
    useCallback(() => {
      api<Reading>('/api/me/reading')
        .then(setReading)
        .catch(() => {});
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      api<{ posts: Post[] }>(`/api/me/posts?month=${month}`)
        .then(({ posts }) => {
          const count: Record<string, number> = {};
          for (const p of posts) count[kstDay(p.createdAt)] = (count[kstDay(p.createdAt)] ?? 0) + 1;
          setDays(count);
        })
        .catch(() => setDays({}));
    }, [month]),
  );

  const [y, m] = month.split('-').map(Number);
  const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: lastDay }, (_, i) => i + 1),
  ];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20 }}>
          <Avatar user={me} size={56} />
          <View style={{ flex: 1 }}>
            <T size={18} bold>
              {me.nickname}
            </T>
            <T muted>{me.church}</T>
            {me.bio ? (
              <T size={13} style={{ marginTop: 2 }}>
                {me.bio}
              </T>
            ) : null}
          </View>
          <Pressable onPress={() => router.push('/settings')} hitSlop={10}>
            <MaterialCommunityIcons name="cog-outline" size={26} color={c.text} />
          </Pressable>
        </View>

        {reading ? (
          <View style={{ marginHorizontal: 16, marginBottom: 12, padding: 16, gap: 10, borderRadius: 16, backgroundColor: c.card }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <T bold size={16}>
                {reading.year} 통독
              </T>
              <T size={13} muted>
                {(reading.ot.read + reading.nt.read).toLocaleString()} / {(reading.ot.total + reading.nt.total).toLocaleString()}장
              </T>
            </View>
            <Bar label="구약" {...reading.ot} />
            <Bar label="신약" {...reading.nt} />
            <T size={12} muted>
              묵상한 본문의 장이 채워져요. 1월 1일에 새로 시작해요.
            </T>
          </View>
        ) : null}

        <View style={{ marginHorizontal: 16, padding: 16, borderRadius: 16, backgroundColor: c.card }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Pressable onPress={() => setMonth(shift(month, -1))} hitSlop={12}>
              <T size={18}>‹</T>
            </Pressable>
            <T bold size={16}>
              {y}년 {m}월 · {Object.keys(days).length}일 묵상
            </T>
            <Pressable onPress={() => setMonth(shift(month, 1))} hitSlop={12} disabled={month >= today.slice(0, 7)}>
              <T size={18} muted={month >= today.slice(0, 7)}>
                ›
              </T>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row' }}>
            {WEEK.map((w) => (
              <T key={w} muted size={12} style={{ flex: 1, textAlign: 'center' }}>
                {w}
              </T>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, height: 46 }} />;
              const date = `${month}-${String(d).padStart(2, '0')}`;
              const done = !!days[date];
              return (
                <Pressable
                  key={date}
                  disabled={!done}
                  onPress={() => router.push(`/day/${date}`)}
                  style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' }}
                >
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: done ? c.accent : 'transparent',
                      borderWidth: date === today ? 1.5 : 0,
                      borderColor: c.text,
                    }}
                  >
                    <Text style={{ color: done ? c.onAccent : c.text, fontWeight: done ? '700' : '400' }}>{d}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
        <T muted size={13} style={{ textAlign: 'center', marginTop: 12 }}>
          묵상을 올린 날을 누르면 그날 글을 볼 수 있어요.
        </T>
      </ScrollView>
    </SafeAreaView>
  );
}
