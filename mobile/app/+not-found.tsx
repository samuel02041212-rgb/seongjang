import { Link, Stack } from 'expo-router';
import { View } from 'react-native';

import { T } from '@/components/ui';
import { useColors } from '@/lib/colors';

export default function NotFound() {
  const c = useColors();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: c.background }}>
      <Stack.Screen options={{ title: '' }} />
      <T>화면을 찾을 수 없어요.</T>
      <Link href="/">
        <T bold>홈으로</T>
      </Link>
    </View>
  );
}
