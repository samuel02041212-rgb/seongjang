import { Platform } from 'react-native';

/** 개발 중에는 로컬 web API 사용. 배포 빌드는 prod URL. */
export const API_BASE_URL = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:3000'
    : 'http://localhost:3000'
  : process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
    'https://www.sda-growth.com';
