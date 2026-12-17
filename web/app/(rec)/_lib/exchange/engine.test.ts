import assert from "node:assert/strict";
import { test } from "node:test";

import { STEPS, buyCost, maxBuy, priceLimits, pricePath, roundTick, sellProceeds, tickSize } from "./engine";
import { adminAction, buyInfo, joinAction, newGame, order, playerView, screenView, tickAt, type GameState } from "./game";
import { SCENARIO, SCENARIOS } from "./scenario";

test("호가 단위와 상·하한가", () => {
  assert.equal(tickSize(1_999), 1);
  assert.equal(tickSize(19_840), 10);
  assert.equal(tickSize(72_400), 100);
  assert.equal(tickSize(384_500), 500);
  assert.equal(roundTick(72_449), 72_400);
  assert.deepEqual(priceLimits(10_000), { up: 13_000, down: 7_000 });
  assert.deepEqual(priceLimits(3_215), { up: 4_175, down: 2_255 });
});

test("수수료·세금, 최대 매수 수량", () => {
  assert.equal(buyCost(72_400, 10), 724_108);
  assert.equal(sellProceeds(72_400, 10), 722_552);
  const q = maxBuy(1_000_000, 72_400);
  assert.ok(buyCost(72_400, q) <= 1_000_000 && buyCost(72_400, q + 1) > 1_000_000);
});

test("시세 경로: 같은 seed는 같은 경로, 호가 단위·가격 제한 안, 종가는 목표 등락률", () => {
  const a = pricePath("x", 72_400, 9.5, 0.006);
  assert.deepEqual(a, pricePath("x", 72_400, 9.5, 0.006));
  assert.equal(a.length, STEPS + 1);
  assert.equal(a[0], 72_400);
  const { up, down } = priceLimits(72_400);
  for (const p of a) assert.ok(p % tickSize(p) === 0 && p <= up && p >= down);
  assert.equal(a[STEPS], roundTick(72_400 * 1.095));
  const b = pricePath("x", 72_400, 0, 0.006, [{ tick: 20, pct: -20 }]);
  assert.equal(b[STEPS], roundTick(72_400 * 0.8));
  assert.ok(b[20] < b[19]);
});

const T = 3_000; // 180초 장이면 1틱 3초

function game() {
  const s = newGame("g", "테스트");
  joinAction(s, "가", "t1");
  joinAction(s, "나", "t2");
  return s;
}
const id = (s: GameState, name: string) => s.players.find((p) => p.name === name)!.id;

test("입장: 같은 이름은 같은 기기만, 진행 버튼은 보고 있던 단계일 때만", () => {
  const s = game();
  assert.ok(joinAction(s, "가", "다른기기").error);
  assert.equal(joinAction(s, "가", "t1").id, id(s, "가"));
  assert.ok(adminAction(s, { type: "next", from: "pre" }, 0));
  assert.equal(adminAction(s, { type: "next", from: "lobby" }, 0), null);
  assert.equal(s.phase, "pre");
});

test("주문: 장중에만, 현재가 체결, 평균단가·현금 계산", () => {
  const s = game();
  const a = id(s, "가");
  adminAction(s, { type: "next", from: "lobby" }, 0);
  assert.ok(order(s, a, "nuri", "buy", 1, 0)); // 장 전
  adminAction(s, { type: "next", from: "pre" }, 0);
  const p = s.players[0];
  assert.equal(order(s, a, "nuri", "buy", 10, 0), null); // 0틱 = 전일 종가
  assert.equal(p.cash, 10_000_000 - buyCost(72_400, 10));
  assert.deepEqual(p.holdings.nuri, { qty: 10, cost: buyCost(72_400, 10) });
  assert.ok(order(s, a, "nuri", "sell", 11, T));
  assert.ok(order(s, a, "nuri", "buy", 1_000, T)); // 현금 부족
  const price = playerView(s, a, 10 * T)!.prices.nuri;
  assert.equal(order(s, a, "nuri", "sell", 4, 10 * T), null);
  assert.equal(p.holdings.nuri.qty, 6);
  assert.equal(p.holdings.nuri.cost, Math.round((buyCost(72_400, 10) * 6) / 10));
  assert.equal(p.cash, 10_000_000 - buyCost(72_400, 10) + sellProceeds(price, 4));
  assert.ok(order(s, a, "nuri", "buy", 1, STEPS * T)); // 시간 끝
  assert.equal(tickAt(s, 999 * T), STEPS);
});

