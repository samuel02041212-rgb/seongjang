// 진행 단계 상태 머신과 화면별 데이터. DB와 분리된 순수 함수.
import { DEFAULT_CONFIG, KIND_RULES, configError, gameSlides, multOf, type Config } from "./config";
import {
  applyRanking,
  guessError,
  plainResult,
  randomRoles,
  rankingError,
  resolveGuesses,
  rolesErrors,
  type Elimination,
  type Guess,
  type Log,
  type Player,
  type RoundResult,
} from "./engine";
import {
  KIND_LABEL,
  PUZZLE,
  SCORE_LABEL,
  closeMini,
  miniRanking,
  miniScore,
  newMini,
  openMini,
  revealPuzzle,
  submitMini,
  type Input,
  type Kind,
  type Mini,
} from "./minigames";

export type Phase = "lobby" | "intro" | "play" | "rank" | "guess" | "preview" | "reveal" | "ended";

export const PHASE_LABEL: Record<Phase, string> = {
  lobby: "입장·역할 배정",
  intro: "게임 설명",
  play: "게임 진행",
  rank: "게임 순위 입력",
  guess: "추측 시간",
  preview: "결과 미리보기",
  reveal: "결과 공개",
  ended: "게임 종료",
};

export type GameState = {
  id: string;
  title: string;
  testMode: boolean;
  round: number;
  phase: Phase;
  players: Player[];
  eliminations: Elimination[];
  rankings: Record<string, string[]>;
  guessOrder: string[];
  guesses: Record<string, Record<string, Guess>>;
  guessDeadline: number | null;
  logs: Log[];
  shownAlive: Record<string, boolean>;
  pendingResult: RoundResult | null;
  shownResult: RoundResult | null;
  endingRevealed: boolean;
  mini?: Mini | null;
  config?: Config; // 예전 게임에는 없음 → 기본 구성
  slide?: number | null; // 입장 단계에서 스크린에 띄운 룰 슬라이드
  history: string[];
};

export const cfgOf = (s: GameState): Config => ({ ...DEFAULT_CONFIG, ...s.config });
const opts = (s: GameState) => {
  const c = cfgOf(s);
  return { mult: multOf(c, s.round), last: c.kinds.length, roles: c.manitto };
};

export function newGame(id: string, title: string, config: Config = DEFAULT_CONFIG): GameState {
  return {
    id,
    title,
    config,
    slide: null,
    testMode: false,
    round: 0,
    phase: "lobby",
    players: [],
    eliminations: [],
    rankings: {},
    guessOrder: [],
    guesses: {},
    guessDeadline: null,
    logs: [],
    shownAlive: {},
    pendingResult: null,
    shownResult: null,
    endingRevealed: false,
    mini: null,
    history: [],
  };
}

const aliveIds = (s: GameState) => s.players.filter((p) => p.alive).map((p) => p.id);

const rid = () => Math.random().toString(36).slice(2, 10);
const byName = (s: GameState, name: string) =>
  s.players.find((p) => p.name.replace(/\s/g, "") === name.replace(/\s/g, ""));
const nameOf = (s: GameState, id: string | null | undefined) =>
  s.players.find((p) => p.id === id)?.name ?? "";

function snapshot(s: GameState) {
  const { history, ...rest } = s;
  void history;
  s.history = [...s.history.slice(-29), JSON.stringify(rest)];
}

function addPlayer(s: GameState, name: string, token: string | null): Player | string {
  const n = name.trim();
  if (!n) return "이름을 입력하세요.";
  if (byName(s, n)) return "이미 있는 이름입니다.";
  if (s.phase !== "lobby") return "게임이 시작된 뒤에는 새 이름을 추가할 수 없습니다.";
  const p: Player = { id: rid(), name: n, manitto: null, maniac: null, alive: true, revived: false, score: 0, token };
  s.players.push(p);
  return p;
}

export function currentGuesses(s: GameState) {
  return s.guesses[String(s.round)] ?? {};
}

function submitGuess(s: GameState, g: Guess, round: number): string | null {
  if (s.phase !== "guess" || round !== s.round) return "지금은 추측 시간이 아닙니다.";
  const err = guessError(s.players, s.eliminations, g);
  if (err) return err;
  s.guesses[String(s.round)] = { ...currentGuesses(s), [g.by]: g };
  return null;
}

