// 라운드별 미니게임 (순수 함수). 결과로 게임 순위(1등~꼴찌)를 만든다.

export type Kind = "stopwatch" | "puzzle" | "zones" | "dilemma" | "scale" | "hilo";

export const KIND_LABEL: Record<Kind, string> = {
  stopwatch: "스톱워치",
  puzzle: "아파트 단서 거래전",
  zones: "풍요와 기근",
  dilemma: "죄수의 딜레마",
  scale: "신의 저울",
  hilo: "하이로우 코인 베팅",
};
export const KIND_BY_ROUND: Kind[] = ["stopwatch", "puzzle", "dilemma", "scale", "hilo"];
export const SCORE_LABEL: Record<Kind, string> = {
  stopwatch: "누적 오차",
  puzzle: "맞힌 층 수",
  zones: "승점",
  dilemma: "점수",
  scale: "점수",
  hilo: "코인",
};

// 정답이 하나뿐이고, 단서를 하나라도 빼면 답이 여러 개가 되도록 검증한 퍼즐 (단서 아무 4개로는 답이 24개 이상 남음)
export const PUZZLE = {
  intro: "1층부터 6층까지 있는 아파트에 A, B, C, D, E, F 여섯 사람이 한 층에 한 명씩 삽니다. 누가 몇 층에 사는지 맞혀 보세요.",
  people: ["A", "B", "C", "D", "E", "F"],
  floors: 6,
  answer: { A: 4, B: 2, C: 5, D: 3, E: 6, F: 1 } as Record<string, number>,
  clues: [
    "D는 홀수 층에 삽니다.",
    "E는 C보다 위층에 삽니다.",
    "A는 C와 F 사이 층에 삽니다.",
    "E와 F는 바로 위아래 층에 살지 않습니다.",
    "A와 F는 바로 위아래 층에 살지 않습니다.",
    "A와 E는 바로 위아래 층에 살지 않습니다.",
    "C는 D보다 위층에 삽니다.",
    "D와 F는 바로 위아래 층에 살지 않습니다.",
  ],
};

type Answer = { floors: Record<string, number>; at: number; step: number };

export type Input = {
  ms?: number; // stopwatch
  zone?: "A" | "B"; // zones
  team?: "A" | "B"; // dilemma 팀 고르기
  act?: "coop" | "betray"; // dilemma
  bless?: string; // scale
  curse?: string;
  dir?: "high" | "low"; // hilo
  bet?: number;
  clue?: number; // puzzle: 이번 판에 열 단서 번호
  answer?: Record<string, number>; // puzzle: 정답 제출 (게임 중 한 번)
};

export type Mini = {
  kind: Kind;
  players: string[]; // 이 게임 참가자 (시작 시점 생존자)
  stage: "team" | "main";
  step: number; // 진행한 판 수
  open: boolean;
  inputs: Record<string, Input>;
  submittedAt: Record<string, number>;
  scores: Record<string, number>;
  lastErr: Record<string, number>;
  teams: Record<string, "A" | "B">;
  number: number;
  target: number; // 스톱워치 목표(ms)
  last: { title: string; lines: string[] } | null;
  unlocked?: Record<string, number[]>;
  answers?: Record<string, Answer>;
  revealed?: boolean;
};

const rand100 = () => 1 + Math.floor(Math.random() * 100);
const MISSING_ERR = 99_999;

export function newMini(kind: Kind, players: string[]): Mini {
  const base = kind === "scale" || kind === "hilo" ? 10 : 0;
  return {
    kind,
    players,
    stage: kind === "dilemma" ? "team" : "main",
    step: 0,
    open: false,
    inputs: {},
    submittedAt: {},
    scores: Object.fromEntries(players.map((id) => [id, base])),
    lastErr: {},
    teams: {},
    number: rand100(),
    target: 7770,
    last: null,
    unlocked: {},
    answers: {},
    revealed: false,
  };
}

// 퍼즐 점수: 맞힌 층 수 (미제출 -1)
export function miniScore(m: Mini, id: string): number {
  if (m.kind !== "puzzle") return m.scores[id] ?? 0;
  const a = m.answers?.[id];
  if (!a) return -1;
  return PUZZLE.people.filter((p) => a.floors[p] === PUZZLE.answer[p]).length;
}

