import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/components/AuthProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export default function MeScreen() {
  const colors = Colors[useColorScheme() ?? 'light'];
  const { user, signOut } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.text }]}>
          {user?.name?.trim() || '나'}
        </Text>
        <Text style={[styles.hint, { color: colors.muted }]}>
          {user?.email || '프로필 보기·수정이 여기에 들어갑니다.'}
        </Text>
        <Pressable onPress={() => void signOut()} style={styles.logout}>
          <Text style={[styles.logoutText, { color: colors.text }]}>로그아웃</Text>
        </Pressable>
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
  logout: {
    marginTop: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
