import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

const accent = '#ffcd38';

const palette = {
  light: {
    text: '#1c1917',
    background: '#ffffff',
    card: '#f5f5f4',
    muted: '#78716c',
    line: '#e7e5e4',
    tabIconDefault: '#a8a29e',
    tabIconSelected: '#1c1917',
    accent,
    onAccent: '#1c1917',
    danger: '#dc2626',
  },
  dark: {
    text: '#ececec',
    background: '#0e0f11',
    card: '#1a1b1e',
    muted: '#9a9794',
    line: '#2a2c30',
    tabIconDefault: '#57534e',
    tabIconSelected: accent,
    accent,
    onAccent: '#1c1917',
    danger: '#f87171',
  },
};

export type Colors = typeof palette.light;

/** 화면 모드: 시스템을 따르거나 라이트·다크로 고정. 폰에 저장한다 */
export type ThemeMode = 'system' | 'light' | 'dark';
const MODE_KEY = 'seongjang.theme';
const web = Platform.OS === 'web';
let mode: ThemeMode = 'system';
const listeners = new Set<() => void>();

function apply(next: ThemeMode) {
  mode = next;
  if (!web) Appearance.setColorScheme(next === 'system' ? 'unspecified' : next); // 알림창·키보드 색도 맞춤
  listeners.forEach((l) => l());
}

export function setThemeMode(next: ThemeMode) {
  apply(next);
  if (web) localStorage.setItem(MODE_KEY, next);
  else void SecureStore.setItemAsync(MODE_KEY, next);
}

void (async () => {
  if (web && typeof localStorage === 'undefined') return; // 웹 서버 렌더링 중
  const saved = web ? localStorage.getItem(MODE_KEY) : await SecureStore.getItemAsync(MODE_KEY).catch(() => null);
  if (saved === 'light' || saved === 'dark') apply(saved);
})();

export function useThemeMode() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
    () => mode,
  );
}

export function useDark() {
  const system = useColorScheme();
  const m = useThemeMode();
  return m === 'system' ? system === 'dark' : m === 'dark';
}

export function useColors() {
  return palette[useDark() ? 'dark' : 'light'];
}
