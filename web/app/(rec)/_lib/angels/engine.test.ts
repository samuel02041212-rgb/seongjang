import assert from "node:assert/strict";
import { test } from "node:test";

import {
  applyRanking,
  gamePoints,
  guessError,
  randomRoles,
  resolveGuesses,
  rolesErrors,
  type Elimination,
  type Player,
} from "./engine";

// pk의 마니또 대상 = p(k+1), 마니악 대상 = p(k+2)
// → pk의 마니또 = p(k-1), pk의 마니악 = p(k-2)
function mk(n: number, scores: Record<string, number> = {}, dead: string[] = []): Player[] {
  return Array.from({ length: n }, (_, k) => ({
    id: `p${k}`,
    name: `p${k}`,
    manitto: `p${(k + 1) % n}`,
    maniac: `p${(k + 2) % n}`,
    alive: !dead.includes(`p${k}`),
    revived: false,
    score: scores[`p${k}`] ?? 0,
    token: null,
  }));
}
const right = (n: number, by: string, target: string) => {
  const k = Number(target.slice(1));
  return { by, target, manitto: `p${(k + 1) % n}`, maniac: `p${(k + 2) % n}` };
};
const ids = (n: number) => Array.from({ length: n }, (_, k) => `p${k}`);
const scoreMap = (ps: Player[]) =>
  Object.fromEntries(ps.filter((p) => p.alive).map((p) => [p.id, p.score]));

test("게임 순위 점수", () => {
  assert.deepEqual(gamePoints(2), [10, 7]);
  assert.deepEqual(gamePoints(3), [10, 7, 5]);
  assert.deepEqual(gamePoints(4), [10, 7, 5, 0]);
  assert.deepEqual(gamePoints(6), [10, 7, 5, 2, 2, 0]);
});

test("1·2단계: 게임 등수 역할 점수와 누적 순위 역할 점수", () => {
  const r = applyRanking(mk(10), 1, ids(10));
  assert.deepEqual(scoreMap(r.players), {
    p0: 10, p1: 7, p2: 5, p3: 2, p4: 2, p5: 2, p6: 5, p7: 5, p8: -6, p9: 8,
  });
  assert.deepEqual(r.guessOrder, ["p0", "p9", "p1", "p2", "p6", "p7", "p3", "p4", "p5", "p8"]);
});

test("중복 적용: 게임 1등이면서 누적 1위면 마니또 +8", () => {
  const r = applyRanking(mk(5), 1, ids(5));
  // p0 게임 1등·누적 1위 → 마니또 p4: 꼴찌 0 + 5 + 3 = 8 (p4는 꼴찌가 아니게 됨)
  assert.equal(r.players.find((p) => p.id === "p4")!.score, 0 + 5 + 3 - 0);
});

test("역할 점수 받을 사람이 탈락자면 반영 안 함", () => {
  const r = applyRanking(mk(10, {}, ["p9"]), 1, ids(9));
  assert.equal(r.players.find((p) => p.id === "p9")!.score, 0);
});

test("생존자가 자기 마니악 대상을 맞히면 +18, 대상의 마니또 -5", () => {
  const r = resolveGuesses(mk(10), [], 1, ids(10), ids(10), [right(10, "p0", "p2")]);
  const s = scoreMap(r.players);
  assert.equal(s.p0, 18);
  assert.equal(s.p1, -5);
  assert.equal(s.p2, undefined);
  assert.deepEqual(r.result.eliminated, ["p2"]);
});

test("룰북 예시: 앞 차례가 먼저 맞히면 뒤는 점수 없음, 탈락자의 추측은 무효", () => {
  const r = resolveGuesses(mk(10), [], 1, ids(10), ids(10), [
    right(10, "p1", "p4"),
    right(10, "p2", "p4"),
    right(10, "p0", "p3"),
    right(10, "p3", "p6"),
  ]);
  const s = scoreMap(r.players);
  assert.equal(s.p0, 8);
  assert.equal(s.p1, 8 + 10);
  assert.equal(s.p2, -5 + 10);
  assert.equal(s.p6, 0);
  assert.deepEqual(r.result.eliminated, ["p3", "p4"]);
});

