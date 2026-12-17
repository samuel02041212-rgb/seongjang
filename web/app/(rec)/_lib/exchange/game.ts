// 장 진행 상태 머신, 주문, 정보 상점, 화면별 데이터. DB와 분리된 순수 함수 (now는 밖에서 받는다).
import {
  SEED_MONEY,
  STEPS,
  buyCost,
  halted,
  maxBuy,
  pctChange,
  priceLimits,
  pricePath,
  rng,
  sellProceeds,
  type Shock,
} from "./engine";
import { SCENARIO, SCENARIOS, type Breaking, type Scenario } from "./scenario";

export type Phase = "lobby" | "pre" | "open" | "closed" | "ended";

export const PHASE_LABEL: Record<Phase, string> = {
  lobby: "입장",
  pre: "장 전 (뉴스·정보 상점)",
  open: "장 열림",
  closed: "장 마감",
  ended: "게임 종료",
};

export type Item = "rumor" | "report" | "chart" | "disclosure" | "insider";

export const SHOP: Record<Item, { label: string; price: number; desc: string; stock?: boolean }> = {
  rumor: { label: "증권가 찌라시", price: 50_000, desc: "랜덤 루머 하나. 진짜일 수도, 가짜일 수도 (50%)" },
  report: { label: "애널리스트 리포트", price: 200_000, desc: "고른 종목의 오늘 투자의견 (정확도 75%, 하루 2개)", stock: true },
  chart: { label: "차트 분석", price: 100_000, desc: "고른 종목의 앞으로 1분 방향 (정확도 85%, 장중에만)", stock: true },
  disclosure: { label: "내일 공시 미리보기", price: 500_000, desc: "내일 나올 공시 내용 (100%, 하루 선착순 3명)" },
  insider: { label: "내부자 정보", price: 1_000_000, desc: "고른 종목의 내일 종가 등락률 (100%, 하루 선착순 1명)", stock: true },
};
const DAILY_CAP: Partial<Record<Item, number>> = { disclosure: 3, insider: 1 };
const REPORTS_PER_DAY = 2;
const DIVIDEND_TAX = 0.154;

type Holding = { qty: number; cost: number };
export type Info = { day: number; item: Item | "dividend" | "coupon"; title: string; text: string };
export type Player = {
  id: string;
  name: string;
  token: string | null;
  cash: number;
  holdings: Record<string, Holding>;
  infos: Info[];
  coupons: number; // 내부자 정보 무료 쿠폰
};
export type Trade = { at: number; day: number; player: string; stock: string; side: "buy" | "sell"; qty: number; price: number };

export type GameState = {
  id: string;
  title: string;
  testMode: boolean;
  seed: string;
  phase: Phase;
  players: Player[];
  day: number; // 1부터
  marketMs: number;
  openedAt: number | null;
  closes: Record<string, number[]>; // [0]=시작가, [d]=d일 종가
  extra: Record<string, Breaking[]>; // 관리자가 장중에 터뜨린 속보 (일차별)
  sold: Record<string, number>; // `${day}:${item}` 선착순 판매 수
  trades: Trade[];
  scenario: Scenario;
  history: string[];
};

const rid = () => Math.random().toString(36).slice(2, 10);

export function newGame(id: string, title: string, scenario: Scenario = SCENARIO): GameState {
  return {
    id,
    title,
    testMode: false,
    seed: rid(),
    phase: "lobby",
    players: [],
    day: 0,
    marketMs: 180_000,
    openedAt: null,
    closes: Object.fromEntries(scenario.stocks.map((st) => [st.id, [st.price]])),
    extra: {},
    sold: {},
    trades: [],
    scenario,
    history: [],
  };
}

const totalDays = (s: GameState) => s.scenario.days.length;
const stockOf = (s: GameState, id: string) => s.scenario.stocks.find((st) => st.id === id);
const byName = (s: GameState, name: string) =>
  s.players.find((p) => p.name.replace(/\s/g, "") === name.replace(/\s/g, ""));