function randomGuess(s: GameState, by: string): Guess | null {
  const ids = s.players.map((p) => p.id);
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const targets = s.players.filter(
    (p) => p.alive && p.id !== by && !s.eliminations.some((e) => e.by === by && e.player === p.id),
  );
  if (!targets.length) return null;
  const t = pick(targets);
  if (Math.random() < 0.25) return { by, target: t.id, manitto: t.manitto!, maniac: t.maniac! };
  const rest = ids.filter((id) => id !== t.id);
  const manitto = pick(rest);
  const maniac = pick(rest.filter((id) => id !== manitto));
  return { by, target: t.id, manitto, maniac };
}

type Action = { type: string; [k: string]: unknown };

// 관리자 동작. 오류 문자열을 돌려주면 저장하지 않는다.
export function adminAction(s: GameState, a: Action): string | null {
  const str = (k: string) => String(a[k] ?? "");
  const player = (id: string) => s.players.find((p) => p.id === id);

  switch (a.type) {
    case "addPlayer": {
      const r = addPlayer(s, str("name"), null);
      return typeof r === "string" ? r : null;
    }
    case "addTestPlayers": {
      if (s.phase !== "lobby") return "입장 단계에서만 가능합니다.";
      const n = Number(a.count) || 10;
      for (let i = 0; s.players.length < 30 && i < n; i++) {
        let k = s.players.length + 1;
        while (byName(s, `테스트${k}`)) k++;
        addPlayer(s, `테스트${k}`, null);
      }
      return null;
    }
    case "renamePlayer": {
      const p = player(str("id"));
      const n = str("name").trim();
      if (!p || !n) return "이름을 입력하세요.";
      const other = byName(s, n);
      if (other && other.id !== p.id) return "이미 있는 이름입니다.";
      p.name = n;
      return null;
    }
    case "removePlayer": {
      if (s.phase !== "lobby") return "게임 시작 후에는 삭제할 수 없습니다.";
      const id = str("id");
      s.players = s.players
        .filter((p) => p.id !== id)
        .map((p) => ({ ...p, manitto: p.manitto === id ? null : p.manitto, maniac: p.maniac === id ? null : p.maniac }));
      return null;
    }
    case "unbind": {
      const p = player(str("id"));
      if (p) p.token = null;
      return null;
    }
    case "setRole": {
      if (s.phase !== "lobby") return "게임 시작 후에는 역할을 바꿀 수 없습니다.";
      const p = player(str("id"));
      if (!p) return "플레이어가 없습니다.";
      const key = str("key") === "maniac" ? "maniac" : "manitto";
      p[key] = str("value") || null;
      return null;
    }
    case "randomRoles": {
      if (s.phase !== "lobby") return "게임 시작 후에는 역할을 바꿀 수 없습니다.";
      if (s.players.length < 3) return "플레이어가 3명 이상이어야 합니다.";
      const roles = randomRoles(s.players.map((p) => p.id));
      for (const p of s.players) Object.assign(p, roles[p.id]);
      return null;
    }
    case "toggleTest":
      s.testMode = !s.testMode;
      return null;
    case "setConfig": {
      if (s.phase !== "lobby") return "게임 구성은 시작 전(입장 단계)에만 바꿀 수 있습니다.";
      const c = { ...cfgOf(s), ...(a.config as Partial<Config>) };
      const err = configError(c);
      if (err) return err;
      s.config = c;
      s.slide = null;
      return null;
    }
    case "slide": {
      if (s.phase !== "lobby") return "룰 슬라이드는 입장 단계에서 띄웁니다.";
      const i = a.index == null ? null : Number(a.index);
      s.slide = i != null && i >= 0 && i < gameSlides(cfgOf(s)).length ? i : null;
      return null;
    }
    case "setDeadline": {
      if (s.phase !== "guess") return "추측 시간에만 설정할 수 있습니다.";
      const min = Number(a.minutes);
      s.guessDeadline = min > 0 ? Date.now() + min * 60_000 : null;
      return null;
    }
    case "guessFor": {
      const g = a.guess as Guess;
      return submitGuess(s, { ...g, by: str("id") }, s.round);
    }
    case "randomGuesses": {
      if (s.phase !== "guess") return "추측 시간에만 가능합니다.";
      const cur = currentGuesses(s);
      for (const p of s.players) {
        if (cur[p.id]) continue;
        const g = randomGuess(s, p.id);
        if (g) submitGuess(s, g, s.round);
      }
      return null;
    }
    case "revealEnding":
      if (s.phase !== "ended" || !cfgOf(s).manitto) return "마니또 버전 게임 종료 후에 공개할 수 있습니다.";
      s.endingRevealed = !s.endingRevealed;
      return null;
    case "undo": {
      const last = s.history.pop();
      if (!last) return "되돌릴 단계가 없습니다.";
      const prev = JSON.parse(last) as GameState;
      const tokens = new Map(s.players.map((p) => [p.id, p.token]));
      Object.assign(s, prev, {
        history: s.history,
        testMode: s.testMode,
        players: prev.players.map((p) => ({ ...p, token: tokens.has(p.id) ? tokens.get(p.id)! : p.token })),
      });
      return null;
    }
    case "restart": {
      const keep = s.players.map((p) => ({ ...p, alive: true, revived: false, score: 0 }));
      Object.assign(s, newGame(s.id, s.title, cfgOf(s)), { testMode: s.testMode, players: keep });
      return null;
    }
    case "wipe":
      Object.assign(s, newGame(s.id, s.title, cfgOf(s)));
      return null;
    case "import": {
      const data = a.state as GameState;
      if (!data || !Array.isArray(data.players) || !data.phase) return "올바른 백업 파일이 아닙니다.";
      const base = newGame(s.id, s.title);
      const picked = Object.fromEntries(Object.keys(base).map((k) => [k, k in data ? data[k as keyof GameState] : base[k as keyof GameState]]));
      Object.assign(s, picked, { id: s.id, history: [] });
      return null;
    }
    case "next":
      return next(s, a);
    case "miniKind": {
      if (s.phase !== "play") return "게임 진행 단계에서만 바꿀 수 있습니다.";
      if (s.mini && (s.mini.step > 0 || s.mini.open || s.mini.last))
        return "이미 시작한 게임입니다. [게임 처음부터]를 먼저 누르세요.";
      s.mini = makeMini(s, str("kind") as Kind);
      return null;
    }
    case "miniReset": {
      if (s.phase !== "play" || !s.mini) return "게임 진행 단계에서만 가능합니다.";
      s.mini = makeMini(s, s.mini.kind);
      return null;
    }
    case "miniTarget": {
      const sec = Number(a.seconds);
      if (!s.mini || s.mini.kind !== "stopwatch" || !(sec > 0 && sec < 600)) return "목표 시간을 확인하세요.";
      if (s.mini.open) return "입력 중에는 바꿀 수 없습니다.";
      s.mini.target = Math.round(sec * 1000);
      return null;
    }
    case "miniOpen":
      if (s.phase !== "play" || !s.mini) return "게임 진행 단계가 아닙니다.";
      return openMini(s.mini);
    case "miniClose": {
      if (s.phase !== "play" || !s.mini) return "게임 진행 단계가 아닙니다.";
      if (!s.mini.open) return "입력을 받고 있지 않습니다.";
      snapshot(s);
      return closeMini(s.mini, (id) => nameOf(s, id));
    }
    case "miniReveal": {
      if (s.phase !== "play" || !s.mini) return "게임 진행 단계가 아닙니다.";
      snapshot(s);
      return revealPuzzle(s.mini, (id) => nameOf(s, id));
    }
    case "miniFor":
      return playerMini(s, str("id"), a.input as Input, Number(a.step), String(a.stage ?? ""));
    case "miniRandom": {
      const m = s.mini;
      if (s.phase !== "play" || !m?.open) return "입력 중이 아닙니다.";
      const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
      for (const id of m.players) {
        if (m.inputs[id]) continue;
        const others = m.players.filter((x) => x !== id);
        const bless = pick(others);
        if (m.kind === "puzzle") {
          const closed = PUZZLE.clues.map((_, i) => i).filter((i) => !m.unlocked?.[id]?.includes(i));
          if (closed.length) submitMini(m, id, { clue: pick(closed) });
          if (Math.random() < 0.3 && !m.answers?.[id])
            submitMini(m, id, { answer: Math.random() < 0.5 ? PUZZLE.answer : Object.fromEntries(PUZZLE.people.map((p, i) => [p, ((i + 1) % 6) + 1])) });
          continue;
        }
        const input: Input =
          m.kind === "stopwatch" ? { ms: m.target + Math.round((Math.random() - 0.5) * 2000) }
          : m.kind === "zones" ? { zone: pick(["A", "B"] as const) }
          : m.kind === "dilemma" ? (m.stage === "team" ? { team: pick(["A", "B"] as const) } : { act: pick(["coop", "betray"] as const) })
          : m.kind === "scale" ? { bless, curse: pick(others.filter((x) => x !== bless)) }
          : { dir: pick(["high", "low"] as const), bet: 1 + Math.floor(Math.random() * Math.max(1, m.scores[id])) };
        submitMini(m, id, input);
      }
      return null;
    }
  }
  return "알 수 없는 동작입니다.";
}