function puzzleError(m: Mini, id: string, x: Input): string | null {
  if (!m.players.includes(id)) return "이 게임 참가자가 아닙니다.";
  if (x.answer) {
    if (m.revealed) return "정답이 이미 공개되었습니다.";
    if (m.step < 1) return "첫 판이 시작된 뒤에 제출할 수 있습니다.";
    if (m.answers?.[id]) return "정답은 한 번만 제출할 수 있습니다.";
    const floors = PUZZLE.people.map((p) => Number(x.answer![p]));
    if (floors.some((f) => !Number.isInteger(f) || f < 1 || f > PUZZLE.floors) || new Set(floors).size !== floors.length)
      return "여섯 사람에게 서로 다른 층을 하나씩 정해 주세요.";
    return null;
  }
  if (!m.open) return "지금은 단서를 열 수 있는 시간이 아닙니다.";
  if (m.inputs[id]) return "이번 판에는 이미 단서를 열었습니다.";
  const i = Number(x.clue);
  if (!Number.isInteger(i) || i < 0 || i >= PUZZLE.clues.length) return "단서를 고르세요.";
  if (m.unlocked?.[id]?.includes(i)) return "이미 연 단서입니다.";
  return null;
}

export function revealPuzzle(m: Mini, name: (id: string) => string): string | null {
  if (m.kind !== "puzzle") return "단서 거래전에서만 쓸 수 있습니다.";
  if (m.open) return "입력을 먼저 마감하세요.";
  m.revealed = true;
  const order = miniRanking(m, m.players, []);
  m.last = {
    title: `정답: ${PUZZLE.people.map((p) => `${p} ${PUZZLE.answer[p]}층`).join(" · ")}`,
    lines: order.map((id, i) => {
      const a = m.answers?.[id];
      return a ? `${i + 1}. ${name(id)}: ${miniScore(m, id)}/6 (${a.step}판째 제출)` : `${i + 1}. ${name(id)}: 미제출`;
    }),
  };
  return null;
}

export function openMini(m: Mini): string | null {
  if (m.open) return "이미 입력을 받고 있습니다.";
  if (m.stage === "main") m.step += 1;
  m.inputs = {};
  m.submittedAt = {};
  m.open = true;
  return null;
}

export function miniInputError(m: Mini, id: string, x: Input): string | null {
  if (m.kind === "puzzle") return puzzleError(m, id, x);
  if (!m.open) return "지금은 입력 시간이 아닙니다.";
  if (!m.players.includes(id)) return "이 게임 참가자가 아닙니다.";
  if (m.kind === "stopwatch") {
    if (m.inputs[id]) return "이미 기록했습니다. 한 번만 할 수 있어요.";
    if (!(Number(x.ms) > 0 && Number(x.ms) < 600_000)) return "기록이 올바르지 않습니다.";
  }
  if (m.kind === "zones" && x.zone !== "A" && x.zone !== "B") return "구역을 고르세요.";
  if (m.kind === "dilemma") {
    if (m.stage === "team" && x.team !== "A" && x.team !== "B") return "팀을 고르세요.";
    if (m.stage === "main" && x.act !== "coop" && x.act !== "betray") return "협력 또는 배신을 고르세요.";
  }
  if (m.kind === "scale") {
    const ok = (t?: string) => !!t && t !== id && m.players.includes(t);
    if (!ok(x.bless) || !ok(x.curse)) return "자기 자신이 아닌 사람을 골라야 합니다.";
    if (x.bless === x.curse) return "축복과 저주는 다른 사람에게 줘야 합니다.";
  }
  if (m.kind === "hilo") {
    const coins = m.scores[id] ?? 0;
    if (coins <= 0) return "코인이 없어 베팅할 수 없습니다.";
    if (x.dir !== "high" && x.dir !== "low") return "HIGH 또는 LOW를 고르세요.";
    const bet = Number(x.bet);
    if (!Number.isInteger(bet) || bet < 1 || bet > coins) return `1~${coins}개 사이로 베팅하세요.`;
  }
  return null;
}

