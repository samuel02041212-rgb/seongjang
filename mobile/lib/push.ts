import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/lib/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let pushToken: string | null = null;
export const currentPushToken = () => pushToken;

/**
 * 푸시 권한을 받고 토큰을 서버에 등록한다.
 * EAS 프로젝트 ID가 없거나 Expo Go(Android)면 조용히 넘어간다.
 */
export async function registerPush() {
  try {
    if (!Device.isDevice) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: '기본',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api('/api/me/push-token', 'POST', { token: pushToken });
  } catch {
    // 푸시는 없어도 앱은 동작한다.
  }
}
