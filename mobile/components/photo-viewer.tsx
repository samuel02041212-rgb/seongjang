import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Modal, PanResponder, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Post } from '@/lib/api';

type Img = Post['images'][number];
type Touch = { pageX: number; pageY: number };

const MAX_ZOOM = 4;
// 밝은 사진 위에서도 보이게 어두운 바탕
const chip = { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' } as const;

/** 두 손가락으로 확대, 두 번 탭하면 확대/원래대로, 확대한 채로 끌어서 이동 */
function ZoomImage({ img, width, height, onZoom }: { img: Img; width: number; height: number; onZoom: (z: boolean) => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const s = useRef({ k: 1, x: 0, y: 0, k0: 1, d0: 0, x0: 0, y0: 0, dx0: 0, dy0: 0, n: 0, tap: 0 }).current;

  const ratio = img.width / img.height;
  const w = Math.min(width, height * ratio);
  const h = w / ratio;

  const set = (k: number, x: number, y: number) => {
    k = Math.min(Math.max(k, 1), MAX_ZOOM);
    const mx = Math.max(0, (w * k - width) / 2);
    const my = Math.max(0, (h * k - height) / 2);
    s.k = k;
    s.x = Math.min(Math.max(x, -mx), mx);
    s.y = Math.min(Math.max(y, -my), my);
    scale.setValue(k);
    tx.setValue(s.x);
    ty.setValue(s.y);
    onZoom(k > 1.01);
  };
  const tap = () => {
    const now = Date.now();
    if (now - s.tap < 300) {
      set(s.k > 1.01 ? 1 : 2.5, 0, 0);
      s.tap = 0;
    } else s.tap = now;
  };
  const dist = (t: readonly Touch[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e) => e.nativeEvent.touches.length === 2 || s.k > 1.01,
      onMoveShouldSetPanResponder: (e) => e.nativeEvent.touches.length === 2 || s.k > 1.01,
      onPanResponderGrant: () => {
        s.n = 0;
      },
      onPanResponderMove: (e, g) => {
        const t = e.nativeEvent.touches;
        // 손가락 수가 바뀌면 기준점을 다시 잡는다.
        if (t.length !== s.n) {
          s.n = t.length;
          s.k0 = s.k;
          s.d0 = t.length === 2 ? dist(t) : 0;
          s.x0 = s.x;
          s.y0 = s.y;
          s.dx0 = g.dx;
          s.dy0 = g.dy;
        }
        if (t.length === 2 && s.d0) set((s.k0 * dist(t)) / s.d0, s.x, s.y);
        else if (t.length === 1) set(s.k, s.x0 + g.dx - s.dx0, s.y0 + g.dy - s.dy0);
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) tap();
      },
    }),
  ).current;

  return (
    <Pressable onPress={tap} style={{ width, height, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Animated.Image
        {...pan.panHandlers}
        source={{ uri: img.url }}
        resizeMode="contain"
        style={{ width: w, height: h, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }}
      />
    </Pressable>
  );
}

/** 사진 전체 화면 보기. start가 null이면 닫힌 상태 */
export function PhotoViewer({ images, start, onClose }: { images: Img[]; start: number | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (start !== null) {
      setIndex(start);
      setZoomed(false);
    }
  }, [start]);

  return (
    <Modal visible={start !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <FlatList
          data={images}
          keyExtractor={(img) => img.url}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={start ?? 0}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          scrollEventThrottle={32}
          renderItem={({ item }) => <ZoomImage img={item} width={width} height={height} onZoom={setZoomed} />}
        />
        <SafeAreaView
          pointerEvents="box-none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', padding: 16 }}
        >
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {images.length > 1 ? (
              <Text style={{ ...chip, color: '#fff', fontSize: 13 }}>
                {index + 1} / {images.length}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="닫기" style={{ ...chip, padding: 6 }}>
            <MaterialCommunityIcons name="close" size={22} color="#fff" />
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