test("6일 전체: 종가는 시나리오 등락률(+속보)대로, 배당은 세후 입금", () => {
  const s = game();
  const a = id(s, "가");
  adminAction(s, { type: "next", from: "lobby" }, 0);
  for (let d = 1; d <= 6; d++) {
    adminAction(s, { type: "next", from: "pre" }, 0);
    if (d === 4) order(s, a, "hankki", "buy", 10, 0);
    const cash = s.players[0].cash;
    adminAction(s, { type: "next", from: "open" }, 0);
    for (const st of SCENARIO.stocks) {
      const day = SCENARIO.days[d - 1];
      const prev = s.closes[st.id][d - 1];
      const shock = day.breaking.filter((b) => b.stock === st.id).reduce((x, b) => x * (1 + b.pct / 100), 1);
      const { up, down } = priceLimits(prev);
      const want = Math.min(up, Math.max(down, roundTick(prev * (1 + (day.moves[st.id] ?? 0) / 100) * shock)));
      assert.ok(Math.abs(s.closes[st.id][d] - want) <= tickSize(want), `${d}일 ${st.name} ${s.closes[st.id][d]} ≠ ${want}`);
    }
    if (d === 4) assert.equal(s.players[0].cash, cash + 15_000 - Math.floor(15_000 * 0.154));
    adminAction(s, { type: "next", from: "closed" }, 0);
  }
  assert.equal(s.phase, "ended");
});

test("시나리오 5개: 형식이 맞고, 진행자가 골라서 끝까지 돌아간다", () => {
  assert.equal(SCENARIOS.length, 5);
  const names = SCENARIOS.flatMap((sc) => sc.stocks.map((st) => st.name));
  assert.equal(new Set(names).size, 50); // 시나리오마다 종목이 전부 다르다
  assert.equal(new Set(SCENARIOS.flatMap((sc) => sc.stocks.map((st) => st.sector))).size, 50); // 업종도 전부 다르다
  for (const [n, sc] of SCENARIOS.entries()) {
    const ids = sc.stocks.map((st) => st.id);
    assert.ok(sc.title && sc.summary);
    assert.equal(sc.days.length, 6, sc.title);
    for (const [i, d] of sc.days.entries()) {
      const where: string = `${sc.title} ${i + 1}일`;
      assert.deepEqual(Object.keys(d.moves).sort(), [...ids].sort(), where);
      assert.equal(d.news.length, 3, where);
      assert.equal(d.rumors.length, 4, where);
      assert.ok(d.rumors.some((r) => r.real) && d.rumors.some((r) => !r.real), where);
      assert.ok(d.recap && (i === 0 || d.disclosure), where);
      for (const b of d.breaking) assert.ok(ids.includes(b.stock) && b.tick >= 0 && b.tick < STEPS, where);
      for (const id of ids) {
        const shock = d.breaking.filter((b) => b.stock === id).reduce((x, b) => x * (1 + b.pct / 100), 1);
        const pct = ((1 + d.moves[id] / 100) * shock - 1) * 100;
        assert.ok(Math.abs(pct) < 30, `${where} ${id} ${pct}`); // 상·하한가에 안 걸리게
      }
    }
    assert.equal(sc.days.filter((d) => d.dividends).length, 1, sc.title);

    const s = game();
    assert.equal(adminAction(s, { type: "scenario", index: n }, 0), null);
    assert.equal(s.scenario.title, sc.title);
    adminAction(s, { type: "next", from: "lobby" }, 0);
    for (let d = 1; d <= 6; d++) for (const from of ["pre", "open", "closed"]) adminAction(s, { type: "next", from }, 0);
    assert.equal(s.phase, "ended", sc.title);
  }
});