function shocksOf(s: GameState, day: number, stock: string): (Shock & { text: string })[] {
  const d = s.scenario.days[day - 1];
  return [...(d?.breaking ?? []), ...(s.extra[day] ?? [])].filter((b) => b.stock === stock);
}

// day일의 시세 경로. prev를 주면 그 가격에서 시작 (내일 계산용)
function pathOf(s: GameState, day: number, stock: string, prev?: number) {
  const st = stockOf(s, stock)!;
  const base = prev ?? s.closes[stock][day - 1];
  const move = s.scenario.days[day - 1]?.moves[stock] ?? 0;
  return pricePath(`${s.seed}:${day}:${stock}`, base, move, st.vol, shocksOf(s, day, stock));
}

export function tickAt(s: GameState, now: number) {
  if (s.phase === "open" && s.openedAt != null) return Math.min(STEPS, Math.floor((now - s.openedAt) / (s.marketMs / STEPS)));
  return s.phase === "closed" || s.phase === "ended" ? STEPS : 0;
}

export function pricesAt(s: GameState, now: number): Record<string, number> {
  const t = tickAt(s, now);
  return Object.fromEntries(
    s.scenario.stocks.map((st) => {
      const c = s.closes[st.id];
      if (s.phase === "open") return [st.id, pathOf(s, s.day, st.id)[t]];
      if (s.phase === "closed" || s.phase === "ended") return [st.id, c[s.day]];
      return [st.id, c[Math.max(0, s.day - 1)]];
    }),
  );
}

export function totalOf(p: Player, prices: Record<string, number>) {
  return p.cash + Object.entries(p.holdings).reduce((a, [id, h]) => a + h.qty * (prices[id] ?? 0), 0);
}

// ---------- 주문 ----------

export function order(s: GameState, pid: string, stock: string, side: "buy" | "sell", qty: number, now: number) {
  const p = s.players.find((x) => x.id === pid);
  if (!p) return "플레이어가 없습니다.";
  if (!stockOf(s, stock)) return "없는 종목입니다.";
  if (s.phase !== "open") return "장이 열려 있지 않습니다.";
  const t = tickAt(s, now);
  if (t >= STEPS) return "장 마감 시간이 지났습니다.";
  if (halted(shocksOf(s, s.day, stock), t)) return "변동성 완화장치(VI) 발동으로 잠시 거래가 멈췄습니다.";
  if (!Number.isInteger(qty) || qty < 1) return "수량은 1주 이상이어야 합니다.";
  const price = pathOf(s, s.day, stock)[t];
  const h = (p.holdings[stock] ??= { qty: 0, cost: 0 });
  if (side === "buy") {
    const cost = buyCost(price, qty);
    if (cost > p.cash) return `현금이 부족합니다. 최대 ${maxBuy(p.cash, price)}주까지 살 수 있습니다.`;
    p.cash -= cost;
    h.qty += qty;
    h.cost += cost;
  } else {
    if (qty > h.qty) return `보유 수량(${h.qty}주)보다 많이 팔 수 없습니다.`;
    p.cash += sellProceeds(price, qty);
    h.cost = Math.round((h.cost * (h.qty - qty)) / h.qty);
    h.qty -= qty;
  }
  if (!h.qty) delete p.holdings[stock];
  s.trades = [...s.trades.slice(-499), { at: now, day: s.day, player: pid, stock, side, qty, price }];
  return null;
}

// ---------- 정보 상점 ----------