test("앞에서 맞힌 사람이 뒤에서 탈락: 탈락은 유지, 점수는 무효", () => {
  const r = resolveGuesses(mk(10), [], 1, ids(10), ids(10), [
    right(10, "p0", "p5"),
    right(10, "p1", "p0"),
  ]);
  const s = scoreMap(r.players);
  assert.equal(s.p0, undefined);
  assert.equal(s.p5, undefined);
  assert.equal(s.p3, 10);
  assert.equal(s.p4, -5);
  assert.equal(s.p1, 8);
  assert.equal(s.p8, 10);
  assert.equal(s.p9, -5);
  assert.deepEqual(
    r.eliminations.map((e) => [e.player, e.seq, e.by]),
    [["p5", 1, "p0"], ["p0", 2, "p1"]],
  );
});

test("부활: 대상 탈락, 대상의 마니또 -5, 부활자는 +10 없음, 부활 점수는 3등 점수", () => {
  const elims: Elimination[] = [{ player: "p5", round: 1, seq: 1, by: "p9" }];
  const alive = ids(10).filter((id) => id !== "p5");
  const r = resolveGuesses(
    mk(10, { p0: 30, p1: 20, p2: 15, p3: 15 }, ["p5"]),
    elims,
    2,
    alive,
    alive,
    [right(10, "p5", "p7"), right(10, "p6", "p7")],
  );
  const s = scoreMap(r.players);
  assert.equal(s.p7, undefined);
  assert.equal(s.p6, -5);
  assert.equal(s.p5, 15);
  assert.deepEqual(r.result.revived, ["p5"]);
  assert.deepEqual(r.result.standings.slice(0, 5), ["p0", "p1", "p2", "p3", "p5"]);
  assert.equal(r.players.find((p) => p.id === "p5")!.revived, true);
});

test("탈락자가 마니악 대상이 아닌 사람을 맞힘: 대상만 탈락", () => {
  const alive = ids(10).filter((id) => id !== "p5");
  const r = resolveGuesses(mk(10, {}, ["p5"]), [{ player: "p5", round: 1, seq: 1, by: "p9" }], 2, alive, alive, [
    right(10, "p5", "p0"),
  ]);
  const s = scoreMap(r.players);
  assert.equal(s.p0, undefined);
  assert.equal(s.p5, undefined);
  assert.equal(s.p8, 10);
  assert.equal(s.p9, -5);
  assert.deepEqual(r.result.revived, []);
});

test("부활자 2명: 탈락 순서대로 동점자 뒤", () => {
  const elims: Elimination[] = [
    { player: "p4", round: 1, seq: 1, by: "p0" },
    { player: "p5", round: 1, seq: 2, by: "p0" },
  ];
  const alive = ids(10).filter((id) => id !== "p4" && id !== "p5");
  const r = resolveGuesses(mk(10, {}, ["p4", "p5"]), elims, 2, alive, alive, [
    right(10, "p5", "p7"),
    right(10, "p4", "p6"),
  ]);
  assert.deepEqual(r.result.revived, ["p4", "p5"]);
  assert.deepEqual(r.result.standings.slice(-2), ["p4", "p5"]);
  assert.deepEqual(
    r.eliminations.slice(2).map((e) => [e.player, e.round, e.seq]),
    [["p6", 2, 1], ["p7", 2, 2]],
  );
});

test("부활 점수 기준: 생존자 1~2명이면 꼴찌, 0명이면 0", () => {
  // 생존자 p0, p1만. p2(마니악 대상 p0)가 부활 추측 → p0 탈락, p2 부활, 기준은 p1 점수
  const r = resolveGuesses(mk(4, { p1: 12 }, ["p2", "p3"]), [
    { player: "p2", round: 1, seq: 1, by: "p0" },
    { player: "p3", round: 1, seq: 2, by: "p0" },
  ], 2, ["p0", "p1"], ["p0", "p1"], [right(4, "p2", "p0"), right(4, "p1", "p0")]);
  assert.deepEqual(r.result.standings, ["p1", "p2"]);
  assert.equal(r.result.scores.p2, 12);
  assert.equal(r.result.over, false);
});

