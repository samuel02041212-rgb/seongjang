import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_CONFIG, configError, gameSlides } from "./config";
import { adminAction, joinAction, newGame, playerView, screenView, type GameState } from "./game";

function game(n: number, config = {}) {
  const s = newGame("g", "테스트");
  for (let i = 0; i < n; i++) joinAction(s, `p${i}`, `token-${i}-xxxxxxxxxxxx`);
  if (Object.keys(config).length) assert.equal(adminAction(s, { type: "setConfig", config }), null);
  return s;
}
const go = (s: GameState, extra = {}) => assert.equal(adminAction(s, { type: "next", from: s.phase, ...extra }), null);
const alive = (s: GameState) => s.players.filter((p) => p.alive).map((p) => p.id);

// 한 라운드를 처음부터 결과 공개까지 (미니게임은 열지 않고 순위만 입력)
function round(s: GameState) {
  go(s); // intro → play
  go(s); // play → rank
  go(s, { ranking: alive(s) });
  if (s.phase === "guess") go(s);
  go(s); // preview → reveal
}

test("구성 검사", () => {
  assert.equal(configError(DEFAULT_CONFIG), null);
  assert.ok(configError({ ...DEFAULT_CONFIG, kinds: ["stopwatch", "hilo"] }));
  assert.ok(configError({ ...DEFAULT_CONFIG, kinds: ["puzzle", "hilo", "puzzle"] }));
  assert.ok(configError({ ...DEFAULT_CONFIG, lastMult: 4 }));
  const s = game(3);
  assert.ok(adminAction(s, { type: "setConfig", config: { kinds: ["hilo"] } }));
  assert.equal(s.config?.kinds.length, 5); // 실패하면 그대로
});

test("마니또 없는 버전: 역할 없이 시작, 추측 없이 결과, 마지막 라운드 배수", () => {
  const s = game(4, { manitto: false, kinds: ["stopwatch", "zones", "hilo"], lastMult: 3 });
  go(s);
  assert.ok(s.players.every((p) => !p.manitto && !p.maniac));
  round(s);
  assert.deepEqual(s.players.map((p) => p.score), [10, 7, 5, 0]);
  assert.deepEqual(s.shownResult?.eliminated, []);
  assert.equal(s.shownResult?.over, false);
  go(s); // 다음 라운드
  round(s);
  go(s);
  assert.equal(screenView(s).mult, 3);
  round(s);
  assert.deepEqual(s.players.map((p) => p.score), [50, 35, 25, 0]); // 10 + 10 + 10×3
  assert.equal(s.shownResult?.over, true);
  assert.equal(s.shownResult?.winner, s.players[0].id);
  go(s);
  assert.equal(s.phase, "ended");
  assert.ok(adminAction(s, { type: "revealEnding" }));
  assert.equal(playerView(s, s.players[0].id)?.manitto, false);
});

test("마니또 버전: 역할 자동 배정, 3라운드면 3라운드에 끝, 추측 타이머 기본값", () => {
  const s = game(5, { kinds: ["stopwatch", "zones", "hilo"], guessMinutes: 2 });
  go(s);
  assert.ok(s.players.every((p) => p.manitto && p.maniac));
  go(s);
  assert.equal(s.mini?.kind, "stopwatch");
  assert.equal(s.mini?.target, 7770);
  go(s);
  go(s, { ranking: alive(s) });
  assert.equal(s.phase, "guess");
  assert.ok(s.guessDeadline && s.guessDeadline > Date.now() + 100_000);
  go(s);
  go(s);
  go(s);
  round(s);
  go(s);
  round(s);
  assert.equal(s.shownResult?.over, true);
});

test("역할 직접 배정이면 비어 있을 때 시작 못 함", () => {
  const s = game(3, { autoRoles: false });
  assert.ok(adminAction(s, { type: "next", from: "lobby" }));
});

test("룰 슬라이드: 구성에 맞춰 개수가 바뀌고 입장 단계에서만", () => {
  assert.equal(gameSlides(DEFAULT_CONFIG).length, 5);
  assert.equal(gameSlides({ ...DEFAULT_CONFIG, manitto: false }).length, 2);
  const s = game(3);
  assert.equal(adminAction(s, { type: "slide", index: 2 }), null);
  assert.equal(screenView(s).slide?.title, "마니또 · 마니악");
  adminAction(s, { type: "setConfig", config: { manitto: false } });
  assert.equal(screenView(s).slide, null);
  go(s);
  assert.ok(adminAction(s, { type: "slide", index: 0 }));
  assert.ok(screenView(s).rules?.length); // 라운드 설명은 자동
});

test("예전 게임(구성 없음)은 기본 구성으로 동작", () => {
  const s = game(3);
  delete s.config;
  go(s);
  round(s);
  assert.equal(screenView(s).rounds, 5);
});