export function submitMini(m: Mini, id: string, x: Input, now = Date.now()): string | null {
  const err = miniInputError(m, id, x);
  if (err) return err;
  if (m.kind === "puzzle") {
    if (x.answer) {
      m.answers = { ...m.answers, [id]: { floors: Object.fromEntries(PUZZLE.people.map((p) => [p, Number(x.answer![p])])), at: now, step: m.step } };
      return null;
    }
    m.unlocked = { ...m.unlocked, [id]: [...(m.unlocked?.[id] ?? []), Number(x.clue)] };
    m.inputs[id] = { clue: Number(x.clue) };
    m.submittedAt[id] = now;
    return null;
  }
  const clean: Input =
    m.kind === "stopwatch" ? { ms: Math.round(Number(x.ms)) }
    : m.kind === "zones" ? { zone: x.zone }
    : m.kind === "dilemma" ? (m.stage === "team" ? { team: x.team } : { act: x.act })
    : m.kind === "scale" ? { bless: x.bless, curse: x.curse }
    : { dir: x.dir, bet: Number(x.bet) };
  m.inputs[id] = clean;
  m.submittedAt[id] = now;
  return null;
}

const sec = (ms: number) => (ms / 1000).toFixed(3);
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function closeMini(m: Mini, name: (id: string) => string): string | null {
  if (!m.open) return "입력을 받고 있지 않습니다.";
  m.open = false;
  const ids = m.players;
  const lines: string[] = [];

  if (m.kind === "puzzle") {
    const opened = ids.filter((id) => m.inputs[id]).length;
    const answered = ids.filter((id) => m.answers?.[id]).length;
    m.last = { title: `${m.step}판 마감`, lines: [`이번 판에 단서를 연 사람 ${opened}명`, `지금까지 정답을 제출한 사람 ${answered}명`] };
    return null;
  }

  if (m.kind === "stopwatch") {
    const rows = ids.map((id) => {
      const ms = m.inputs[id]?.ms;
      const err = ms == null ? MISSING_ERR : Math.abs(ms - m.target);
      m.scores[id] += err;
      m.lastErr[id] = err;
      return { id, ms, err };
    });
    rows.sort((a, b) => a.err - b.err || (m.submittedAt[a.id] ?? Infinity) - (m.submittedAt[b.id] ?? Infinity));
    for (const r of rows)
      lines.push(r.ms == null ? `${name(r.id)}: 미기록` : `${name(r.id)}: ${sec(r.ms)}초 (오차 ${sec(r.err)})`);
    m.last = { title: `${m.step}판 결과 · 목표 ${sec(m.target)}초`, lines };
    return null;
  }

  if (m.kind === "zones") {
    const a = ids.filter((id) => m.inputs[id]?.zone === "A");
    const b = ids.filter((id) => m.inputs[id]?.zone === "B");
    const perA = a.length ? Math.floor(100 / a.length) : 0;
    const perB = b.length ? Math.floor(200 / b.length) : 0;
    for (const id of a) m.scores[id] += perA;
    for (const id of b) m.scores[id] += perB;
    const miss = ids.length - a.length - b.length;
    lines.push(`A 구역(100점): ${a.length}명 → 1인당 ${perA}점`, `B 구역(200점): ${b.length}명 → 1인당 ${perB}점`);
    if (miss) lines.push(`미선택 ${miss}명 → 0점`);
    m.last = { title: `${m.step}판 결과`, lines };
    return null;
  }

  if (m.kind === "dilemma" && m.stage === "team") {
    m.teams = {};
    for (const id of ids) if (m.inputs[id]?.team) m.teams[id] = m.inputs[id].team!;
    // 미선택자는 인원이 적은 팀으로
    for (const id of ids) {
      if (m.teams[id]) continue;
      const na = ids.filter((x) => m.teams[x] === "A").length;
      const nb = ids.filter((x) => m.teams[x] === "B").length;
      m.teams[id] = na <= nb ? "A" : "B";
    }
    for (const t of ["A", "B"] as const)
      lines.push(`${t}팀: ${ids.filter((id) => m.teams[id] === t).map(name).join(", ") || "없음"}`);
    m.stage = "main";
    m.last = { title: "팀 확정", lines };
    return null;
  }

  if (m.kind === "dilemma") {
    for (const t of ["A", "B"] as const) {
      const team = ids.filter((id) => m.teams[id] === t);
      if (!team.length) continue;
      const betray = team.filter((id) => m.inputs[id]?.act === "betray");
      if (betray.length === 0) {
        for (const id of team) m.scores[id] += 5;
        lines.push(`${t}팀: 전원 협력 → 모두 +5`);
      } else if (betray.length === team.length) {
        for (const id of team) m.scores[id] -= 3;
        lines.push(`${t}팀: 전원 배신 → 모두 -3`);
      } else {
        for (const id of betray) m.scores[id] += 10;
        lines.push(`${t}팀: 배신자 ${betray.length}명 → 배신자 +10, 협력자 0`);
      }
    }
    m.stage = "team"; // 다음 판은 팀 고르기부터 다시
    m.last = { title: `${m.step}판 결과`, lines };
    return null;
  }

  if (m.kind === "scale") {
    const delta = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const id of ids) {
      const x = m.inputs[id];
      if (!x) continue;
      delta[x.bless!] += 3;
      delta[x.curse!] -= 3;
    }
    for (const id of ids) m.scores[id] += delta[id];
    for (const id of [...ids].sort((a, b) => m.scores[b] - m.scores[a]))
      lines.push(`${name(id)}: ${signed(delta[id])} (총 ${m.scores[id]}점)`);
    m.last = { title: `${m.step}판 결과`, lines };
    return null;
  }

  // hilo: 같은 숫자는 다시 뽑는다
  const cur = m.number;
  let next = rand100();
  while (next === cur) next = rand100();
  const high = next > cur;
  const bettors = ids.filter((id) => m.inputs[id]);
  const maxBet = Math.max(0, ...bettors.map((id) => m.inputs[id].bet!));
  lines.push(`${cur} → ${next} : ${high ? "HIGH" : "LOW"}`);
  for (const id of ids) {
    const x = m.inputs[id];
    if (!x) {
      lines.push(`${name(id)}: 베팅 안 함 (${m.scores[id]}개)`);
      continue;
    }
    const win = (x.dir === "high") === high;
    const bonus = win && x.bet === maxBet ? 3 : 0;
    m.scores[id] += win ? x.bet! + bonus : -x.bet!;
    lines.push(
      `${name(id)}: ${x.dir === "high" ? "HIGH" : "LOW"} ${x.bet}개 ${win ? "성공" : "실패"}${bonus ? " +최고 베팅 보너스 3" : ""} → ${m.scores[id]}개`,
    );
  }
  m.number = next;
  m.last = { title: `${m.step}판 결과`, lines };
  return null;
}

