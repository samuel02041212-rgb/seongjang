import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export type Picked = { uri: string; width: number; height: number };

const MAX = 1600;

/** 긴 변을 1600px 이하로 줄이고 JPEG로 압축한다. */
export async function shrink(img: Picked): Promise<Picked> {
  const ctx = ImageManipulator.manipulate(img.uri);
  if (Math.max(img.width, img.height) > MAX) {
    ctx.resize(img.width >= img.height ? { width: MAX, height: null } : { width: null, height: MAX });
  }
  const saved = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** 프로필 사진: 앨범에서 정사각형으로 골라 짧은 변 512px로 줄인다. */
export async function pickAvatar(): Promise<Picked | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (res.canceled) return null;
  const a = res.assets[0];
  const ctx = ImageManipulator.manipulate(a.uri);
  ctx.resize(a.width <= a.height ? { width: 512, height: null } : { width: null, height: 512 });
  const saved = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

export async function takePhoto(): Promise<Picked[]> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('카메라', '설정에서 카메라 접근을 허용해 주세요.');
    return [];
  }
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  return res.canceled ? [] : res.assets;
}

export async function pickPhotos(limit: number): Promise<Picked[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 1,
  });
  return res.canceled ? [] : res.assets.slice(0, limit);
}
