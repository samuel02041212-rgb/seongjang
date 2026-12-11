"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";

import { PassageText } from "@/components/passage";
import { useMe, useSession } from "@/components/session";
import { Button, Field } from "@/components/ui";
import { api, errorText, uploadImage, type Community, type Passage, type Post } from "@/lib/client";

/** 올릴 사진: 새로 고른 것은 file, 이미 올린 것은 url만 */
type Photo = { preview: string; file?: File; url?: string; width?: number; height?: number };

const MAX_PHOTOS = 10;
// `#롬8:28` 뒤에 띄어쓰기나 줄바꿈을 치면 본문으로 바꾼다.
const VERSE_TAG = /#([가-힣]+\s?\d+(?::\d+(?:-(?:\d+:)?\d+)?)?)([ \n])$/;

const verseText = (p: Passage) =>
  `[${p.label}]\n` +
  p.verses
    .map((v) => (p.verses.length > 1 ? `${p.verses[0].chapter !== v.chapter ? `${v.chapter}:` : ""}${v.verse} ` : "") + v.text)
    .join("\n");

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm ${on ? "border-accent bg-accent font-semibold text-accent-foreground" : "border-line hover:bg-accent-soft"}`}
    >
      {children}
    </button>
  );
}

export default function Write({ searchParams }: { searchParams: Promise<{ edit?: string; ref?: string }> }) {
  const { edit, ref: startRef } = use(searchParams);
  const router = useRouter();
  const me = useMe();
  const { communityId } = useSession();
  const others = me.communities.filter((x) => !x.isDefault);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [body, setBody] = useState("");
  const [ref, setRef] = useState(startRef ?? "");
  const [refKey, setRefKey] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(true);
  const [targets, setTargets] = useState<string[]>(others.map((x) => x.id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const tagBusy = useRef(false);

  // 처음: 수정이면 글을, 새 글이면 보고 있는 공동체의 오늘 본문을 불러온다.
  useEffect(() => {
    if (edit) {
      void api<Post>(`/api/posts/${edit}`).then((p) => {
        setPhotos(p.images.map((i) => ({ preview: i.url, url: i.url, width: i.width, height: i.height })));
        setBody(p.body);
        setRef(p.passageRef ?? "");
        setIsPublic(p.visibility === "PUBLIC");
        setTargets(p.communityIds);
      });
    } else if (communityId && !startRef) {
      void api<Community>(`/api/communities/${communityId}`).then((info) => {
        if (info.todayPassage) setRef((r) => r || info.todayPassage!.ref);
      });
    }
  }, [edit, communityId, startRef]);

  // 본문 구절이 바뀌면 왼쪽 본문을 바꾼다(맞는 구절일 때만).
  useEffect(() => {
    const value = ref.trim();
    const t = setTimeout(() => {
      if (!value) return setRefKey(null);
      api<Passage>(`/api/bible?ref=${encodeURIComponent(value)}`)
        .then((p) => setRefKey(p.ref))
        .catch(() => setRefKey(null));
    }, 400);
    return () => clearTimeout(t);
  }, [ref]);

  async function onChangeBody(text: string) {
    setBody(text);
    const m = text.match(VERSE_TAG);
    if (!m || tagBusy.current) return;
    tagBusy.current = true;
    try {
      const p = await api<Passage>(`/api/bible?ref=${encodeURIComponent(m[1])}`);
      setBody((cur) => (cur === text ? text.slice(0, -m[0].length) + verseText(p) + "\n" : cur));
    } catch {
      // 없는 구절이면 그대로 둔다.
    } finally {
      tagBusy.current = false;
    }
  }

  function addFiles(files: FileList | File[]) {
    const images = [...files].filter((f) => f.type.startsWith("image/"));
    if (photos.length + images.length > MAX_PHOTOS) setError(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.`);
    setPhotos((p) => [...p, ...images.map((file) => ({ preview: URL.createObjectURL(file), file }))].slice(0, MAX_PHOTOS));
  }

  async function submit() {
    if (!body.trim() && !photos.length) return setError("사진이나 글을 넣어 주세요.");
    setSaving(true);
    setError("");
    try {
      const images = [];
      for (const p of photos) {
        images.push(p.file ? await uploadImage(p.file) : { url: p.url!, width: p.width!, height: p.height! });
      }
      const data = {
        body,
        passageRef: ref.trim() || null,
        images,
        visibility: isPublic ? "PUBLIC" : "PRIVATE",
        communityIds: isPublic ? targets : [],
      };
      const saved = await api<Post>(edit ? `/api/posts/${edit}` : "/api/posts", edit ? "PUT" : "POST", data);
      router.replace(`/posts/${saved.id}`);
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 왼쪽(좁으면 위): 본문 */}
      <section className="rounded-2xl bg-accent-soft p-5 lg:sticky lg:top-22 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <Field label="본문 구절 (선택)" placeholder="예) 롬8:18-30" value={ref} onChange={(e) => setRef(e.target.value)} />
        <div className="mt-4 max-h-64 overflow-y-auto text-[15px] lg:max-h-none">
          {refKey ? <PassageText refKey={refKey} /> : <p className="text-sm text-muted">구절을 넣으면 여기에 본문이 나와요.</p>}
        </div>
      </section>

      {/* 오른쪽: 글쓰기 */}
      <section className="flex flex-col gap-5">
        <h1 className="text-xl font-bold">{edit ? "묵상 수정" : "묵상 쓰기"}</h1>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`flex flex-wrap gap-2 rounded-2xl border-2 border-dashed p-3 ${drag ? "border-accent bg-accent-soft" : "border-line"}`}
        >
          {photos.map((p, i) => (
            <div key={p.preview} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt="" className="size-24 rounded-xl object-cover" />
              <button
                type="button"
                aria-label="사진 빼기"
                onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 size-6 rounded-full bg-black/60 text-xs text-white"
              >
                ✕
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS ? (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex size-24 flex-col items-center justify-center rounded-xl bg-accent-soft text-sm text-muted hover:text-ink"
            >
              <span className="text-2xl">🖼</span>
              사진 {photos.length}/{MAX_PHOTOS}
            </button>
          ) : null}
          <p className="w-full text-xs text-muted">사진을 여기로 끌어다 놓아도 돼요.</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <textarea
          value={body}
          onChange={(e) => void onChangeBody(e.target.value)}
          placeholder={"오늘 말씀에서 받은 은혜를 나눠 주세요.\n#롬8:28 처럼 쓰고 띄어쓰면 구절이 들어가요."}
          className="feed-post-book min-h-72 resize-y rounded-2xl border border-line bg-surface p-4 text-[16px] outline-none placeholder:text-muted focus:border-accent"
        />

        <div className="flex flex-col gap-3 border-t border-line pt-5">
          <h2 className="text-sm font-semibold">공유 범위</h2>
          <div className="flex gap-2">
            <Chip on={isPublic} onClick={() => setIsPublic(true)}>
              공개
            </Chip>
            <Chip on={!isPublic} onClick={() => setIsPublic(false)}>
              🔒 나만 보기
            </Chip>
          </div>
          {isPublic ? (
            <>
              <p className="text-sm text-muted">
                공개 글은 성장 피드에 항상 올라가요.{others.length ? " 함께 올릴 공동체를 골라 주세요." : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                {others.map((x) => (
                  <Chip
                    key={x.id}
                    on={targets.includes(x.id)}
                    onClick={() => setTargets(targets.includes(x.id) ? targets.filter((t) => t !== x.id) : [...targets, x.id])}
                  >
                    {targets.includes(x.id) ? `✓ ${x.name}` : x.name}
                  </Chip>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">내 달력과 기록에만 남아요.</p>
          )}
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button kind="outline" onClick={() => router.back()}>
            취소
          </Button>
          <Button onClick={() => void submit()} disabled={saving} className="px-8">
            {saving ? "올리는 중…" : edit ? "저장" : "올리기"}
          </Button>
        </div>
      </section>
    </div>
  );
}
