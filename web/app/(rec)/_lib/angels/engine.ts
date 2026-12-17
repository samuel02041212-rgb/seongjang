// 엔젤스 플랜 점수 계산 엔진 (순수 함수). 룰북 4~7장.

export type Player = {
  id: string;
  name: string;
  manitto: string | null; // 마니또 대상 (내가 돕는 사람)
  maniac: string | null; // 마니악 대상 (내가 방해하는 사람)
  alive: boolean;
  revived: boolean;
  score: number;
  token: string | null;
};

export type Guess = { by: string; target: string; manitto: string; maniac: string };
export type Elimination = { player: string; round: number; seq: number; by: string };
export type Log = { round: number; step: number; text: string };

export type RoundResult = {
  round: number;
  standings: string[];
  scores: Record<string, number>;
  eliminated: string[];
  revived: string[];
  over: boolean;
  winner: string | null;
  prizeSplit: boolean;
};

// 게임 구성에서 정하는 값. 기본은 5라운드, 마지막 라운드 2배.
export type RoundOpts = { mult: number; last: number; roles: boolean };
const defaults = (round: number): RoundOpts => ({ mult: round === 5 ? 2 : 1, last: 5, roles: true });
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export const manittoOf = (players: Player[], id: string) =>
  players.find((p) => p.manitto === id);
export const maniacOf = (players: Player[], id: string) =>
  players.find((p) => p.maniac === id);

export function gamePoints(n: number): number[] {
  if (n === 2) return [10, 7];
  if (n === 3) return [10, 7, 5];
  return Array.from({ length: n }, (_, i) =>
    i === 0 ? 10 : i === 1 ? 7 : i === 2 ? 5 : i === n - 1 ? 0 : 2,
  );
}

// 생존자 단독 순위: 점수 → 이번 게임 순위 → (부활자는 동점자 뒤, 부활 순서대로)
export function sortStandings(
  players: Player[],
  ranking: string[],
  revivedOrder: string[] = [],
): string[] {
  const key = (id: string) => {
    const r = revivedOrder.indexOf(id);
    if (r >= 0) return 1000 + r;
    const g = ranking.indexOf(id);
    return g >= 0 ? g : 500;
  };
  return players
    .filter((p) => p.alive)
    .sort((a, b) => b.score - a.score || key(a.id) - key(b.id))
    .map((p) => p.id);
}

export function rankingError(players: Player[], ranking: string[]): string | null {
  const alive = players.filter((p) => p.alive).map((p) => p.id);
  if (ranking.length !== alive.length || new Set(ranking).size !== ranking.length)
    return "생존자 전원을 한 번씩 순서대로 지정해야 합니다.";
  if (ranking.some((id) => !alive.includes(id))) return "생존자가 아닌 사람이 있습니다.";
  return null;
}

// 1단계(게임 순위 점수 + 게임 등수 역할 점수) → 2단계(누적 순위 역할 점수)
export function applyRanking(players: Player[], round: number, ranking: string[], opts = defaults(round)) {
  const err = rankingError(players, ranking);
  if (err) throw new Error(err);
  const m = opts.mult;
  const ps = players.map((p) => ({ ...p }));
  const byId = new Map(ps.map((p) => [p.id, p]));
  const logs: Log[] = [];
  const name = (id: string) => byId.get(id)?.name ?? id;

  const add = (step: number, id: string, pts: number, reason: string) => {
    const p = byId.get(id);
    if (!p?.alive) return;
    p.score += pts * m;
    logs.push({ round, step, text: `${p.name} ${signed(pts * m)} (${reason})` });
  };
  const role = (step: number, target: string, toManitto: number, toManiac: number, why: string) => {
    const mt = manittoOf(ps, target);
    if (mt) add(step, mt.id, toManitto, `마니또 대상 ${name(target)} ${why}`);
    const mn = maniacOf(ps, target);
    if (mn) add(step, mn.id, toManiac, `마니악 대상 ${name(target)} ${why}`);
  };

  gamePoints(ranking.length).forEach((pts, i) => add(1, ranking[i], pts, `게임 ${i + 1}등`));
  if (!opts.roles) return { players: ps, logs, guessOrder: sortStandings(ps, ranking) };
  role(1, ranking[0], 5, -3, "게임 1등");
  role(1, ranking[ranking.length - 1], -3, 5, "게임 꼴찌");

  const s1 = sortStandings(ps, ranking);
  role(2, s1[0], 3, -2, "누적 1위");
  role(2, s1[s1.length - 1], -2, 3, "누적 꼴찌");

  return { players: ps, logs, guessOrder: sortStandings(ps, ranking) };
}

