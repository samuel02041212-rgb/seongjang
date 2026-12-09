import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { API_BASE_URL } from '@/lib/config';

/**
 * 카카오 로그인 브라우저를 연다. 서버가 카카오를 처리하고 앱 주소로 결과를 돌려준다.
 * 로그인: { token }, 계정 연결(link 티켓): { linked }
 */
export async function openKakao(link?: string) {
  const back = Linking.createURL('auth');
  const url =
    `${API_BASE_URL}/api/auth/kakao?redirect=${encodeURIComponent(back)}` +
    (link ? `&link=${encodeURIComponent(link)}` : '');
  const result = await WebBrowser.openAuthSessionAsync(url, back);
  if (result.type !== 'success') return null;
  const params = Linking.parse(result.url).queryParams ?? {};
  if (params.error) throw new Error(String(params.error));
  return params;
}
