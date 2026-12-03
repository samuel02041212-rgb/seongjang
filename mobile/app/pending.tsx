import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/components/AuthProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export default function PendingScreen() {
  const colors = Colors[useColorScheme() ?? 'light'];
  const { signOut, user } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.text }]}>승인 대기 중</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          {user?.profileComplete
            ? '가입 신청이 접수되었습니다. 관리자 승인 후 이용할 수 있습니다.'
            : '추가 정보 입력이 필요합니다. 지금은 PC 웹에서 프로필을 완성해 주세요.'}
        </Text>
        <Text
          onPress={() => void signOut()}
          style={[styles.logout, { color: colors.text }]}
        >
          로그아웃
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  logout: {
    marginTop: 28,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