export function guessError(
  players: Player[],
  eliminations: Elimination[],
  g: Guess,
): string | null {
  const ids = new Set(players.map((p) => p.id));
  if (![g.by, g.target, g.manitto, g.maniac].every((id) => ids.has(id)))
    return "선택하지 않은 칸이 있습니다.";
  if (g.target === g.by) return "자기 자신은 고를 수 없습니다.";
  if (!players.find((p) => p.id === g.target)?.alive) return "탈락한 사람은 고를 수 없습니다.";
  if (eliminations.some((e) => e.by === g.by && e.player === g.target))
    return "내 추측으로 탈락시킨 사람은 다시 고를 수 없습니다.";
  if (g.manitto === g.maniac) return "마니또 대상과 마니악 대상은 달라야 합니다.";
  if (g.manitto === g.target || g.maniac === g.target)
    return "피추측자 본인은 역할 대상이 될 수 없습니다.";
  return null;
}

// 3단계(추측 판정, 추측 점수, 탈락 역할 점수) → 4단계(부활, 최종 순위)
export function resolveGuesses(
  players: Player[],
  eliminations: Elimination[],
  round: number,
  ranking: string[],
  guessOrder: string[],
  guesses: Guess[],
  opts = defaults(round),
) {
  const m = opts.mult;
  const ps = players.map((p) => ({ ...p }));
  const byId = new Map(ps.map((p) => [p.id, p]));
  const elims = [...eliminations];
  const logs: Log[] = [];
  const log = (step: number, text: string) => logs.push({ round, step, text });
  const name = (id: string) => byId.get(id)?.name ?? id;

  const aliveAtStart = new Set(ps.filter((p) => p.alive).map((p) => p.id));
  const elimKey = (id: string) => {
    const e = elims.filter((x) => x.player === id).at(-1);
    return e ? e.round * 1000 + e.seq : 0;
  };
  const correct = (g: Guess) => {
    const t = byId.get(g.target)!;
    return t.manitto === g.manitto && t.maniac === g.maniac;
  };
  const valid = guesses.filter((g) => !guessError(players, eliminations, g));
  for (const g of guesses)
    if (!valid.includes(g)) log(3, `${name(g.by)}의 추측은 제출 조건 위반으로 무효`);

  const isRevival = (g: Guess) =>
    !byId.get(g.by)!.revived && byId.get(g.by)!.maniac === g.target && correct(g);
  const dead = valid.filter((g) => !aliveAtStart.has(g.by));
  const byElim = (a: Guess, b: Guess) => elimKey(a.by) - elimKey(b.by);
  const step1 = dead.filter(isRevival).sort(byElim);
  const step2 = dead.filter((g) => !isRevival(g)).sort(byElim);
  const step3 = guessOrder
    .map((id) => valid.find((g) => g.by === id))
    .filter((g): g is Guess => !!g);

  let seq = elims.filter((e) => e.round === round).length;
  const pending: { id: string; pts: number; reason: string }[] = [];
  const reviveList: string[] = [];
  const eliminatedNow: string[] = [];

  const phases: [number, Guess[], string][] = [
    [1, step1, "탈락자 부활 추측"],
    [2, step2, "탈락자 추측"],
    [3, step3, "생존자 추측"],
  ];
  for (const [step, list, label] of phases) {
    for (const g of list) {
      const by = byId.get(g.by)!;
      const t = byId.get(g.target)!;
      const head = `[${label}] ${by.name} → ${t.name}`;
      if (aliveAtStart.has(by.id) && !by.alive) {
        log(3, `${head}: 무효 (제출자가 앞 차례에서 탈락)`);
        continue;
      }
      if (!t.alive) {
        log(3, `${head}: 이미 탈락한 사람이라 효과 없음`);
        continue;
      }
      if (!correct(g)) {
        log(3, `${head}: 오답`);
        continue;
      }
      t.alive = false;
      t.score = 0;
      elims.push({ player: t.id, round, seq: ++seq, by: by.id });
      eliminatedNow.push(t.id);
      log(3, `${head}: 정답 → ${t.name} 탈락`);
      if (by.alive) pending.push({ id: by.id, pts: 8, reason: `${t.name} 추측 정답` });
      const mn = maniacOf(ps, t.id);
      if (mn?.alive) pending.push({ id: mn.id, pts: 10, reason: `마니악 대상 ${t.name} 탈락` });
      const mt = manittoOf(ps, t.id);
      if (mt?.alive) pending.push({ id: mt.id, pts: -5, reason: `마니또 대상 ${t.name} 탈락` });
      if (step === 1 && round < opts.last) reviveList.push(by.id);
    }
  }

  for (const it of pending) {
    const p = byId.get(it.id)!;
    if (!p.alive) {
      log(3, `${p.name} ${signed(it.pts * m)} (${it.reason}) → 본인 탈락으로 무효`);
      continue;
    }
    p.score += it.pts * m;
    log(3, `${p.name} ${signed(it.pts * m)} (${it.reason})`);
  }

  const s3 = sortStandings(ps, ranking);
  let base = 0;
  if (s3.length >= 3) base = byId.get(s3[2])!.score;
  else if (s3.length) base = byId.get(s3[s3.length - 1])!.score;
  for (const id of reviveList) {
    const p = byId.get(id)!;
    p.alive = true;
    p.revived = true;
    p.score = base;
    log(4, `${p.name} 부활 (부활 점수 ${base})`);
  }

  const standings = sortStandings(ps, ranking, reviveList);
  const over = standings.length <= 1 || round >= opts.last;
  const winner = over && standings.length ? standings[0] : null;
  const prizeSplit = winner ? !!manittoOf(ps, winner)?.alive : false;
  const scores = Object.fromEntries(standings.map((id) => [id, byId.get(id)!.score]));
  if (over)
    log(4, winner ? `게임 종료: 우승 ${name(winner)}${prizeSplit ? " (마니또와 상품 반반)" : ""}` : "게임 종료: 생존자 0명, 우승자 없음");

  const result: RoundResult = {
    round,
    standings,
    scores,
    eliminated: eliminatedNow,
    revived: reviveList,
    over,
    winner,
    prizeSplit,
  };
  return { players: ps, eliminations: elims, logs, result };
}