test("VI: 10% 이상 속보 뒤 3틱 거래 정지", () => {
  const s = game();
  const a = id(s, "가");
  adminAction(s, { type: "next", from: "lobby" }, 0);
  adminAction(s, { type: "next", from: "pre" }, 0);
  assert.equal(adminAction(s, { type: "breaking", stock: "pixel", pct: -15, text: "급락" }, 5 * T), null);
  assert.ok(order(s, a, "pixel", "buy", 1, 6 * T));
  assert.equal(order(s, a, "pixel", "buy", 1, 8 * T), null);
  assert.equal(screenView(s, 5 * T).flashes[0], "급락");
  // 관리자 속보는 종가에도 반영
  adminAction(s, { type: "next", from: "open" }, 0);
  assert.equal(s.closes.pixel[1], roundTick(28_900 * 1.005 * 0.85));
});

test("정보 상점: 선착순·하루 제한·쿠폰, 내부자 정보는 실제 내일 등락률", () => {
  const s = game();
  const [a, b] = [id(s, "가"), id(s, "나")];
  assert.ok(buyInfo(s, a, "rumor", "", 0)); // 입장 단계
  adminAction(s, { type: "next", from: "lobby" }, 0);
  assert.ok(buyInfo(s, a, "chart", "nuri", 0)); // 장 전엔 차트 없음
  assert.equal(buyInfo(s, a, "insider", "pixel", 0), null);
  assert.ok(buyInfo(s, b, "insider", "pixel", 0)); // 1명 한정
  adminAction(s, { type: "coupon", id: b }, 0);
  assert.equal(buyInfo(s, b, "insider", "nuri", 0), null); // 쿠폰은 한정 무시, 무료
  assert.equal(s.players[1].cash, 10_000_000);
  assert.equal(buyInfo(s, a, "report", "nuri", 0), null);
  assert.ok(buyInfo(s, a, "report", "nuri", 0));
  assert.equal(buyInfo(s, a, "report", "bada", 0), null);
  assert.ok(buyInfo(s, a, "report", "pixel", 0));
  for (let i = 0; i < 4; i++) assert.equal(buyInfo(s, a, "rumor", "", 0), null);
  assert.ok(buyInfo(s, a, "rumor", "", 0)); // 4개 다 삼
  assert.equal(new Set(s.players[0].infos.filter((i) => i.item === "rumor").map((i) => i.text)).size, 4);
  assert.equal(s.players[0].cash, 10_000_000 - 1_000_000 - 400_000 - 200_000);

  const tip = s.players[0].infos.find((i) => i.item === "insider")!.text;
  adminAction(s, { type: "next", from: "pre" }, 0);
  adminAction(s, { type: "next", from: "open" }, 0);
  adminAction(s, { type: "next", from: "closed" }, 0);
  adminAction(s, { type: "next", from: "pre" }, 0);
  adminAction(s, { type: "next", from: "open" }, 0);
  const real = ((s.closes.pixel[2] - s.closes.pixel[1]) / s.closes.pixel[1]) * 100;
  assert.ok(tip.includes(`${real > 0 ? "+" : ""}${(Math.round(real * 10) / 10).toFixed(1)}%`), tip);
});

test("되돌리기: 장 마감 전으로", () => {
  const s = game();
  adminAction(s, { type: "next", from: "lobby" }, 0);
  adminAction(s, { type: "next", from: "pre" }, 0);
  order(s, id(s, "가"), "nuri", "buy", 1, 0);
  adminAction(s, { type: "next", from: "open" }, 0);
  assert.equal(adminAction(s, { type: "undo" }, 0), null);
  assert.equal(s.phase, "open");
  assert.equal(s.closes.nuri.length, 1);
  assert.equal(s.players[0].holdings.nuri.qty, 1);
});
