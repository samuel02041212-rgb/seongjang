"use client";

import { useEffect, useRef, useState } from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: "primary" | "outline" | "text" | "danger";
};

const KIND = {
  primary: "bg-accent text-accent-foreground font-semibold hover:brightness-95",
  outline: "border border-line text-ink hover:bg-accent-soft",
  text: "text-muted hover:text-ink",
  danger: "border border-red-500/40 text-red-500 hover:bg-red-500/10",
};

export function Button({ kind = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-xl px-4 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${KIND[kind]} ${className}`}
    />
  );
}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label?: string };

export function Field({ label, className = "", ...props }: FieldProps) {
  const input = (
    <input
      {...props}
      className={`w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none placeholder:text-muted focus:border-accent ${className}`}
    />
  );
  if (!label) return input;
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm text-muted">{label}</span>
      {input}
    </label>
  );
}

export function Avatar({ user, size = 40 }: { user: { nickname: string | null; image: string | null }; size?: number }) {
  if (user.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.image} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-line text-muted" style={{ width: size, height: size }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
      </svg>
    </span>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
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

export function Loading() {
  return <p className="py-16 text-center text-muted">불러오는 중…</p>;
}

export function Empty({ text }: { text: string }) {
  return <p className="px-6 py-16 text-center text-muted">{text}</p>;
}

/** 화면 가운데 뜨는 창. 바깥을 누르거나 Esc로 닫힌다. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {title ? <h2 className="mb-3 text-lg font-bold">{title}</h2> : null}
        {children}
      </div>
    </div>
  );
}

/** ⋯ 버튼(또는 trigger)을 누르면 펼쳐지는 메뉴 */
export function Menu({
  items,
  trigger = "⋯",
  label = "메뉴",
}: {
  items: { label: string; onClick: () => void; danger?: boolean }[];
  trigger?: React.ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  if (!items.length) return null;
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} onClick={() => setOpen(!open)} className="rounded-lg px-2 text-xl text-muted hover:bg-accent-soft">
        {trigger}
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-1 min-w-36 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-lg">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={`block w-full px-4 py-2 text-left text-sm hover:bg-accent-soft ${item.danger ? "text-red-500" : "text-ink"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