function makeMini(s: GameState, kind: Kind) {
  const m = newMini(kind, aliveIds(s));
  m.target = Math.round(cfgOf(s).stopwatchSec * 1000);
  return m;
}

function next(s: GameState, a: Action): string | null {
  if (a.from !== s.phase) return "화면이 최신 상태가 아닙니다. 새로고침 후 다시 누르세요.";
  const c = cfgOf(s);
  switch (s.phase) {
    case "lobby": {
      if (s.players.length < 2) return "플레이어가 2명 이상이어야 합니다.";
      if (c.manitto) {
        if (s.players.length < 3) return "마니또 버전은 3명 이상이어야 합니다.";
        if (c.autoRoles && rolesErrors(s.players).length) {
          const roles = randomRoles(s.players.map((p) => p.id));
          for (const p of s.players) Object.assign(p, roles[p.id]);
        }
        const errs = rolesErrors(s.players);
        if (errs.length) return errs[0];
      }
      snapshot(s);
      s.round = 1;
      s.phase = "intro";
      s.slide = null;
      s.shownAlive = Object.fromEntries(s.players.map((p) => [p.id, true]));
      return null;
    }
    case "intro":
      snapshot(s);
      s.phase = "play";
      s.mini = makeMini(s, c.kinds[s.round - 1] ?? "stopwatch");
      return null;
    case "play":
      if (s.mini?.open) return "게임 입력을 먼저 마감하세요.";
      snapshot(s);
      s.phase = "rank";
      return null;
    case "rank": {
      const ranking = (a.ranking as string[]) ?? [];
      const err = rankingError(s.players, ranking);
      if (err) return err;
      snapshot(s);
      const r = applyRanking(s.players, s.round, ranking, opts(s));
      s.players = r.players;
      s.guessOrder = r.guessOrder;
      s.rankings[String(s.round)] = ranking;
      s.logs.push(
        { round: s.round, step: 1, text: `게임 순위: ${ranking.map((id, i) => `${i + 1}등 ${nameOf(s, id)}`).join(", ")}` },
        ...r.logs,
      );
      if (!c.manitto) {
        s.pendingResult = plainResult(s.players, s.round, ranking, c.kinds.length);
        s.phase = "preview";
        return null;
      }
      s.logs.push({ round: s.round, step: 2, text: `추측 판정 순서(누적 순위): ${r.guessOrder.map((id) => nameOf(s, id)).join(" → ")}` });
      s.guesses[String(s.round)] = {};
      s.guessDeadline = c.guessMinutes > 0 ? Date.now() + c.guessMinutes * 60_000 : null;
      s.phase = "guess";
      return null;
    }
    case "guess": {
      snapshot(s);
      const guesses = Object.values(currentGuesses(s));
      for (const g of guesses)
        s.logs.push({
          round: s.round,
          step: 3,
          text: `제출: ${nameOf(s, g.by)} → ${nameOf(s, g.target)} (마니또 대상 ${nameOf(s, g.manitto)}, 마니악 대상 ${nameOf(s, g.maniac)})`,
        });
      const r = resolveGuesses(
        s.players,
        s.eliminations,
        s.round,
        s.rankings[String(s.round)],
        s.guessOrder,
        guesses,
        opts(s),
      );
      s.players = r.players;
      s.eliminations = r.eliminations;
      s.logs.push(...r.logs);
      s.pendingResult = r.result;
      s.guessDeadline = null;
      s.phase = "preview";
      return null;
    }
    case "preview":
      snapshot(s);
      s.shownResult = s.pendingResult;
      s.shownAlive = Object.fromEntries(s.players.map((p) => [p.id, p.alive]));
      s.phase = "reveal";
      return null;
    case "reveal":
      snapshot(s);
      if (s.shownResult?.over) {
        s.phase = "ended";
      } else {
        s.round += 1;
        s.phase = "intro";
        s.pendingResult = null;
      }
      return null;
  }
  return "더 진행할 단계가 없습니다.";
}

