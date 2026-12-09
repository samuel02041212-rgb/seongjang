import { useColorScheme } from 'react-native';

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

export function useColors() {
  return palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
