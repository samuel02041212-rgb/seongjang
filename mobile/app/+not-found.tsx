import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/lib/colors';

export default function NotFoundScreen() {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>없는 화면입니다.</Text>
      <Link href="/" style={[styles.link, { color: colors.muted }]}>
        홈으로 가기
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
