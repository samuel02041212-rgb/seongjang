import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColors } from '@/lib/colors';

export default function GroupsScreen() {
  const colors = useColors();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.text }]}>소그룹</Text>
        <Text style={[styles.hint, { color: colors.muted }]}>
          내 소그룹 목록과 그룹 게시글이 여기에 들어갑니다.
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
