export type FeedPost = {
  id: string;
  kind: 'meditation' | 'announcement';
  authorId: string;
  title: string;
  content: string;
  authorName: string;
  authorChurch?: string;
  createdAt: string;
  bibleRef: string;
  imageUrls: string[];
  likeCount: number;
  isLikedByMe: boolean;
  commentCount: number;
};

export function formatFeedTime(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}일 전`;
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}
