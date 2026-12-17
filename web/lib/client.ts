// 브라우저 화면에서 쓰는 API 호출·응답 타입·날짜 표시. (서버 코드를 import하지 않는다)

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** 같은 사이트의 API 호출(로그인은 쿠키). 실패하면 서버의 한국어 문구로 ApiError를 던진다. */
export async function api<T = { ok: true }>(path: string, method = "GET", body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(0, "서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `오류가 발생했습니다. (${res.status})`);
  return data as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "오류가 발생했습니다.");

/** 로그인 뒤 돌아갈 곳(?next=). 같은 사이트 경로만 */
export function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/";
}

/** 사진 1장 업로드 → 주소·크기. 긴 변을 1600px로 줄여 JPEG로 올린다. */
export async function uploadImage(file: File, max = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/jpeg", 0.8));
  const form = new FormData();
  form.append("file", blob, "photo.jpg");
  const { url } = await api<{ url: string }>("/api/uploads", "POST", form);
  return { url, width: canvas.width, height: canvas.height };
}

// ── 날짜 ──────────────────────────────────────────────────
/** 방금 / 5분 전 / 3시간 전 / 어제 / 12월 3일 / 2025년 12월 3일 */
export function timeAgo(iso: string) {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "방금";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 172800) return "어제";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${sameYear ? "" : `${d.getFullYear()}년 `}${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 한국 날짜 `YYYY-MM-DD` */
export const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/** 글이 쓰인 한국 날짜 `YYYY-MM-DD` */
export const kstDay = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(0, 10);

// ── 서버 응답 타입 ───────────────────────────────────────
export type NotificationType =
  | "COMMENT"
  | "REPLY"
  | "LIKE"
  | "PRAY"
  | "JOIN_REQUEST"
  | "JOIN_APPROVED"
  | "COMMUNITY_APPROVED";

export type MyCommunity = { id: string; name: string; image: string | null; isDefault: boolean; canManage: boolean };

export type Me = {
  id: string;
  nickname: string | null;
  church: string | null;
  image: string | null;
  bio: string | null;
  gender: "M" | "F" | null;
  birthDate: string | null;
  role: "USER" | "STAFF" | "ADMIN";
  mainCommunityId: string | null;
  mutedNotifications: NotificationType[];
  profileDone: boolean;
  loginMethods: { provider: "KAKAO" | "APPLE" | "EMAIL"; email: string | null }[];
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
  visibility: "PUBLIC" | "PRIVATE";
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