// 플레이어 동작 (토큰으로 본인 확인)
export function joinAction(s: GameState, name: string, token: string): { id?: string; error?: string } {
  const n = name.trim();
  const p = byName(s, n);
  if (p) {
    if (p.token && p.token !== token) return { error: "이미 다른 기기에서 접속 중인 이름입니다. 진행자에게 말해 주세요." };
    p.token = token;
    return { id: p.id };
  }
  const r = addPlayer(s, n, token);
  if (typeof r === "string") return { error: r };
  return { id: r.id };
}

// step·stage는 플레이어 화면이 보고 있던 판. 그 사이 판이 바뀌었으면 거절한다.
export function playerMini(s: GameState, id: string, input: Input, step: number, stage: string) {
  const m = s.mini;
  if (s.phase !== "play" || !m) return "지금은 게임 입력 시간이 아닙니다.";
  if (!input?.answer && (step !== m.step || stage !== m.stage)) return "판이 바뀌었습니다. 화면을 다시 확인하세요.";
  return submitMini(m, id, input);
}

function miniPublic(s: GameState) {
  const m = s.mini;
  if (!m) return null;
  return {
    kind: m.kind,
    label: KIND_LABEL[m.kind],
    scoreLabel: SCORE_LABEL[m.kind],
    stage: m.stage,
    step: m.step,
    open: m.open,
    target: m.target,
    number: m.kind === "hilo" ? m.number : null,
    submitted: Object.keys(m.inputs).length,
    answered: Object.keys(m.answers ?? {}).length,
    revealed: !!m.revealed,
    total: m.players.length,
    last: m.last,
    board:
      m.kind === "scale" || m.kind === "hilo"
        ? [...m.players].sort((a, b) => m.scores[b] - m.scores[a]).map((id) => ({ name: nameOf(s, id), score: m.scores[id] }))
        : null,
  };
}

