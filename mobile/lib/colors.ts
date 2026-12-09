import { useColorScheme } from 'react-native';

const accent = '#ffcd38';

const palette = {
  light: {
    text: '#1c1917',
    background: '#ffffff',
    muted: '#57534e',
    line: '#e7e5e4',
    tabIconDefault: '#a8a29e',
    tabIconSelected: '#1c1917',
    accent,
  },
  dark: {
    text: '#ececec',
    background: '#0e0f11',
    muted: '#9a9794',
    line: '#2a2c30',
    tabIconDefault: '#57534e',
    tabIconSelected: accent,
    accent,
  },
};

export function useColors() {
  return palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
