import { Alert } from 'react-native';

import { api, errorText } from '@/lib/api';

const REASONS = ['스팸·광고', '욕설·비방', '음란·선정적인 내용', '이단·사이비 홍보', '기타'];

/** 신고 사유를 고르고 접수한다. */
export function report(target: { postId?: string; commentId?: string; userId?: string }) {
  Alert.alert('신고하기', '신고 사유를 골라 주세요. 관리자가 확인 후 처리합니다.', [
    ...REASONS.map((reason) => ({
      text: reason,
      onPress: async () => {
        try {
          await api('/api/reports', 'POST', { ...target, reason });
          Alert.alert('신고', '신고가 접수되었습니다.');
        } catch (e) {
          Alert.alert('신고', errorText(e));
        }
      },
    })),
    { text: '취소', style: 'cancel' },
  ]);
}

/** 차단 확인 후 차단. 성공하면 onDone */
export function block(userId: string, nickname: string | null, onDone: () => void) {
  Alert.alert(`${nickname ?? '이 사용자'}님을 차단할까요?`, '서로의 글과 댓글이 보이지 않게 됩니다. 설정에서 해제할 수 있어요.', [
    { text: '취소', style: 'cancel' },
    {
      text: '차단',
      style: 'destructive',
      onPress: async () => {
        try {
          await api(`/api/users/${userId}/block`, 'PUT');
          onDone();
        } catch (e) {
          Alert.alert('차단', errorText(e));
        }
      },
    },
  ]);
}
