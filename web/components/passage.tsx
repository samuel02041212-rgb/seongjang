"use client";

import { useEffect, useState } from "react";

import { Dialog } from "@/components/ui";
import { api, errorText, type Passage } from "@/lib/client";

/** 본문 구절 전체 (개역한글) */
export function PassageText({ refKey, className = "" }: { refKey: string; className?: string }) {
  const [passage, setPassage] = useState<Passage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api<Passage>(`/api/bible?ref=${encodeURIComponent(refKey)}`)
      .then((p) => alive && setPassage(p))
      .catch((e) => alive && setError(errorText(e)));
    return () => {
      alive = false;
    };
  }, [refKey]);

  if (error) return <p className="text-sm text-muted">{error}</p>;
  if (!passage) return <p className="text-sm text-muted">본문을 불러오는 중…</p>;
  return (
    <div className={`flex flex-col gap-1.5 leading-relaxed ${className}`}>
      {passage.verses.map((v, i) => (
        <p key={`${v.chapter}:${v.verse}`}>
          <sup className="mr-1 text-xs text-muted">
            {i === 0 || passage.verses[i - 1].chapter !== v.chapter ? `${v.chapter}:${v.verse}` : v.verse}
          </sup>
          {v.text}
        </p>
      ))}
      <p className="mt-2 text-xs text-muted">개역한글</p>
    </div>
  );
}

/** 📖 구절 버튼. 누르면 본문 창이 뜬다. */
export function PassageChip({ refKey, label, className = "" }: { refKey: string; label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className={`rounded-lg bg-accent-soft px-2.5 py-1 text-sm font-semibold hover:brightness-95 ${className}`}
      >
        📖 {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={label}>
        <div className="max-h-[60vh] overflow-y-auto pr-1">{open ? <PassageText refKey={refKey} /> : null}</div>
      </Dialog>
    </>
  );
}
