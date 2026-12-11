// 기본 시나리오: 가상 상장사 10개, 6거래일. 관리자 화면에서 JSON으로 고칠 수 있다.

export type Stock = { id: string; name: string; sector: string; price: number; vol: number };
export type Breaking = { tick: number; stock: string; pct: number; text: string };
export type Day = {
  news: string[]; // 장 전 공개 뉴스
  moves: Record<string, number>; // 종목별 종가 등락률(%), 속보 제외
  breaking: Breaking[]; // 장중 자동 속보 (틱 0~59)
  rumors: { text: string; real: boolean }[]; // 찌라시 (진짜/가짜는 산 사람에게도 안 보임)
  disclosure: string; // 이날 나올 공시. 전날 '공시 미리보기'로 판다
  dividends?: Record<string, number>; // 장 마감 때 1주당 배당금(세전)
  recap: string; // 장 마감 해설
};
export type Scenario = { stocks: Stock[]; days: Day[] };

export const SCENARIO: Scenario = {
  stocks: [
    { id: "nuri", name: "누리반도체", sector: "반도체", price: 72_400, vol: 0.004 },
    { id: "haneul", name: "하늘배터리", sector: "2차전지", price: 384_500, vol: 0.005 },
    { id: "saebit", name: "새빛바이오", sector: "바이오", price: 41_250, vol: 0.007 },
    { id: "pixel", name: "픽셀게임즈", sector: "게임", price: 28_900, vol: 0.005 },
    { id: "byeol", name: "별빛엔터", sector: "엔터", price: 63_700, vol: 0.005 },
    { id: "pureun", name: "푸른항공", sector: "항공", price: 19_840, vol: 0.004 },
    { id: "hankki", name: "한끼식품", sector: "식품", price: 152_000, vol: 0.002 },
    { id: "bada", name: "바다중공업", sector: "조선", price: 11_350, vol: 0.004 },
    { id: "deundeun", name: "든든금융", sector: "은행", price: 8_420, vol: 0.002 },
    { id: "teojeon", name: "터전건설", sector: "건설", price: 3_215, vol: 0.004 },
  ],
  days: [
    {
      news: [
        "미국 빅테크, 내년 AI 서버 투자 2배 확대 발표",
        "국제 유가 이틀 연속 상승… 배럴당 90달러 눈앞",
        "별빛엔터 신인 걸그룹, 이번 주 데뷔",
      ],
      moves: { nuri: 4.2, haneul: 1.5, saebit: -0.8, pixel: 0.5, byeol: 3.1, pureun: -2.6, hankki: 0.3, bada: 1.2, deundeun: 0.4, teojeon: -0.9 },
      breaking: [{ tick: 30, stock: "saebit", pct: 8, text: "[속보] 새빛바이오, 글로벌 제약사와 기술수출 협상 중" }],
      rumors: [
        { text: "누리반도체가 해외 빅테크에 대규모 납품을 따냈다더라", real: true },
        { text: "푸른항공이 곧 유상증자를 한다더라", real: false },
        { text: "별빛엔터 신인 앨범 선주문이 역대급이라더라", real: true },
        { text: "터전건설 대표가 회사 주식을 몰래 팔고 있다더라", real: false },
      ],
      disclosure: "",
      recap: "AI 투자 소식에 누리반도체가 강세. 유가가 오르자 연료비 부담이 큰 푸른항공은 약세였습니다.",
    },
    {
      news: ["별빛엔터 신인 걸그룹 데뷔 무대 공개", "국제 유가 배럴당 95달러 돌파", "전기차 판매 증가세 둔화"],
      moves: { nuri: -2, haneul: -3.5, saebit: 3, pixel: 2, byeol: 12, pureun: -7, hankki: 1, bada: 5, deundeun: 0.5, teojeon: -1.5 },
      breaking: [{ tick: 42, stock: "byeol", pct: 5, text: "[속보] 별빛엔터 신인, 데뷔 앨범 음원차트 1위" }],
      rumors: [
        { text: "바다중공업이 LNG선을 여러 척 수주했다더라", real: true },
        { text: "하늘배터리가 대형 계약을 따냈다더라", real: false },
        { text: "픽셀게임즈 신작 개발이 늦어지고 있다더라", real: true },
        { text: "한끼식품이 라면값을 크게 올린다더라", real: false },
      ],
      disclosure: "별빛엔터: 데뷔 앨범 선주문 50만 장 돌파 · 바다중공업: LNG 운반선 수주",
      recap: "신인 걸그룹 흥행으로 별빛엔터 급등. 유가가 더 오르면서 푸른항공은 하락이 이어졌습니다. 누리반도체는 차익 실현 매물이 나왔습니다.",
    },
    {
      news: ["오늘 주요 기업 3분기 실적 발표", "게임 업계, 신작 출시 일정 조정 잇따라", "조선 업계 수주 호황"],
      moves: { nuri: 9.5, haneul: 2, saebit: -4, pixel: -14, byeol: -3, pureun: -1, hankki: 2.5, bada: 2, deundeun: 1.2, teojeon: 0.8 },
      breaking: [{ tick: 25, stock: "bada", pct: 10, text: "[속보] 바다중공업, 2조 원 규모 컨테이너선 수주" }],
      rumors: [
        { text: "누리반도체 실적이 시장 예상보다 훨씬 좋다더라", real: true },
        { text: "픽셀게임즈 신작이 내년으로 밀린다더라", real: true },
        { text: "새빛바이오 기술수출 협상이 깨졌다더라", real: false },
        { text: "한국은행이 다음 주 금리를 올린다더라", real: false },
      ],
      disclosure: "누리반도체: 3분기 영업이익 시장 예상 30% 상회 · 픽셀게임즈: 신작 출시 연기 · 바다중공업: 대형 수주 공시 예정",
      recap: "실적 발표일. 누리반도체가 깜짝 실적으로 급등했고, 신작이 연기된 픽셀게임즈는 급락했습니다.",
    },
    {
      news: ["오늘 오후 한국은행 금리 결정", "부동산 시장 거래 회복 조짐", "든든금융·한끼식품 오늘 배당 기준일"],
      moves: { nuri: 1.5, haneul: 6, saebit: 7, pixel: 3, byeol: 1, pureun: 4, hankki: -0.5, bada: -1, deundeun: -2.5, teojeon: 18 },
      breaking: [{ tick: 35, stock: "teojeon", pct: 0, text: "[속보] 한국은행, 기준금리 0.25%p 인하" }],
      rumors: [
        { text: "금리가 내려가면 건설주가 크게 오른다더라", real: true },
        { text: "든든금융이 배당을 취소한다더라", real: false },
        { text: "새빛바이오 임상 결과가 다음 주에 나온다더라", real: true },
        { text: "푸른항공이 다른 항공사에 팔린다더라", real: false },
      ],
      disclosure: "한국은행 기준금리 0.25%p 인하 예정 · 든든금융 1주당 250원, 한끼식품 1주당 1,500원 배당",
      dividends: { deundeun: 250, hankki: 1_500 },
      recap: "금리 인하로 터전건설 급등, 이자 수익이 줄어드는 든든금융은 하락. 장 마감 때 든든금융·한끼식품 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).",
    },
    {
      news: ["새빛바이오, 오늘 임상 3상 결과 발표", "해외 완성차 업체, 한국 배터리 공급처 확대 검토", "미분양 아파트 다시 증가"],
      moves: { nuri: -4, haneul: 11, saebit: -3, pixel: 1, byeol: 8, pureun: 2, hankki: 0.5, bada: 3, deundeun: 1, teojeon: -6 },
      breaking: [{ tick: 20, stock: "saebit", pct: -25, text: "[속보] 새빛바이오 임상 3상, 주요 목표 달성 실패" }],
      rumors: [
        { text: "새빛바이오 임상이 성공했다더라", real: false },
        { text: "하늘배터리가 해외 완성차와 큰 계약을 맺는다더라", real: true },
        { text: "별빛엔터 신인이 월드투어를 간다더라", real: true },
        { text: "누리반도체가 공장을 하나 더 짓는다더라", real: false },
      ],
      disclosure: "하늘배터리: 해외 완성차와 10조 원 규모 공급계약 · 새빛바이오: 임상 3상 결과 발표 · 터전건설: 미분양 증가로 실적 부진",
      recap: "새빛바이오 임상 실패로 폭락. 하늘배터리는 대형 공급계약으로 급등했습니다.",
    },
    {
      news: ["밤사이 미국 증시 급락… 반도체주 약세", "국제 유가 급락 전환", "픽셀게임즈 오늘 신작 발표회"],
      moves: { nuri: -8, haneul: -9, saebit: 22, pixel: 9, byeol: -5, pureun: 6, hankki: 1, bada: -2, deundeun: 0.8, teojeon: 2 },
      breaking: [
        { tick: 35, stock: "nuri", pct: 12, text: "[속보] 누리반도체, 정부 반도체 보조금 지원 대상 선정" },
        { tick: 15, stock: "haneul", pct: -5, text: "[속보] 하늘배터리 일부 제품 리콜" },
      ],
      rumors: [
        { text: "새빛바이오가 다른 신약으로 미국 승인을 받는다더라", real: true },
        { text: "누리반도체가 정부 지원을 받는다더라", real: true },
        { text: "든든금융이 다른 은행과 합병한다더라", real: false },
        { text: "픽셀게임즈 신작이 또 연기된다더라", real: false },
      ],
      disclosure: "새빛바이오: 다른 신약 미국 FDA 승인 · 누리반도체: 정부 보조금 대상 선정 · 하늘배터리: 일부 제품 리콜",
      recap: "마지막 날 반전! 폭락했던 새빛바이오가 다른 신약 승인으로 반등했고, 누리반도체는 아침 급락을 딛고 정부 지원 소식에 올랐습니다.",
    },
  ],
};