// 마니또 모드가 아닐 때: 추측·탈락 없이 누적 점수로 라운드 결과
export function plainResult(players: Player[], round: number, ranking: string[], last: number): RoundResult {
  const standings = sortStandings(players, ranking);
  const over = round >= last;
  return {
    round,
    standings,
    scores: Object.fromEntries(standings.map((id) => [id, players.find((p) => p.id === id)!.score])),
    eliminated: [],
    revived: [],
    over,
    winner: over ? (standings[0] ?? null) : null,
    prizeSplit: false,
  };
}

export function rolesErrors(players: Player[]): string[] {
  const errs: string[] = [];
  const ids = new Set(players.map((p) => p.id));
  for (const p of players) {
    if (!p.manitto || !p.maniac || !ids.has(p.manitto) || !ids.has(p.maniac))
      errs.push(`${p.name}: 마니또·마니악 대상을 모두 정해야 합니다.`);
    else if (p.manitto === p.id || p.maniac === p.id) errs.push(`${p.name}: 자기 이름을 뽑았습니다.`);
    else if (p.manitto === p.maniac) errs.push(`${p.name}: 마니또 대상과 마니악 대상이 같습니다.`);
  }
  for (const key of ["manitto", "maniac"] as const) {
    const label = key === "manitto" ? "마니또" : "마니악";
    const counts = new Map<string, number>();
    for (const p of players) if (p[key]) counts.set(p[key]!, (counts.get(p[key]!) ?? 0) + 1);
    for (const p of players) {
      const c = counts.get(p.id) ?? 0;
      if (c !== 1) errs.push(`${p.name}의 ${label}가 ${c}명입니다 (정확히 1명이어야 함).`);
    }
  }
  return errs;
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function randomRoles(ids: string[]): Record<string, { manitto: string; maniac: string }> {
  for (;;) {
    const a = shuffle(ids);
    const b = shuffle(ids);
    if (ids.every((id, i) => a[i] !== id && b[i] !== id && a[i] !== b[i]))
      return Object.fromEntries(ids.map((id, i) => [id, { manitto: a[i], maniac: b[i] }]));
  }
}