const rating = (pct: number) => (pct >= 1 ? "매수" : pct <= -1 ? "매도" : "중립");
const signed = (pct: number) => `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;

export function buyInfo(s: GameState, pid: string, item: Item, stock: string, now: number) {
  const p = s.players.find((x) => x.id === pid);
  const it = SHOP[item];
  if (!p || !it) return "잘못된 요청입니다.";
  if (s.phase !== "pre" && s.phase !== "open") return "정보 상점은 장 전과 장중에만 열립니다.";
  const st = it.stock ? stockOf(s, stock) : undefined;
  if (it.stock && !st) return "종목을 고르세요.";
  const today = p.infos.filter((i) => i.day === s.day && i.item === item);
  const last = s.day >= totalDays(s);
  const key = `${s.day}:${item}`;
  const coupon = item === "insider" && p.coupons > 0;
  // 차트 분석은 같은 틱에 다시 사도 같은 답 (여러 번 사서 다수결 못 하게)
  const r = rng(`${s.seed}:${pid}:${key}:${stock}:${item === "chart" ? tickAt(s, now) : today.length}`);
  let title = it.label;
  let text: string;

  switch (item) {
    case "rumor": {
      const left = s.scenario.days[s.day - 1].rumors.filter((x) => !today.some((i) => i.text === x.text));
      if (!left.length) return "오늘 찌라시는 다 샀습니다.";
      text = left[Math.floor(r() * left.length)].text;
      break;
    }
    case "report": {
      if (today.length >= REPORTS_PER_DAY) return `리포트는 하루 ${REPORTS_PER_DAY}개까지입니다.`;
      if (today.some((i) => i.title.includes(st!.name))) return "오늘 이미 리포트를 산 종목입니다.";
      const path = pathOf(s, s.day, stock);
      const real = rating(pctChange(path[0], path[STEPS]));
      const others = ["매수", "중립", "매도"].filter((x) => x !== real);
      title = `${st!.name} 리포트`;
      text = `투자의견: ${r() < 0.75 ? real : others[Math.floor(r() * 2)]}`;
      break;
    }
    case "chart": {
      if (s.phase !== "open") return "차트 분석은 장중에만 살 수 있습니다.";
      const t = tickAt(s, now);
      const ahead = Math.min(STEPS, t + Math.round(60_000 / (s.marketMs / STEPS)));
      if (t >= STEPS) return "장 마감 시간이 지났습니다.";
      const path = pathOf(s, s.day, stock);
      const up = path[ahead] >= path[t];
      title = `${st!.name} 차트 분석`;
      text = `앞으로 1분 ${(r() < 0.85 ? up : !up) ? "상승" : "하락"} 흐름 예상 (분석 시점 ${path[t].toLocaleString()}원)`;
      break;
    }
    case "disclosure":
    case "insider": {
      if (last) return "마지막 날에는 내일 정보를 팔지 않습니다.";
      if (!coupon && (s.sold[key] ?? 0) >= DAILY_CAP[item]!) return "오늘 물량이 모두 팔렸습니다.";
      if (item === "disclosure") {
        title = `${s.day + 1}일차 공시`;
        text = s.scenario.days[s.day].disclosure || "예정된 공시가 없습니다.";
      } else {
        const close = pathOf(s, s.day, stock)[STEPS];
        const next = pathOf(s, s.day + 1, stock, close)[STEPS];
        title = `${st!.name} 내부자 정보`;
        text = `내일 종가 ${signed(pctChange(close, next))} (오늘 종가 대비)`;
      }
      break;
    }
  }

  if (coupon) p.coupons--;
  else {
    if (p.cash < it.price) return "현금이 부족합니다.";
    p.cash -= it.price;
    if (DAILY_CAP[item]) s.sold[key] = (s.sold[key] ?? 0) + 1;
  }
  p.infos.push({ day: s.day, item, title, text });
  return null;
}

// ---------- 진행 ----------

function snapshot(s: GameState) {
  const { history, ...rest } = s;
  void history;
  s.history = [...s.history.slice(-9), JSON.stringify(rest)];
}

function closeMarket(s: GameState) {
  for (const st of s.scenario.stocks) s.closes[st.id][s.day] = pathOf(s, s.day, st.id)[STEPS];
  const div = s.scenario.days[s.day - 1].dividends ?? {};
  for (const p of s.players)
    for (const [id, per] of Object.entries(div)) {
      const qty = p.holdings[id]?.qty ?? 0;
      if (!qty) continue;
      const gross = qty * per;
      const net = gross - Math.floor(gross * DIVIDEND_TAX);
      p.cash += net;
      p.infos.push({ day: s.day, item: "dividend", title: "배당금 입금", text: `${stockOf(s, id)!.name} ${qty}주 → ${net.toLocaleString()}원` });
    }
}

function next(s: GameState, from: string, now: number) {
  if (from !== s.phase) return "다른 화면에서 이미 진행했습니다. 새로고침하세요.";
  snapshot(s);
  switch (s.phase) {
    case "lobby":
      if (!s.players.length) return "플레이어가 없습니다.";
      s.phase = "pre";
      s.day = 1;
      return null;
    case "pre":
      s.phase = "open";
      s.openedAt = now;
      return null;
    case "open":
      closeMarket(s);
      s.phase = "closed";
      return null;
    case "closed":
      if (s.day >= totalDays(s)) s.phase = "ended";
      else {
        s.day++;
        s.phase = "pre";
        s.openedAt = null;
      }
      return null;
    default:
      return "게임이 끝났습니다.";
  }
}

function addPlayer(s: GameState, name: string, token: string | null): Player | string {
  const n = name.trim();
  if (!n) return "이름을 입력하세요.";
  if (n.length > 12) return "이름은 12자까지입니다.";
  if (byName(s, n)) return "이미 있는 이름입니다.";
  if (s.phase === "ended") return "게임이 끝났습니다.";
  if (s.players.length >= 40) return "인원이 가득 찼습니다.";
  const p: Player = { id: rid(), name: n, token, cash: SEED_MONEY, holdings: {}, infos: [], coupons: 0 };
  s.players.push(p);
  return p;
}

export function joinAction(s: GameState, name: string, token: string): { id?: string; error?: string } {
  const p = byName(s, name.trim());
  if (p) {
    if (p.token && p.token !== token) return { error: "이미 다른 기기에서 접속 중인 이름입니다. 진행자에게 말해 주세요." };
    p.token = token;
    return { id: p.id };
  }
  const r = addPlayer(s, name, token);
  return typeof r === "string" ? { error: r } : { id: r.id };
}

type Action = { type: string; [k: string]: unknown };

// 관리자 동작. 오류 문자열을 돌려주면 저장하지 않는다.
export function adminAction(s: GameState, a: Action, now: number): string | null {
  const str = (k: string) => String(a[k] ?? "");
  const player = s.players.find((p) => p.id === str("id"));
  switch (a.type) {
    case "next":
      return next(s, str("from"), now);
    case "addPlayer": {
      const r = addPlayer(s, str("name"), null);
      return typeof r === "string" ? r : null;
    }
    case "addTestPlayers":
      for (let i = 0, k = 1; i < (Number(a.count) || 10); i++) {
        while (byName(s, `테스트${k}`)) k++;
        if (typeof addPlayer(s, `테스트${k}`, null) === "string") break;
      }
      return null;
    case "renamePlayer": {
      const n = str("name").trim();
      if (!player || !n) return "이름을 확인하세요.";
      if (byName(s, n) && byName(s, n) !== player) return "이미 있는 이름입니다.";
      player.name = n;
      return null;
    }
    case "removePlayer":
      s.players = s.players.filter((p) => p !== player);
      return null;
    case "unbind":
      if (player) player.token = null;
      return null;
    case "toggleTest":
      s.testMode = !s.testMode;
      return null;
    case "marketSec": {
      const sec = Number(a.sec);
      if (s.phase === "open") return "장이 열려 있는 동안에는 바꿀 수 없습니다.";
      if (!(sec >= 30 && sec <= 900)) return "30~900초 사이로 정하세요.";
      s.marketMs = sec * 1000;
      return null;
    }
    case "breaking": {
      if (s.phase !== "open") return "장중에만 속보를 낼 수 있습니다.";
      const pct = Number(a.pct);
      if (!stockOf(s, str("stock")) || !Number.isFinite(pct) || Math.abs(pct) > 30) return "종목과 등락률(±30%)을 확인하세요.";
      const tick = tickAt(s, now);
      if (tick >= STEPS) return "장 마감 시간이 지났습니다.";
      snapshot(s);
      (s.extra[s.day] ??= []).push({ tick, stock: str("stock"), pct, text: str("text").trim() || `[속보] ${stockOf(s, str("stock"))!.name}` });
      return null;
    }
    case "coupon":
      if (!player) return "플레이어가 없습니다.";
      player.coupons += Number(a.count) || 1;
      player.infos.push({ day: s.day, item: "coupon", title: "쿠폰 지급", text: "내부자 정보 무료 쿠폰 1장" });
      return null;
    case "cash": {
      const amt = Math.round(Number(a.amount));
      if (!player || !Number.isFinite(amt)) return "금액을 확인하세요.";
      if (player.cash + amt < 0) return "현금이 마이너스가 됩니다.";
      player.cash += amt;
      return null;
    }
    case "orderFor":
      return order(s, str("id"), str("stock"), str("side") === "sell" ? "sell" : "buy", Number(a.qty), now);
    case "infoFor":
      return buyInfo(s, str("id"), str("item") as Item, str("stock"), now);
    case "scenario": {
      if (s.phase !== "lobby") return "시나리오는 입장 단계에서만 바꿀 수 있습니다.";
      const sc = SCENARIOS[Number(a.index)];
      if (!sc) return "없는 시나리오입니다.";
      Object.assign(s, newGame(s.id, s.title, sc), { players: s.players, testMode: s.testMode });
      return null;
    }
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
      const keep = s.players.map((p) => ({ ...p, cash: SEED_MONEY, holdings: {}, infos: [], coupons: 0 }));
      Object.assign(s, newGame(s.id, s.title, s.scenario), { testMode: s.testMode, players: keep });
      return null;
    }
    case "import": {
      const data = a.state as GameState;
      if (!data || !Array.isArray(data.players) || !data.phase || !data.scenario) return "올바른 백업 파일이 아닙니다.";
      Object.assign(s, { ...newGame(s.id, s.title), ...data, id: s.id, history: [] });
      return null;
    }
    default:
      return "알 수 없는 동작입니다.";
  }
}

// ---------- 화면 데이터 ----------

function market(s: GameState, now: number) {
  const t = tickAt(s, now);
  const prices = pricesAt(s, now);
  const stocks = s.scenario.stocks.map((st) => {
    const prev = s.closes[st.id][Math.max(0, s.day - 1)];
    const price = prices[st.id];
    const { up, down } = priceLimits(prev);
    const chart = s.phase === "open" ? pathOf(s, s.day, st.id).slice(0, t + 1) : s.phase === "lobby" || s.phase === "pre" ? [prev] : pathOf(s, s.day, st.id);
    return {
      id: st.id,
      name: st.name,
      sector: st.sector,
      price,
      prev,
      pct: s.day ? pctChange(prev, price) : 0,
      limit: price >= up ? "up" : price <= down ? "down" : null,
      halted: s.phase === "open" && halted(shocksOf(s, s.day, st.id), t),
      chart,
    };
  });
  const day = s.scenario.days[s.day - 1];
  const flashes = s.phase === "lobby" || s.phase === "pre" ? [] : [...(day?.breaking ?? []), ...(s.extra[s.day] ?? [])]
    .filter((b) => b.tick <= t)
    .sort((a, b) => b.tick - a.tick)
    .map((b) => b.text);
  return {
    phase: s.phase,
    phaseLabel: PHASE_LABEL[s.phase],
    day: s.day,
    totalDays: totalDays(s),
    title: s.title,
    testMode: s.testMode,
    closesAt: s.phase === "open" && s.openedAt != null ? s.openedAt + s.marketMs : null,
    serverNow: now,
    tradable: s.phase === "open" && t < STEPS,
    stocks,
    news: s.day ? (day?.news ?? []) : [],
    flashes,
    recap: s.phase === "closed" || s.phase === "ended" ? (day?.recap ?? "") : "",
    prices,
  };
}

function standings(s: GameState, prices: Record<string, number>) {
  return s.players
    .map((p) => {
      const total = totalOf(p, prices);
      return { id: p.id, name: p.name, total, pct: pctChange(SEED_MONEY, total) };
    })
    .sort((a, b) => b.total - a.total);
}

export function screenView(s: GameState, now: number) {
  const m = market(s, now);
  const showRank = s.phase === "closed" || s.phase === "ended";
  return {
    ...m,
    joined: s.players.map((p) => ({ name: p.name, connected: !!p.token })),
    top: showRank ? standings(s, m.prices).slice(0, s.phase === "ended" ? 10 : 5) : null,
  };
}

export function playerView(s: GameState, pid: string, now: number) {
  const m = market(s, now);
  const p = s.players.find((x) => x.id === pid);
  if (!p) return null;
  const rows = Object.entries(p.holdings).map(([id, h]) => {
    const price = m.prices[id];
    const value = h.qty * price;
    return { id, name: stockOf(s, id)?.name ?? id, qty: h.qty, avg: Math.round(h.cost / h.qty), price, value, pnl: value - h.cost, pct: pctChange(h.cost, value) };
  });
  const total = totalOf(p, m.prices);
  const showRank = s.phase === "closed" || s.phase === "ended";
  const rank = standings(s, m.prices).findIndex((x) => x.id === pid) + 1;
  const shop = (Object.keys(SHOP) as Item[]).map((k) => ({
    item: k,
    ...SHOP[k],
    left: DAILY_CAP[k] ? Math.max(0, DAILY_CAP[k]! - (s.sold[`${s.day}:${k}`] ?? 0)) : null,
    mine: p.infos.filter((i) => i.day === s.day && i.item === k).length,
  }));
  return {
    ...m,
    me: { id: p.id, name: p.name, cash: p.cash, total, pct: pctChange(SEED_MONEY, total), rank: showRank ? rank : null, players: s.players.length, coupons: p.coupons, holdings: rows, infos: [...p.infos].reverse() },
    shop,
    top: showRank ? standings(s, m.prices).slice(0, 5) : null,
  };
}

export function adminView(s: GameState, now: number) {
  const m = market(s, now);
  const names = new Map(s.players.map((p) => [p.id, p.name]));
  return {
    ...m,
    marketSec: s.marketMs / 1000,
    canUndo: s.history.length > 0,
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: !!p.token,
      cash: p.cash,
      total: totalOf(p, m.prices),
      pct: pctChange(SEED_MONEY, totalOf(p, m.prices)),
      coupons: p.coupons,
      holdings: Object.entries(p.holdings).map(([id, h]) => `${stockOf(s, id)?.name} ${h.qty}`),
      infos: p.infos.length,
    })),
    standings: standings(s, m.prices),
    trades: s.trades.slice(-60).reverse().map((t) => ({ ...t, player: names.get(t.player) ?? "?", stock: stockOf(s, t.stock)?.name ?? t.stock })),
    scenario: s.scenario,
    scenarios: SCENARIOS.map(({ title, summary }) => ({ title: title!, summary: summary! })),
    scenarioNo: Math.max(0, SCENARIOS.findIndex((sc) => sc.title === s.scenario.title)), // 제목 없는 예전 게임은 시나리오 1
    sold: s.sold,
  };
}

export type ScreenView = ReturnType<typeof screenView>;
export type PlayerView = NonNullable<ReturnType<typeof playerView>>;
export type AdminView = ReturnType<typeof adminView>;
