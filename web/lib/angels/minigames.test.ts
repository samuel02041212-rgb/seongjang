import assert from "node:assert/strict";
import { test } from "node:test";

import { closeMini, miniRanking, newMini, openMini, submitMini } from "./minigames";

const ids = ["a", "b", "c", "d"];
const name = (id: string) => id;

test("스톱워치: 오차 적은 순, 한 번만, 미기록은 꼴찌", () => {
  const m = newMini("stopwatch", ids);
  openMini(m);
  assert.equal(submitMini(m, "a", { ms: 7800 }, 1), null);
  assert.ok(submitMini(m, "a", { ms: 7770 }, 2));
  submitMini(m, "b", { ms: 7740 }, 3); // 오차 30, a와 동점 → 먼저 기록한 a 앞
  submitMini(m, "c", { ms: 7771 }, 4);
  closeMini(m, name);
  assert.deepEqual(miniRanking(m, ids, []), ["c", "a", "b", "d"]);
});

test("풍요와 기근: 구역별 N빵, 소수점 버림", () => {
  const m = newMini("zones", ids);
  openMini(m);
  submitMini(m, "a", { zone: "A" });
  submitMini(m, "b", { zone: "B" });
  submitMini(m, "c", { zone: "B" });
  submitMini(m, "d", { zone: "B" });
  closeMini(m, name);
  assert.deepEqual(m.scores, { a: 100, b: 66, c: 66, d: 66 });
  // 동점은 1번 게임 순위
  assert.deepEqual(miniRanking(m, ids, ["d", "c", "b", "a"]), ["a", "d", "c", "b"]);
});

test("죄수의 딜레마: 팀 → 협력/배신", () => {
  const m = newMini("dilemma", ids);
  openMini(m);
  submitMini(m, "a", { team: "A" });
  submitMini(m, "b", { team: "A" });
  submitMini(m, "c", { team: "B" });
  closeMini(m, name); // d는 인원이 적은 B팀
  assert.deepEqual(m.teams, { a: "A", b: "A", c: "B", d: "B" });
  openMini(m);
  submitMini(m, "a", { act: "betray" });
  submitMini(m, "b", { act: "coop" });
  submitMini(m, "c", { act: "betray" });
  submitMini(m, "d", { act: "betray" });
  closeMini(m, name);
  assert.deepEqual(m.scores, { a: 10, b: 0, c: -3, d: -3 });
  // 다음 판은 팀 고르기부터 다시
  assert.equal(m.stage, "team");
  openMini(m);
  assert.equal(m.step, 1);
  submitMini(m, "a", { team: "B" });
  closeMini(m, name);
  assert.equal(m.teams.a, "B");
  openMini(m);
  assert.equal(m.step, 2);
  closeMini(m, name); // 미제출 = 협력
  assert.deepEqual(m.scores, { a: 15, b: 5, c: 2, d: 2 });
});

test("신의 저울: 축복 +3, 저주 -3, 자기 자신·같은 사람 금지", () => {
  const m = newMini("scale", ids);
  openMini(m);
  assert.ok(submitMini(m, "a", { bless: "a", curse: "b" }));
  assert.ok(submitMini(m, "a", { bless: "b", curse: "b" }));
  submitMini(m, "a", { bless: "b", curse: "c" });
  submitMini(m, "b", { bless: "a", curse: "c" });
  closeMini(m, name);
  assert.deepEqual(m.scores, { a: 13, b: 13, c: 4, d: 10 });
});

test("하이로우: 성공 +베팅, 실패 -베팅, 최고 베팅자 성공 시 +3", () => {
  const m = newMini("hilo", ids);
  m.number = 50;
  openMini(m);
  assert.ok(submitMini(m, "a", { dir: "high", bet: 11 }));
  submitMini(m, "a", { dir: "high", bet: 5 });
  submitMini(m, "b", { dir: "low", bet: 5 });
  submitMini(m, "c", { dir: "high", bet: 2 });
  closeMini(m, name);
  const high = m.number > 50;
  assert.notEqual(m.number, 50);
  assert.equal(m.scores.a, high ? 18 : 5);
  assert.equal(m.scores.b, high ? 5 : 18);
  assert.equal(m.scores.c, high ? 12 : 8);
  assert.equal(m.scores.d, 10);
});
