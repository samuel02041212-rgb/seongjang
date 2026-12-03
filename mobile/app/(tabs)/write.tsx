import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export default function WriteScreen() {
  const colors = Colors[useColorScheme() ?? 'light'];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <View style={styles.container}>
        <View style={[styles.cameraHint, { backgroundColor: colors.accent }]}>
          <Text style={styles.cameraLabel}>카메라</Text>
        </View>
        <Text style={styles.title}>쓰기</Text>
        <Text style={[styles.hint, { color: colors.muted }]}>
          사진 찍어서 바로 게시하는 화면입니다.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  cameraHint: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cameraLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1c1917',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  hint: {
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
  },
});
