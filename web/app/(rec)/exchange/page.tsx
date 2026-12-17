"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { post } from "../angels/shared";

type Game = { id: string; title: string; created_at: string };

export default function ExchangeHome() {
  const [games, setGames] = useState<Game[] | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [title, setTitle] = useState("천국 거래소");
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    void fetch("/api/exchange/games", { cache: "no-store" }).then(async (res) => {
      if (res.status === 401) return setNeedLogin(true);
      const j = await res.json();
      if (j.error) return setMsg(j.error);
      setNeedLogin(false);
      setGames(j.games);
    });
  }, []);

  useEffect(load, [load]);

  // 진행자는 사이트 회원. 로그인 안 했으면 안내만
  if (needLogin)
    return (
      <div className="fixed inset-0 z-40 mx-auto flex max-w-sm flex-col gap-3 bg-white p-8 text-stone-900">
        <h1 className="text-2xl font-bold">천국 거래소 진행</h1>
        <p className="text-stone-600">게임 진행은 성경나눔장소 회원만 할 수 있어요. 로그인한 뒤 라운지 → 레크레이션에서 다시 실행해 주세요.</p>
        <a href="/login" className="rounded-lg bg-accent py-2 text-center font-bold text-accent-foreground">
          로그인하러 가기
        </a>
      </div>
    );

  return (
    <div className="fixed inset-0 z-40 overflow-auto bg-white text-stone-900">
      <div className="mx-auto flex max-w-xl flex-col gap-6 p-8">
        <h1 className="text-2xl font-bold">천국 거래소 · 내 게임</h1>
        <div className="flex gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 rounded-lg border border-stone-300 px-3 py-2" placeholder="게임 이름" />
          <button
            className="rounded-lg bg-accent px-4 font-bold text-accent-foreground"
            onClick={async () => {
              const r = await post<{ id: string }>("/api/exchange/games", { title });
              if (r.error) return setMsg(r.error);
              window.location.href = `/exchange/admin/${r.id}`;
            }}
          >
            새 게임 만들기
          </button>
        </div>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
        <ul className="flex flex-col gap-2">
          {games?.map((g) => (
            <li key={g.id} className="flex items-center justify-between rounded-lg border border-stone-300 px-4 py-3">
              <Link href={`/exchange/admin/${g.id}`} className="font-semibold underline">
                {g.title} <span className="font-mono text-sm text-stone-500">({g.id})</span>
              </Link>
              <span className="flex items-center gap-3 text-sm text-stone-500">
                {new Date(g.created_at).toLocaleString("ko-KR")}
                <button
                  className="text-red-600"
                  onClick={async () => {
                    if (!confirm(`"${g.title}" 게임을 완전히 삭제할까요? 되돌릴 수 없습니다.`)) return;
                    await post("/api/exchange/games", { deleteId: g.id });
                    void load();
                  }}
                >
                  삭제
                </button>
              </span>
            </li>
          ))}
          {games?.length === 0 && <li className="text-stone-500">아직 게임이 없습니다.</li>}
        </ul>
      </div>
    </div>
  );
}
