"use client";

import { useEffect, useState } from "react";

import type { Post } from "@/lib/client";

/** 사진 전체 화면 보기: 원래 비율, ‹ › 또는 방향키로 넘기기, 누르면 2.5배 확대(누른 곳 기준) */
export function PhotoViewer({ images, start, onClose }: { images: Post["images"]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const go = (d: number) => {
    setZoom(null);
    setIndex((i) => (i + d + images.length) % images.length);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      // 글 팝업보다 먼저 닫히게
      e.stopImmediatePropagation();
      if (e.key === "Escape") onClose();
      if (images.length > 1 && e.key === "ArrowLeft") go(-1);
      if (images.length > 1 && e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });

  const arrow = "absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/30";
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black" onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[index].url}
        alt=""
        onClick={(e) => {
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          setZoom(zoom ? null : { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        className={`max-h-full max-w-full object-contain transition-transform duration-200 ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
        style={zoom ? { transform: "scale(2.5)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
      />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4" onClick={(e) => e.stopPropagation()}>
        <span className="rounded-full bg-black/45 px-3 py-1 text-sm text-white">{images.length > 1 ? `${index + 1} / ${images.length}` : ""}</span>
        <button type="button" aria-label="닫기" onClick={onClose} className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      {images.length > 1 ? (
        <>
          <button type="button" aria-label="이전 사진" onClick={(e) => (e.stopPropagation(), go(-1))} className={`${arrow} left-4`}>
            ‹
          </button>
          <button type="button" aria-label="다음 사진" onClick={(e) => (e.stopPropagation(), go(1))} className={`${arrow} right-4`}>
            ›
          </button>
        </>
      ) : null}
    </div>
  );
}
