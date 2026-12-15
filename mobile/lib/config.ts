import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** 개발 중: 노트북에서 돌리는 web(3000번). 휴대폰 Expo Go는 노트북 IP로 접속한다. */
function devApi() {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host?.endsWith('.exp.direct')) return `https://${host}`; // 터널: Metro가 /api를 web으로 넘김
  if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:3000`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

export const API_BASE_URL = __DEV__
  ? devApi()
  : process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || 'https://www.sdagrowth.com';

/** 웹 전용 화면(개설 신청, 약관 등) 주소 */
export const WEB_URL = 'https://www.sdagrowth.com';

/** 문의처 (설정의 "문의하기") */
export const CONTACT_EMAIL = 'growth0213@gmail.com';
