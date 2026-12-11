"use client";

import { use, useState, useSyncExternalStore } from "react";

import type { PlayerView } from "@/app/(rec)/_lib/exchange/game";

import { OfflineBar, TestBadge, post, usePoll } from "../../../angels/shared";
import { PlayerApp } from "../../shared";

type Resp = { version: number; view: PlayerView | null; title: string };

function readToken(id: string) {
  const key = `exchange-token-${id}`;
  let t = localStorage.getItem(key);
  if (!t) {
    t = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(key, t);
  }
  return t;
}

const noSubscribe = () => () => {};

export default function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const token = useSyncExternalStore(noSubscribe, () => readToken(id), () => null);
  const api = `/api/exchange/games/${id}`;
  const { data, error, failing, refresh, accept } = usePoll<Resp>(token ? `${api}?view=player&token=${encodeURIComponent(token)}` : null);

  async function send(body: Record<string, unknown>) {
    const r = await post<Resp>(api, { ...body, token });
    if (r.error) {
      void refresh();
      return r.error;
    }
    accept(r);
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 overflow-auto bg-stone-50 text-stone-900">
      <OfflineBar show={failing} />
      {error ? (
        <p className="p-8 text-center">{error}</p>
      ) : !data ? (
        <p className="p-8 text-center text-stone-500">불러오는 중…</p>
      ) : data.view ? (
        <>
          <TestBadge on={data.view.testMode} />
          <PlayerApp
            v={data.view}
            onOrder={(stock, side, qty) => send({ type: "order", stock, side, qty })}
            onInfo={(item, stock) => send({ type: "info", item, stock })}
          />
        </>
      ) : (
        <JoinForm
          title={data.title}
          onJoin={async (name) => {
            const r = await post(api, { type: "join", name, token });
            await refresh();
            return r.error ?? null;
          }}
        />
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
      <h1 className="text-center text-3xl font-black">{title}</h1>
      <p className="text-center text-sm text-stone-500">시드머니 1,000만 원으로 시작하는 모의투자</p>
      <label className="text-sm font-semibold">내 이름</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded-lg border border-stone-300 bg-white px-3 py-3 text-lg"
        placeholder="이름 입력"
        maxLength={12}
        autoFocus
      />
      <button disabled={busy} className="rounded-lg bg-accent py-3 text-lg font-bold text-accent-foreground disabled:opacity-50">
        {busy ? "입장 중…" : "입장"}
      </button>
      {msg && <p className="text-center text-sm text-red-600">{msg}</p>}
      <p className="text-center text-xs text-stone-500">처음 연 브라우저로만 다시 들어오세요. 다른 앱·시크릿 창으로 열면 막힙니다.</p>
    </form>
  );
}