export function playerGuess(s: GameState, id: string, g: Guess, round: number) {
  return submitGuess(s, { ...g, by: id }, round);
}

const resultView = (s: GameState, r: RoundResult | null) =>
  r && {
    round: r.round,
    standings: r.standings.map((id) => ({ name: nameOf(s, id), score: r.scores[id] })),
    eliminated: r.eliminated.map((id) => nameOf(s, id)),
    revived: r.revived.map((id) => nameOf(s, id)),
    over: r.over,
    winner: r.winner ? nameOf(s, r.winner) : null,
    winnerManitto: r.winner ? nameOf(s, s.players.find((p) => p.manitto === r.winner)?.id) : null,
    prizeSplit: r.prizeSplit,
  };

// 라운드 설명(그 라운드 미니게임 룰). 설명 단계에 스크린·폰에 보여 준다.
function roundInfo(s: GameState) {
  const c = cfgOf(s);
  const kind = c.kinds[s.round - 1];
  return {
    manitto: c.manitto,
    rounds: c.kinds.length,
    mult: s.round ? multOf(c, s.round) : 1,
    kindLabel: kind ? KIND_LABEL[kind] : null,
    rules: s.phase === "intro" && kind ? KIND_RULES[kind] : null,
  };
}

export function screenView(s: GameState) {
  const showResult = s.phase === "reveal" || s.phase === "ended";
  const slides = gameSlides(cfgOf(s));
  return {
    ...roundInfo(s),
    phase: s.phase,
    round: s.round,
    title: s.title,
    testMode: s.testMode,
    slide: s.phase === "lobby" && s.slide != null ? { ...slides[s.slide], index: s.slide, total: slides.length } : null,
    joined: s.phase === "lobby" ? s.players.map((p) => ({ name: p.name, connected: !!p.token })) : [],
    submitted: s.phase === "guess" ? Object.keys(currentGuesses(s)).length : 0,
    total: s.players.length,
    deadline: s.guessDeadline,
    mini: s.phase === "play" ? miniPublic(s) : null,
    result: showResult ? resultView(s, s.shownResult) : null,
    ending:
      s.phase === "ended" && s.endingRevealed
        ? s.players.map((p) => ({ name: p.name, manitto: nameOf(s, p.manitto), maniac: nameOf(s, p.maniac) }))
        : null,
  };
}

