"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";

import { PassageText } from "@/components/passage";
import { openPost } from "@/components/post-modal";
import { useMe, useSession } from "@/components/session";
import { Button, Chip, Field } from "@/components/ui";
import { api, errorText, uploadImage, type Community, type Passage, type Post } from "@/lib/client";

/** 올릴 사진: 새로 고른 것은 file, 이미 올린 것은 url만 */
type Photo = {
  preview: string;
  file?: File;
  url?: string;
  width?: number;
  height?: number;
};

const MAX_PHOTOS = 10;
// `#롬8:28` 뒤에 띄어쓰기나 줄바꿈을 치면 본문으로 바꾼다.
const VERSE_TAG = /#([가-힣]+\s?\d+(?::\d+(?:-(?:\d+:)?\d+)?)?)([ \n])$/;

const verseText = (p: Passage) =>
  `[${p.label}]\n` +
  p.verses
    .map((v) => (p.verses.length > 1 ? `${p.verses[0].chapter !== v.chapter ? `${v.chapter}:` : ""}${v.verse} ` : "") + v.text)
    .join("\n");

export default function Write({ searchParams }: { searchParams: Promise<{ edit?: string; ref?: string; note?: string }> }) {
  const { edit, ref: startRef, note } = use(searchParams);
  const router = useRouter();
  const me = useMe();
  const { communityId } = useSession();
  const others = me.communities.filter((x) => !x.isDefault);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [ref, setRef] = useState(startRef ?? "");
  // 입력한 본문 칸을 쉼표로 나눠 확인한 결과 (구절이면 key·label, 아니면 쓴 글자)
  const [checked, setChecked] = useState<{ value: string; parts: { text: string; key: string | null; label: string }[] }>({ value: "", parts: [] });
  const parts = checked.value === ref.trim() ? checked.parts : [];
  const refKeys = parts.filter((x) => x.key);
  const [isPublic, setIsPublic] = useState(true);
  const [targets, setTargets] = useState<string[]>(others.map((x) => x.id));
  const [saving, setSaving] = useState(false);
  const sending = useRef(false); // 올리기를 연달아 눌러도 한 번만 올라가게
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const tagBusy = useRef(false);

  // 처음: 수정이면 글을, 연구 노트로 쓰면 노트를, 새 글이면 보고 있는 공동체의 오늘 본문을 불러온다.
  useEffect(() => {
    if (note) {
      void api<{ ref: string | null; title: string; body: string }>(`/api/study-notes/${note}`).then(
        (n) => {
          setTitle(n.title);
          setBody(n.body);
          setRef(n.ref ?? "");
        },
        (e) => setError(errorText(e)),
      );
    } else if (edit) {
      void api<Post>(`/api/posts/${edit}`).then((p) => {
        setPhotos(
          p.images.map((i) => ({
            preview: i.url,
            url: i.url,
            width: i.width,
            height: i.height,
          })),
        );
        setTitle(p.title);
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
  }, [edit, note, communityId, startRef]);

  // 본문 구절이 바뀌면 왼쪽 본문을 바꾼다(맞는 구절일 때만).
  useEffect(() => {
    const value = ref.trim();
    const t = setTimeout(() => {
      const texts = value.split(",").map((s) => s.trim()).filter(Boolean);
      void Promise.all(
        texts.map((text) =>
          api<Passage>(`/api/bible?ref=${encodeURIComponent(text)}`).then(
            (p) => (p.verses.length ? { text, key: p.ref, label: p.label } : { text, key: null, label: text }),
            () => ({ text, key: null, label: text }),
          ),
        ),
      ).then((parts) => setChecked({ value, parts }));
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
    if (!title.trim()) return setError("제목을 입력해 주세요.");
    if (!body.trim() && !photos.length) return setError("사진이나 글을 넣어 주세요.");
    if (sending.current) return;
    sending.current = true;
    setSaving(true);
    setError("");
    try {
      const images = [];
      for (const p of photos) {
        images.push(p.file ? await uploadImage(p.file) : { url: p.url!, width: p.width!, height: p.height! });
      }
      const data = {
        title,
        body,
        passageRef: ref.trim() || null,
        ...(note && !edit ? { fromStudy: true } : {}),
        images,
        visibility: isPublic ? "PUBLIC" : "PRIVATE",
        communityIds: isPublic ? targets : [],
      };
      const saved = await api<Post>(edit ? `/api/posts/${edit}` : "/api/posts", edit ? "PUT" : "POST", data);
      router.replace("/");
      openPost(saved.id);
    } catch (e) {
      setError(errorText(e));
      sending.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 왼쪽: 본문, 그 아래 사진·공유 범위 (좁은 화면에선 본문 → 글 → 사진 순서) */}
      <div className="contents lg:flex lg:flex-col lg:gap-6">
        <section className="order-1 bg-accent-soft p-5">
          <Field
            label="본문 구절 (선택, 여러 개는 쉼표로)"
            placeholder="예) 롬8:18-30, 창1"
            maxLength={100}
            value={ref}
            onChange={(e) => setRef(e.target.value)}
          />
          {parts.length ? (
            <ul className="mt-1.5 flex flex-col gap-0.5 text-xs">
              {parts.map((x, i) =>
                x.key ? (
                  <li key={i} className="font-semibold text-ink">
                    ✓ {x.label} · 본문 보기와 통독 현황에 반영돼요
                  </li>
                ) : (
                  <li key={i} className="text-muted">
                    · {x.text} — 형식에 맞지 않아 쓴 글자 그대로 올라가요 (예: 롬8, 롬8:28)
                  </li>
                ),
              )}
            </ul>
          ) : null}
          <div className="mt-4 flex max-h-[50vh] flex-col gap-5 overflow-y-auto text-[15px]">
            {refKeys.length ? (
              refKeys.map((x) => (
                <div key={x.key}>
                  {refKeys.length > 1 ? <p className="mb-1 font-bold text-ink">📖 {x.label}</p> : null}
                  <PassageText refKey={x.key!} />
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">구절을 넣으면 여기에 본문이 나와요.</p>
            )}
          </div>
        </section>

        <section className="order-3 flex flex-col gap-5">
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
            className={`flex flex-wrap gap-2 border-2 border-dashed p-3 ${drag ? "border-accent bg-accent-soft" : "border-line"}`}
          >
            {photos.map((p, i) => (
              <div key={p.preview} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className="size-20 object-cover" />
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
                className="flex size-20 flex-col items-center justify-center bg-accent-soft text-sm text-muted hover:text-ink"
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

          <div className="flex flex-col gap-3">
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
                  공개 글은 성경나눔장소 피드에 항상 올라가요.
                  {others.length ? " 함께 올릴 공동체를 골라 주세요." : ""}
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
        </section>
      </div>

      {/* 오른쪽 전체: 제목과 글 */}
      <section className="order-2 flex flex-col gap-3 lg:col-start-2 lg:row-start-1">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          placeholder="말씀묵상 제목"
          className="border-b border-line bg-transparent py-2 font-display text-2xl outline-none placeholder:text-muted focus:border-accent"
        />
        <textarea
          value={body}
          onChange={(e) => void onChangeBody(e.target.value)}
          placeholder={"오늘 말씀에서 받은 은혜를 나눠 주세요.\n#롬8:28 처럼 쓰고 띄어쓰면 구절이 들어가요."}
          className="feed-post-book font-emotional min-h-[60vh] flex-1 resize-y border border-line bg-surface p-4 text-[16px] outline-none placeholder:text-muted focus:border-accent lg:min-h-[calc(100vh-14rem)]"
        />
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