test("2명이 서로 맞히면 앞 차례만 유효 → 1명 남아 즉시 우승", () => {
  const r = resolveGuesses(mk(4, {}, ["p2", "p3"]), [
    { player: "p2", round: 1, seq: 1, by: "p0" },
    { player: "p3", round: 1, seq: 2, by: "p0" },
  ], 2, ["p0", "p1"], ["p0", "p1"], [right(4, "p0", "p1"), right(4, "p1", "p0")]);
  assert.deepEqual(r.result.standings, ["p0"]);
  assert.equal(r.result.over, true);
  assert.equal(r.result.winner, "p0");
  assert.equal(r.result.prizeSplit, false);
});

test("5라운드: 점수 2배", () => {
  const r = applyRanking(mk(3), 5, ids(3));
  assert.deepEqual(scoreMap(r.players), { p0: 26, p1: -2, p2: 32 });
  const g = resolveGuesses(mk(10), [], 5, ids(10), ids(10), [right(10, "p0", "p2")]);
  assert.equal(scoreMap(g.players).p0, 36);
  assert.equal(scoreMap(g.players).p1, -10);
});

test("5라운드: 부활 없음, 생존자 0명이면 우승자 없음", () => {
  const r = resolveGuesses(mk(4, {}, ["p2", "p3"]), [
    { player: "p2", round: 1, seq: 1, by: "p0" },
    { player: "p3", round: 1, seq: 2, by: "p0" },
  ], 5, ["p0", "p1"], ["p0", "p1"], [right(4, "p2", "p0"), right(4, "p3", "p1")]);
  assert.deepEqual(r.result.revived, []);
  assert.deepEqual(r.result.standings, []);
  assert.equal(r.result.over, true);
  assert.equal(r.result.winner, null);
});

test("5라운드 종료: 1위 우승, 마니또 생존 시 상품 반반", () => {
  const r = resolveGuesses(mk(10, { p3: 50 }), [], 5, ids(10), ids(10), []);
  assert.equal(r.result.winner, "p3");
  assert.equal(r.result.prizeSplit, true);
});

test("추측 제출 조건", () => {
  const ps = mk(10, {}, ["p5"]);
  const elims: Elimination[] = [{ player: "p7", round: 1, seq: 1, by: "p0" }];
  const g = { by: "p0", target: "p1", manitto: "p2", maniac: "p3" };
  assert.equal(guessError(ps, elims, g), null);
  assert.ok(guessError(ps, elims, { ...g, target: "p0" }));
  assert.ok(guessError(ps, elims, { ...g, target: "p5" }));
  assert.ok(guessError(ps, elims, { ...g, manitto: "p3" }));
  assert.ok(guessError(ps, elims, { ...g, maniac: "p1" }));
  assert.equal(guessError(ps, elims, { ...g, maniac: "p5" }), null);
  ps[7].alive = true;
  assert.ok(guessError(ps, elims, { ...g, target: "p7", manitto: "p8", maniac: "p9" }));
  assert.equal(guessError(ps, elims, { ...g, by: "p1", target: "p7", manitto: "p8", maniac: "p9" }), null);
});

test("역할 배정 검사와 랜덤 배정", () => {
  assert.deepEqual(rolesErrors(mk(10)), []);
  const bad = mk(10);
  bad[0].manitto = "p0";
  assert.ok(rolesErrors(bad).length > 0);
  const dup = mk(10);
  dup[0].maniac = dup[0].manitto;
  assert.ok(rolesErrors(dup).length > 0);
  for (let i = 0; i < 20; i++) {
    const ps = mk(11);
    const roles = randomRoles(ids(11));
    for (const p of ps) Object.assign(p, roles[p.id]);
    assert.deepEqual(rolesErrors(ps), []);
  }
});
