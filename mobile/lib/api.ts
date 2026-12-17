import { File } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { API_BASE_URL } from '@/lib/config';

const TOKEN_KEY = 'seongjang.session';
let token: string | null = null;

// 웹(개발 확인용)에는 SecureStore가 없어 localStorage를 쓴다.
const web = Platform.OS === 'web';

export async function loadToken() {
  token = web ? localStorage.getItem(TOKEN_KEY) : await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  return token;
}

export async function saveToken(next: string | null) {
  token = next;
  if (web) {
    if (next) localStorage.setItem(TOKEN_KEY, next);
    else localStorage.removeItem(TOKEN_KEY);
  } else if (next) await SecureStore.setItemAsync(TOKEN_KEY, next);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** 서버 API 호출. 실패하면 서버의 한국어 에러 문구로 ApiError를 던진다. */
export async function api<T = { ok: true }>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(API_BASE_URL + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(0, '서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `오류가 발생했습니다. (${res.status})`);
  return data as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : '오류가 발생했습니다.');

// ── 서버 응답 타입 ───────────────────────────────────────
export type NotificationType =
  | 'COMMENT'
  | 'REPLY'
  | 'LIKE'
  | 'PRAY'
  | 'JOIN_REQUEST'
  | 'JOIN_APPROVED'
  | 'COMMUNITY_APPROVED';

export type MyCommunity = { id: string; name: string; image: string | null; isDefault: boolean; canManage: boolean };

export type Me = {
  id: string;
  nickname: string | null;
  church: string | null;
  image: string | null;
  bio: string | null;
  gender: 'M' | 'F' | null;
  birthDate: string | null;
  role: 'USER' | 'STAFF' | 'ADMIN';
  mainCommunityId: string | null;
  mutedNotifications: NotificationType[];
  profileDone: boolean;
  loginMethods: { provider: 'KAKAO' | 'APPLE' | 'EMAIL'; email: string | null }[];
  communities: MyCommunity[];
  unreadCount: number;
};

export type Author = { id: string; nickname: string | null; image: string | null; church: string | null; bio?: string | null };

/** 올해 통독 현황 (장 단위) */
export type Reading = { year: number; ot: { read: number; total: number }; nt: { read: number; total: number } };

export type Post = {
  id: string;
  author: Author;
  title: string;
  body: string;
  passageRef: string | null;
  passageLabel: string | null;
  passageValid: boolean;
  /** 본문 칸을 쉼표로 나눈 것. valid면 key가 `롬8:28` 형태 */
  passages: { key: string; label: string; valid: boolean }[];
  /** 연구 노트에서 올린 글 */
  fromStudy: boolean;
  visibility: 'PUBLIC' | 'PRIVATE';
  communityIds: string[];
  images: { url: string; width: number; height: number }[];
  createdAt: string;
  edited: boolean;
  likeCount: number;
  prayCount: number;
  commentCount: number;
  liked: boolean;
  prayed: boolean;
  commented: boolean;
  bookmarked: boolean;
  mine: boolean;
  hidden: boolean;
};

export type Page = { posts: Post[]; cursor: string | null };

export type Community = {
  id: string;
  name: string;
  image: string | null;
  description: string;
  isDefault: boolean;
  leaderId: string | null;
  canManage: boolean;
  memberCount: number;
  todayPassage: { ref: string; label: string } | null;
  notice: { id: string; title: string; body: string; images: string[]; createdAt: string } | null;
  pendingCount: number;
  inviteCode: string | null;
};

export type Comment = {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  author: Author;
  mine: boolean;
};

export type Verse = { chapter: number; verse: number; text: string };
export type Passage = { ref: string; label: string; verses: Verse[] };

/** 사진 1장 업로드 → 주소 */
export async function uploadImage(uri: string) {
  const form = new FormData();
  if (web) form.append('file', await (await fetch(uri)).blob(), 'photo.jpg'); // 브라우저 미리보기
  else form.append('file', new File(uri)); // SDK 58의 fetch는 { uri } 형태를 못 보내서 파일 객체로
  return (await api<{ url: string }>('/api/uploads', 'POST', form)).url;
}
