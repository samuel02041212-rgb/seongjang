// 시세·호가·수수료 계산. 순수 함수라 서버와 테스트에서 같이 쓴다.

export const SEED_MONEY = 10_000_000;
export const STEPS = 60; // 장 하루를 60틱으로 나눈다
export const BUY_FEE = 0.00015; // 매수 수수료 0.015%
export const SELL_FEE = 0.002; // 매도 수수료 + 거래세 0.2%
export const LIMIT = 0.3; // 상·하한가 ±30%
export const VI_TICKS = 3; // 10% 이상 속보 뒤 거래 정지 틱

// 한국거래소 호가 단위
export function tickSize(p: number) {
  if (p < 2_000) return 1;
  if (p < 5_000) return 5;
  if (p < 20_000) return 10;
  if (p < 50_000) return 50;
  if (p < 200_000) return 100;
  if (p < 500_000) return 500;
  return 1_000;
}

export function roundTick(p: number) {
  const t = tickSize(p);
  return Math.max(t, Math.round(p / t) * t);
}

export function priceLimits(prev: number) {
  const up = prev * (1 + LIMIT);
  const down = prev * (1 - LIMIT);
  return {
    up: Math.floor(up / tickSize(up)) * tickSize(up),
    down: Math.ceil(down / tickSize(down)) * tickSize(down),
  };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// 같은 seed면 항상 같은 수열 (mulberry32)
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Shock = { tick: number; pct: number };

// 전일 종가 → 목표 등락률로 가는 흔들리는 경로(브라운 브리지). 속보는 그 틱부터 곱해진다.
// 길이 STEPS+1, [0]은 시가 직전(전일 종가), [STEPS]가 종가.
export function pricePath(seed: string, prev: number, pct: number, vol: number, shocks: Shock[] = []) {
  const r = rng(seed);
  const walk = [0];
  for (let i = 1; i <= STEPS; i++) {
    const g = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    walk.push(walk[i - 1] + g * vol);
  }
  const drift = Math.log(1 + pct / 100);
  const { up, down } = priceLimits(prev);
  return walk.map((w, i) => {
    let log = Math.log(prev) + (drift * i) / STEPS + w - (walk[STEPS] * i) / STEPS;
    for (const s of shocks) if (i >= s.tick) log += Math.log(1 + s.pct / 100);
    if (i === 0) return prev;
    return Math.min(up, Math.max(down, roundTick(Math.exp(log))));
  });
}

export function halted(shocks: Shock[], tick: number) {
  return shocks.some((s) => Math.abs(s.pct) >= 10 && tick >= s.tick && tick < s.tick + VI_TICKS);
}

export const buyCost = (price: number, qty: number) => price * qty + Math.floor(price * qty * BUY_FEE);
export const sellProceeds = (price: number, qty: number) => price * qty - Math.floor(price * qty * SELL_FEE);

export function maxBuy(cash: number, price: number) {
  let q = Math.floor(cash / (price * (1 + BUY_FEE)));
  while (buyCost(price, q + 1) <= cash) q++;
  while (q > 0 && buyCost(price, q) > cash) q--;
  return q;
}

export const pctChange = (from: number, to: number) => Math.round(((to - from) / from) * 1000) / 10;
