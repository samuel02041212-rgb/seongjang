"use client";

import { useEffect } from "react";

const LEN = 40;

/** 브라우저 스크롤바 대신 짧은 막대. 헤더 아래부터 하단 메뉴 위까지 움직이고, 끌어서 스크롤할 수 있음 */
export function Scrollbar() {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = "*{scrollbar-width:none}::-webkit-scrollbar{display:none}";
    const bar = document.createElement("div");
    bar.style.cssText = `position:fixed;z-index:50;width:6px;height:${LEN}px;border-radius:3px;background:rgba(128,128,128,.45);display:none;touch-action:none;cursor:grab`;
    document.head.appendChild(style);
    document.body.appendChild(bar);

    const root = () => document.scrollingElement as HTMLElement;
    const canScroll = (el: HTMLElement) => {
      if (el.scrollHeight <= el.clientHeight + 1) return false;
      if (el === root()) return true;
      if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) return false;
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, (r.top + r.bottom) / 2);
      return !!hit && el.contains(hit);
    };
    const pick = () => {
      if (canScroll(root())) return root();
      let best: HTMLElement | null = null;
      for (const el of document.querySelectorAll<HTMLElement>("div,main,section")) {
        if (canScroll(el) && (!best || el.clientHeight > best.clientHeight)) best = el;
      }
      return best;
    };
    const track = (el: HTMLElement) => {
      if (el !== root()) return el.getBoundingClientRect();
      const top = document.querySelector("[data-scroll-top]")?.getClientRects()[0]?.bottom ?? 0;
      const bottom = document.querySelector("[data-scroll-bottom]")?.getClientRects()[0]?.top ?? innerHeight;
      return { top, bottom, right: document.documentElement.clientWidth };
    };

    let target: HTMLElement | null = null;
    const update = () => {
      if (!target || !target.isConnected || !canScroll(target)) target = pick();
      if (!target) {
        bar.style.display = "none";
        return;
      }
      const t = track(target);
      const max = target.scrollHeight - target.clientHeight;
      bar.style.display = "block";
      bar.style.left = `${t.right - 8}px`;
      bar.style.top = `${t.top + (t.bottom - t.top - LEN) * Math.min(1, target.scrollTop / max)}px`;
    };

    const onScroll = (e: Event) => {
      const el = e.target === document ? root() : e.target;
      if (el instanceof HTMLElement && canScroll(el)) target = el;
      update();
    };
    let drag: { y: number; top: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (!target) return;
      drag = { y: e.clientY, top: target.scrollTop };
      bar.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || !target) return;
      const t = track(target);
      target.scrollTop = drag.top + ((e.clientY - drag.y) * (target.scrollHeight - target.clientHeight)) / (t.bottom - t.top - LEN);
    };
    const onUp = () => (drag = null);

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    addEventListener("resize", update);
    bar.addEventListener("pointerdown", onDown);
    bar.addEventListener("pointermove", onMove);
    bar.addEventListener("pointerup", onUp);
    bar.addEventListener("pointercancel", onUp);
    const timer = setInterval(update, 500);
    update();
    return () => {
      clearInterval(timer);
      document.removeEventListener("scroll", onScroll, { capture: true });
      removeEventListener("resize", update);
      bar.remove();
      style.remove();
    };
  }, []);
  return null;
}