export function playerView(s: GameState, id: string) {
  const me = s.players.find((p) => p.id === id);
  if (!me) return null;
  const mine = currentGuesses(s)[id] ?? null;
  const showResult = s.phase === "reveal" || s.phase === "ended";
  const r = showResult ? s.shownResult : null;
  return {
    ...roundInfo(s),
    phase: s.phase,
    round: s.round,
    title: s.title,
    testMode: s.testMode,
    me: {
      id: me.id,
      name: me.name,
      manitto: nameOf(s, me.manitto),
      maniac: nameOf(s, me.maniac),
      alive: s.phase === "lobby" ? true : s.shownAlive[me.id] ?? true,
    },
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: s.phase === "lobby" ? true : s.shownAlive[p.id] ?? true,
    })),
    blocked: s.eliminations.filter((e) => e.by === id).map((e) => e.player),
    myGuess: s.phase === "guess" ? mine : null,
    deadline: s.guessDeadline,
    mini:
      s.phase === "play" && s.mini
        ? {
            ...miniPublic(s)!,
            playing: s.mini.players.includes(id),
            myInput: s.mini.inputs[id] ?? null,
            myScore: s.mini.scores[id] ?? null,
            myTeam: s.mini.stage === "main" ? (s.mini.teams[id] ?? null) : null,
            others: s.mini.players.filter((x) => x !== id).map((x) => ({ id: x, name: nameOf(s, x) })),
            clues:
              s.mini.kind === "puzzle"
                ? PUZZLE.clues.map((t, i) => (s.mini!.unlocked?.[id]?.includes(i) ? t : null))
                : null,
            myAnswer: s.mini.answers?.[id]?.floors ?? null,
          }
        : null,
    roundNews: r && {
      eliminatedMe: r.eliminated.includes(id),
      revivedMe: r.revived.includes(id),
      over: r.over,
      winner: r.winner ? nameOf(s, r.winner) : null,
    },
  };
}

export function adminView(s: GameState) {
  const { history, ...rest } = s;
  const c = cfgOf(s);
  return {
    ...rest,
    ...roundInfo(s),
    config: c,
    slides: gameSlides(c),
    slide: s.slide ?? null,
    canUndo: history.length > 0,
    rolesErrors: s.phase === "lobby" && c.manitto && !c.autoRoles ? rolesErrors(s.players) : [],
    submittedIds: Object.keys(currentGuesses(s)),
    screenPreview: screenView(s),
    miniView: miniPublic(s),
    miniSubmitted: s.mini ? Object.keys(s.mini.inputs) : [],
    miniScores: s.mini
      ? miniRanking(s.mini, s.mini.players, s.rankings["1"] ?? []).map((id) => ({ id, name: nameOf(s, id), score: miniScore(s.mini!, id) }))
      : [],
    suggestedRanking: s.mini?.last && (s.phase === "rank" || s.phase === "play") ? miniRanking(s.mini, aliveIds(s), s.rankings["1"] ?? []) : [],
    pendingView: resultView(s, s.pendingResult),
  };
}

export type ScreenView = ReturnType<typeof screenView>;
export type PlayerView = NonNullable<ReturnType<typeof playerView>>;
export type AdminView = ReturnType<typeof adminView>;
