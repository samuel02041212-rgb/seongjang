"use client";

import { useState } from "react";

import { Button } from "@/components/ui";

const GAMES = [
  {
    href: "/angels",
    title: "엔젤스 플랜",
    summary: "마니또·마니악 서바이벌",
    about: [
      "모두가 몰래 돕는 사람(마니또)과 방해하는 사람(마니악)을 한 명씩 배정받아요.",
      "5라운드 동안 라운드마다 미니게임을 하고(스톱워치, 아파트 단서 거래전, 죄수의 딜레마, 신의 저울, 하이로우 코인 베팅), 순위대로 점수를 받아요. 5라운드는 점수 2배예요.",
      "라운드 사이 추측 시간에 누가 누구의 마니또·마니악인지 맞히면 상대를 탈락시킬 수 있어요.",
      "끝까지 살아남은 1위가 우승해요.",
    ],
    how: ["진행자가 관리 화면에서 게임을 만들어요.", "큰 화면(프로젝터)에 진행 화면을 띄워요.", "참가자는 휴대폰으로 링크에 들어와 플레이해요."],
  },
  {
    href: "/exchange",
    title: "천국 거래소",
    summary: "모의 주식 투자",
    about: [
      "1,000만 원으로 시작해 가상 상장사 10개의 주식을 사고팔아요.",
      "6거래일 동안 장 전 뉴스, 장중 속보, 찌라시(진짜인지 모름), 공시, 배당이 나오고 시세가 실시간으로 움직여요.",
      "수수료·상하한가(±30%)까지 실제 주식처럼 계산하고, 마지막에 자산이 가장 많은 사람이 우승해요.",
    ],
    how: ["진행자가 관리 화면에서 게임을 만들어요.", "큰 화면에 시세판을 띄워요.", "참가자는 휴대폰으로 링크에 들어와 거래해요."],
  },
];

/** 레크레이션: 게임 목록 → 설명 → 실행(새 탭) */
export default function Rec() {
  const [pick, setPick] = useState(0);
  const g = GAMES[pick];
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <h1 className="font-display text-2xl">레크레이션</h1>
      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        <ul className="flex flex-col divide-y divide-line border border-line bg-surface">
          {GAMES.map((x, i) => (
            <li key={x.href}>
              <button
                type="button"
                onClick={() => setPick(i)}
                className={`w-full px-4 py-3 text-left hover:bg-accent-soft ${i === pick ? "bg-accent-soft" : ""}`}
              >
                <p className="font-semibold text-ink">{x.title}</p>
                <p className="text-sm text-muted">{x.summary}</p>
              </button>
            </li>
          ))}
        </ul>
        <section className="flex flex-col gap-4 border border-line bg-surface p-6">
          <h2 className="font-display text-xl text-ink">{g.title}</h2>
          <div className="flex flex-col gap-2 text-ink">
            {g.about.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
          <div>
            <p className="mb-1 text-sm font-semibold text-ink">진행 방법</p>
            <ol className="list-decimal pl-5 text-sm text-muted">
              {g.how.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
          <p className="text-sm text-muted">진행자 관리 화면은 진행자 비밀번호가 필요해요.</p>
          <div>
            <Button onClick={() => window.open(g.href, "_blank", "noopener")}>실행 (새 탭)</Button>
          </div>
        </section>
      </div>
    </div>
  );
}
