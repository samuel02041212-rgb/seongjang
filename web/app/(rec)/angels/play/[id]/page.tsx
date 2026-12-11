"use client";

import { use, useState, useSyncExternalStore } from "react";

import type { PlayerView } from "@/app/(rec)/_lib/angels/game";

import { OfflineBar, PlayerScreen, TestBadge, post, usePoll } from "../../shared";

type Resp = { version: number; view: PlayerView | null; title: string; phase: string };

function readToken(id: string) {
  const key = `angels-token-${id}`;
  let t = localStorage.getItem(key);
  if (!t) {
    t = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(key, t);
  }
  return t;
}

const noSubscribe = () => () => {};

function useToken(id: string) {
  return useSyncExternalStore(noSubscribe, () => readToken(id), () => null);
}

export default function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const token = useToken(id);
  const api = `/api/angels/games/${id}`;
  const { data, error, failing, refresh } = usePoll<Resp>(
    token ? `${api}?view=player&token=${encodeURIComponent(token)}` : null,
  );

  return (
    <div className="min-h-screen bg-white text-stone-900">
      <OfflineBar show={failing} />
      {error ? (
        <p className="p-8 text-center">{error}</p>
      ) : !data ? (
        <p className="p-8 text-center text-stone-500">불러오는 중…</p>
      ) : data.view ? (
        <>
          <TestBadge on={data.view.testMode} />
          <PlayerScreen
            view={data.view}
            onGuess={async (g, round) => {
              const r = await post(api, { type: "guess", token, guess: g, round });
              void refresh();
              return r.error ?? null;
            }}
            onMini={async (input, step, stage) => {
              const r = await post(api, { type: "mini", token, input, step, stage });
              void refresh();
              return r.error ?? null;
            }}
          />
        </>
      ) : (
        <JoinForm title={data.title} onJoin={async (name) => {
          const r = await post(api, { type: "join", name, token });
          await refresh();
          return r.error ?? null;
        }} />
      )}
    </div>
  );
}

function JoinForm({ title, onJoin }: { title: string; onJoin: (name: string) => Promise<string | null> }) {
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mx-auto flex max-w-sm flex-col gap-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        setMsg(await onJoin(name));
        setBusy(false);
      }}
    >
      <h1 className="text-center text-2xl font-bold">{title}</h1>
      <label className="text-sm font-semibold">내 이름(코드)</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded-lg border border-stone-300 px-3 py-3 text-lg"
        placeholder="이름 입력"
        autoFocus
      />
      <button disabled={busy} className="rounded-lg bg-accent py-3 text-lg font-bold text-accent-foreground disabled:opacity-50">
        {busy ? "입장 중…" : "입장"}
      </button>
      {msg && <p className="text-center text-sm text-red-600">{msg}</p>}
      <p className="text-center text-xs text-stone-500">
        처음 연 브라우저로만 다시 들어오세요. 다른 앱·시크릿 창으로 열면 막힙니다.
      </p>
    </form>
  );
}