// 게임 순위: 점수 순, 동점은 1번 게임 순위 (스톱워치는 오차 적은 순 → 마지막 판 오차 → 먼저 기록)
export function miniRanking(m: Mini, alive: string[], game1: string[]): string[] {
  const ids = alive.filter((id) => m.players.includes(id));
  const extra = alive.filter((id) => !m.players.includes(id));
  const g1 = (id: string) => {
    const i = game1.indexOf(id);
    return i < 0 ? 999 : i;
  };
  if (m.kind === "puzzle")
    return [...ids]
      .sort(
        (a, b) =>
          miniScore(m, b) - miniScore(m, a) ||
          (m.answers?.[a]?.at ?? Infinity) - (m.answers?.[b]?.at ?? Infinity) ||
          g1(a) - g1(b),
      )
      .concat(extra);
  if (m.kind === "stopwatch")
    return [...ids].sort(
      (a, b) =>
        m.scores[a] - m.scores[b] ||
        (m.lastErr[a] ?? MISSING_ERR) - (m.lastErr[b] ?? MISSING_ERR) ||
        (m.submittedAt[a] ?? Infinity) - (m.submittedAt[b] ?? Infinity),
    ).concat(extra);
  return [...ids].sort((a, b) => m.scores[b] - m.scores[a] || g1(a) - g1(b)).concat(extra);
}
