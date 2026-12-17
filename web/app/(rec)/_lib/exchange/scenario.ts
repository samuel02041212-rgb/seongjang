// 시나리오 5개: 각자 다른 가상 상장사 10개, 각 6거래일. 진행자는 입장 단계에서 하나를 고른다.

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
export type Scenario = { title?: string; summary?: string; stocks: Stock[]; days: Day[] };

const STOCKS: Stock[] = [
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
];


export const SCENARIO: Scenario = {
  title: "AI 열풍과 바이오 반전",
  summary: "AI 투자로 반도체가 뜨고, 바이오가 임상 실패로 폭락했다가 마지막 날 반등",
  stocks: STOCKS,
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

const OIL_SHOCK: Scenario = {
  title: "유가 쇼크",
  summary: "중동 분쟁으로 기름값이 폭등해 항공이 무너지고 배터리·조선이 뜨다가, 휴전으로 뒤집히는 6일",
  stocks: [
    { id: "hangyeol", name: "한결반도체", sector: "반도체", price: 58_300, vol: 0.004 },
    { id: "beongae", name: "번개배터리", sector: "2차전지", price: 212_500, vol: 0.005 },
    { id: "chorok", name: "초록바이오", sector: "바이오", price: 27_650, vol: 0.007 },
    { id: "cube", name: "큐브게임즈", sector: "게임", price: 45_200, vol: 0.005 },
    { id: "mujigae", name: "무지개엔터", sector: "엔터", price: 38_900, vol: 0.005 },
    { id: "gureum", name: "구름항공", sector: "항공", price: 24_150, vol: 0.004 },
    { id: "bapsim", name: "밥심식품", sector: "식품", price: 96_800, vol: 0.002 },
    { id: "pado", name: "파도조선", sector: "조선", price: 16_720, vol: 0.004 },
    { id: "mirae", name: "미래은행", sector: "은행", price: 12_480, vol: 0.002 },
    { id: "banseok", name: "반석건설", sector: "건설", price: 5_870, vol: 0.004 },
  ],
  days: [
    {
      news: ["중동 지역 긴장 고조… 유가 배럴당 85달러", "여름 휴가철 항공권 예약 증가", "큐브게임즈 신작 사전예약 시작"],
      moves: { hangyeol: 0.8, beongae: 1.2, chorok: 0.5, cube: 2.5, mujigae: -0.6, gureum: 3.5, bapsim: 0.2, pado: 1, mirae: 0.3, banseok: -0.4 },
      breaking: [{ tick: 40, stock: "gureum", pct: -6, text: "[속보] 중동 산유국 간 무력 충돌… 유가 급등" }],
      rumors: [
        { text: "중동 분쟁이 커져서 기름값이 폭등한다더라", real: true },
        { text: "구름항공 여름 실적이 사상 최대라더라", real: false },
        { text: "큐브게임즈 사전예약이 100만을 넘었다더라", real: true },
        { text: "미래은행이 지점을 절반이나 닫는다더라", real: false },
      ],
      disclosure: "",
      recap: "휴가철 기대감에 오르던 구름항공이 장 막판 중동 충돌 속보에 상승분을 반납했습니다. 큐브게임즈는 사전예약 흥행으로 올랐습니다.",
    },
    {
      news: ["국제 유가 하루 만에 12% 폭등", "조선 업계 'LNG선 특수' 기대", "전기차 문의 급증… 기름값 부담에"],
      moves: { hangyeol: -2.5, beongae: 7, chorok: -1, cube: 1.5, mujigae: -2, gureum: -14, bapsim: -3, pado: 9, mirae: 0.5, banseok: -3 },
      breaking: [{ tick: 25, stock: "pado", pct: 6, text: "[속보] 파도조선, 유럽 선사와 LNG 운반선 6척 계약" }],
      rumors: [
        { text: "기름값이 오르면 전기차 배터리주가 뜬다더라", real: true },
        { text: "구름항공이 항공권 값을 두 배로 올린다더라", real: false },
        { text: "파도조선이 LNG선을 또 수주한다더라", real: true },
        { text: "밥심식품이 공장 문을 닫는다더라", real: false },
      ],
      disclosure: "파도조선: LNG 운반선 6척 수주 · 구름항공: 유류할증료 최고 단계 적용",
      recap: "유가 폭등으로 연료비 부담이 큰 구름항공이 급락했습니다. 전기차 기대에 번개배터리, LNG선 수주로 파도조선이 크게 올랐습니다.",
    },
    {
      news: ["정부, 유류세 인하 검토", "원자재값 상승에 식품 업계 가격 인상", "큐브게임즈 신작 오늘 출시"],
      moves: { hangyeol: 1, beongae: 3, chorok: 2, cube: 15, mujigae: 1.5, gureum: -4, bapsim: 5, pado: 3, mirae: 0.5, banseok: -1.5 },
      breaking: [{ tick: 30, stock: "cube", pct: -8, text: "[속보] 큐브게임즈 신작, 출시 직후 서버 장애" }],
      rumors: [
        { text: "큐브게임즈 신작 서버가 불안하다더라", real: true },
        { text: "밥심식품이 제품 값을 올린다더라", real: true },
        { text: "한결반도체 공장에 불이 났다더라", real: false },
        { text: "정부가 항공사에 돈을 지원한다더라", real: false },
      ],
      disclosure: "밥심식품: 주요 제품 가격 8% 인상 · 큐브게임즈: 신작 출시",
      recap: "큐브게임즈 신작이 큰 인기를 끌었지만 서버 장애로 상승폭이 줄었습니다. 가격을 올린 밥심식품도 올랐습니다.",
    },
    {
      news: ["산유국 휴전 협상 시작", "미래은행·밥심식품 오늘 배당 기준일", "해외여행 수요 회복세"],
      moves: { hangyeol: 2, beongae: -2, chorok: 1, cube: 3, mujigae: 2, gureum: 6, bapsim: 0.5, pado: -1.5, mirae: 1, banseok: 1.5 },
      breaking: [{ tick: 45, stock: "gureum", pct: 9, text: "[속보] 중동 산유국, 휴전 합의 임박" }],
      rumors: [
        { text: "곧 휴전한다더라", real: true },
        { text: "미래은행이 배당을 두 배로 준다더라", real: false },
        { text: "구름항공이 바닥을 쳤다더라", real: true },
        { text: "번개배터리가 공장을 해외로 옮긴다더라", real: false },
      ],
      disclosure: `미래은행 1주당 400원, 밥심식품 1주당 1,000원 배당 · 중동 휴전 협상 시작`,
      dividends: { mirae: 400, bapsim: 1_000 },
      recap: `휴전 기대감에 많이 떨어졌던 구름항공이 반등했습니다. 장 마감 때 미래은행·밥심식품 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).`,
    },
    {
      news: ["중동 휴전 공식 발표", "국제 유가 20% 급락", "여름 성수기 항공권 매진 행렬"],
      moves: { hangyeol: 3, beongae: -8, chorok: 1.5, cube: 2, mujigae: 3, gureum: 18, bapsim: 1, pado: -6, mirae: 0.5, banseok: 2 },
      breaking: [{ tick: 20, stock: "beongae", pct: -5, text: "[속보] 유가 급락에 전기차 보조금 축소 검토" }],
      rumors: [
        { text: "기름값이 내려가면 항공주가 날아간다더라", real: true },
        { text: "파도조선 LNG선 계약이 취소된다더라", real: false },
        { text: "초록바이오 신약이 곧 허가난다더라", real: true },
        { text: "무지개엔터 멤버가 탈퇴한다더라", real: false },
      ],
      disclosure: "중동 휴전 공식 발표 · 구름항공: 여름 성수기 예약률 98%",
      recap: "휴전으로 유가가 급락하자 구름항공이 폭등했습니다. 반대로 유가 덕에 올랐던 번개배터리와 파도조선은 떨어졌습니다.",
    },
    {
      news: ["초록바이오 신약 허가 결과 오늘 발표", "반도체 수출 4개월 연속 증가", "건설 경기 회복 기대"],
      moves: { hangyeol: 6, beongae: 1, chorok: 14, cube: -2, mujigae: 1, gureum: 3, bapsim: 0.5, pado: 1, mirae: 0.8, banseok: 4 },
      breaking: [{ tick: 30, stock: "chorok", pct: 8, text: "[속보] 초록바이오 신약, 국내 허가 획득" }],
      rumors: [
        { text: "초록바이오 신약이 허가를 받는다더라", real: true },
        { text: "한결반도체 수출이 계속 늘고 있다더라", real: true },
        { text: "구름항공이 다시 폭락한다더라", real: false },
        { text: "반석건설이 부도난다더라", real: false },
      ],
      disclosure: "초록바이오: 신약 국내 허가 획득 · 한결반도체: 수출 실적 호조",
      recap: "마지막 날 초록바이오가 신약 허가로 급등했습니다. 기름값 하나가 항공·조선·배터리의 운명을 뒤집은 6일이었습니다.",
    },
  ],
};

const K_CULTURE: Scenario = {
  title: "K-컬처 돌풍",
  summary: "엔터·게임·식품이 해외 열풍으로 치솟다가 거품이 꺼지고, 실적 좋은 회사가 마지막에 웃는 6일",
  stocks: [
    { id: "eunha", name: "은하반도체", sector: "반도체", price: 124_600, vol: 0.004 },
    { id: "taeyang", name: "태양배터리", sector: "2차전지", price: 452_000, vol: 0.005 },
    { id: "onsae", name: "온새바이오", sector: "바이오", price: 18_930, vol: 0.007 },
    { id: "dot", name: "도트게임즈", sector: "게임", price: 67_400, vol: 0.005 },
    { id: "saetbyeol", name: "샛별엔터", sector: "엔터", price: 89_200, vol: 0.005 },
    { id: "nalgae", name: "날개항공", sector: "항공", price: 31_450, vol: 0.004 },
    { id: "matna", name: "맛나식품", sector: "식품", price: 73_100, vol: 0.002 },
    { id: "gorae", name: "고래중공업", sector: "조선", price: 21_350, vol: 0.004 },
    { id: "mideum", name: "믿음금융", sector: "은행", price: 9_760, vol: 0.002 },
    { id: "bogeum", name: "보금건설", sector: "건설", price: 4_385, vol: 0.004 },
  ],
  days: [
    {
      news: ["샛별엔터 걸그룹, 해외 차트 진입", "정부, 콘텐츠 산업 지원 확대", "반도체 업황 보합"],
      moves: { eunha: 0.3, taeyang: -0.5, onsae: 1, dot: 4, saetbyeol: 8, nalgae: 1.5, matna: 2, gorae: -0.5, mideum: 0.2, bogeum: 0.5 },
      breaking: [{ tick: 35, stock: "saetbyeol", pct: 4, text: "[속보] 샛별엔터 걸그룹, 미국 빌보드 차트 진입" }],
      rumors: [
        { text: "샛별엔터 걸그룹이 미국 TV쇼에 나간다더라", real: true },
        { text: "도트게임즈가 해외 회사에 팔린다더라", real: false },
        { text: "맛나식품 라면이 해외에서 품절이라더라", real: true },
        { text: "은하반도체가 직원을 줄인다더라", real: false },
      ],
      disclosure: "",
      recap: "K-컬처 열풍에 샛별엔터와 도트게임즈가 강세였습니다. 해외에서 K-푸드가 인기를 끌며 맛나식품도 올랐습니다.",
    },
    {
      news: ["샛별엔터 월드투어 발표", "외국인 관광객 사상 최대", "맛나식품 해외 매출 급증"],
      moves: { eunha: -1, taeyang: 0.5, onsae: -2, dot: 6, saetbyeol: 13, nalgae: 7, matna: 6, gorae: 0.5, mideum: 0.3, bogeum: 0.8 },
      breaking: [{ tick: 28, stock: "nalgae", pct: 4, text: "[속보] 외국인 관광객 몰려 국제선 증편" }],
      rumors: [
        { text: "샛별엔터 월드투어가 전석 매진이라더라", real: true },
        { text: "도트게임즈가 곧 대작을 공개한다더라", real: true },
        { text: "태양배터리 사장이 바뀐다더라", real: false },
        { text: "온새바이오가 임상을 중단했다더라", real: false },
      ],
      disclosure: "샛별엔터: 월드투어 20개 도시 확정 · 맛나식품: 해외 매출 전년 대비 60% 증가",
      recap: "월드투어 발표에 샛별엔터가 급등했습니다. 관광객이 몰리며 날개항공, 해외 매출이 늘어난 맛나식품도 크게 올랐습니다.",
    },
    {
      news: ["도트게임즈 K-컬처 신작 공개", "증권가 \"엔터주 너무 올랐다\" 경고", "메모리 반도체 가격 반등"],
      moves: { eunha: 4, taeyang: 1, onsae: 0.5, dot: 12, saetbyeol: -3, nalgae: 1, matna: -1, gorae: 1.5, mideum: 0.5, bogeum: -0.5 },
      breaking: [{ tick: 20, stock: "dot", pct: 6, text: "[속보] 도트게임즈 신작, 공개 하루 만에 사전예약 200만" }],
      rumors: [
        { text: "도트게임즈 신작 사전예약이 대박이라더라", real: true },
        { text: "샛별엔터가 너무 올라서 큰손들이 판다더라", real: true },
        { text: "날개항공 비행기가 고장 났다더라", real: false },
        { text: "믿음금융이 엔터 회사를 산다더라", real: false },
      ],
      disclosure: "도트게임즈: 신작 '하늘섬' 공개 · 은하반도체: 메모리 가격 상승",
      recap: "신작 공개로 도트게임즈가 급등했습니다. 샛별엔터는 너무 올랐다는 경고에 쉬어 갔습니다.",
    },
    {
      news: ["믿음금융·맛나식품 오늘 배당 기준일", "샛별엔터 걸그룹 재계약 시기 다가와", "한국은행 금리 동결"],
      moves: { eunha: 1.5, taeyang: 2, onsae: 1, dot: -4, saetbyeol: -6, nalgae: -1, matna: 0.5, gorae: 1, mideum: 0.8, bogeum: 1 },
      breaking: [{ tick: 40, stock: "saetbyeol", pct: -10, text: "[속보] 샛별엔터 걸그룹 멤버 2명, 재계약 거부설" }],
      rumors: [
        { text: "샛별엔터 멤버들이 재계약을 안 한다더라", real: true },
        { text: "도트게임즈 신작 출시가 늦어진다더라", real: true },
        { text: "맛나식품이 배당을 안 준다더라", real: false },
        { text: "고래중공업이 큰 배를 수주한다더라", real: false },
      ],
      disclosure: `믿음금융 1주당 300원, 맛나식품 1주당 800원 배당 · 샛별엔터: 소속 그룹 재계약 협상 중`,
      dividends: { mideum: 300, matna: 800 },
      recap: `재계약 거부설에 샛별엔터가 급락했습니다. 장 마감 때 믿음금융·맛나식품 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).`,
    },
    {
      news: ["샛별엔터 오늘 공식 입장 발표", "도트게임즈 신작 출시 연기설", "배터리 수출 회복"],
      moves: { eunha: 2, taeyang: 5, onsae: 3, dot: -15, saetbyeol: -12, nalgae: -3, matna: -2, gorae: 2, mideum: 0.5, bogeum: 1.5 },
      breaking: [{ tick: 25, stock: "dot", pct: -6, text: "[속보] 도트게임즈 신작, 출시 3개월 연기 확정" }],
      rumors: [
        { text: "샛별엔터 멤버 탈퇴가 사실이라더라", real: true },
        { text: "태양배터리가 수출 계약을 했다더라", real: true },
        { text: "도트게임즈 신작이 앞당겨진다더라", real: false },
        { text: "날개항공 조종사들이 파업한다더라", real: false },
      ],
      disclosure: "샛별엔터: 멤버 2명 전속계약 종료 · 도트게임즈: 신작 출시 연기",
      recap: "거품이 꺼진 날. 멤버 탈퇴가 확정된 샛별엔터와 신작이 미뤄진 도트게임즈가 크게 떨어졌습니다. 조용하던 태양배터리는 올랐습니다.",
    },
    {
      news: ["반도체 수출 사상 최대", "샛별엔터 새 그룹 데뷔 예고", "바이오 업계 기술수출 잇따라"],
      moves: { eunha: 8, taeyang: 3, onsae: 9, dot: 2, saetbyeol: 5, nalgae: 1, matna: 1, gorae: 2, mideum: 0.5, bogeum: 1 },
      breaking: [{ tick: 35, stock: "eunha", pct: 5, text: "[속보] 은하반도체, 해외 빅테크와 장기 공급계약" }],
      rumors: [
        { text: "은하반도체가 큰 계약을 맺는다더라", real: true },
        { text: "온새바이오가 기술수출을 한다더라", real: true },
        { text: "샛별엔터가 문을 닫는다더라", real: false },
        { text: "맛나식품 대표가 회사를 떠난다더라", real: false },
      ],
      disclosure: "은하반도체: 장기 공급계약 체결 · 온새바이오: 기술수출 계약 · 샛별엔터: 신인 그룹 데뷔 확정",
      recap: "마지막 날엔 실적이 탄탄한 은하반도체와 온새바이오가 올랐습니다. 유행을 타고 오른 주식은 빨리 떨어질 수도 있다는 걸 보여 준 6일이었습니다.",
    },
  ],
};

const RATES: Scenario = {
  title: "금리 롤러코스터",
  summary: "금리가 크게 올라 은행이 웃고 건설이 울다가, 깜짝 인하로 처지가 뒤바뀌는 6일",
  stocks: [
    { id: "dandan", name: "단단반도체", sector: "반도체", price: 86_700, vol: 0.004 },
    { id: "himchan", name: "힘찬배터리", sector: "2차전지", price: 156_300, vol: 0.005 },
    { id: "neulbom", name: "늘봄바이오", sector: "바이오", price: 52_800, vol: 0.007 },
    { id: "level", name: "레벨게임즈", sector: "게임", price: 19_480, vol: 0.005 },
    { id: "harmony", name: "하모니엔터", sector: "엔터", price: 41_650, vol: 0.005 },
    { id: "baram", name: "바람항공", sector: "항공", price: 13_290, vol: 0.004 },
    { id: "jipbap", name: "집밥식품", sector: "식품", price: 238_000, vol: 0.002 },
    { id: "dotdan", name: "돛단중공업", sector: "조선", price: 7_840, vol: 0.004 },
    { id: "altteul", name: "알뜰은행", sector: "은행", price: 15_270, vol: 0.002 },
    { id: "dukkeobi", name: "두꺼비건설", sector: "건설", price: 2_915, vol: 0.004 },
  ],
  days: [
    {
      news: ["미국 물가 예상보다 높게 나와", "한국은행 총재 \"물가부터 잡겠다\"", "아파트 분양 시장 위축"],
      moves: { dandan: -1.5, himchan: -2, neulbom: -3, level: -1, harmony: -0.5, baram: -1, jipbap: 0.5, dotdan: 0.5, altteul: 3, dukkeobi: -4 },
      breaking: [{ tick: 30, stock: "altteul", pct: 2, text: "[속보] 시중 대출 금리 일제히 상승" }],
      rumors: [
        { text: "다음 주에 금리가 크게 오른다더라", real: true },
        { text: "늘봄바이오 신약이 실패했다더라", real: false },
        { text: "알뜰은행 이익이 크게 늘었다더라", real: true },
        { text: "레벨게임즈가 상장 폐지된다더라", real: false },
      ],
      disclosure: "",
      recap: "금리가 오를 거라는 예상에 은행인 알뜰은행은 오르고, 빚이 많은 두꺼비건설과 성장주들은 약세였습니다.",
    },
    {
      news: ["한국은행 오늘 기준금리 결정", "가계 대출 증가세 계속", "원화 약세… 수출 기업 환율 효과 기대"],
      moves: { dandan: 2, himchan: -4, neulbom: -6, level: -3, harmony: -2, baram: -2, jipbap: 1, dotdan: 3, altteul: 6, dukkeobi: -9 },
      breaking: [
        { tick: 25, stock: "dukkeobi", pct: -5, text: "[속보] 한국은행, 기준금리 0.5%p 인상" },
        { tick: 25, stock: "altteul", pct: 3, text: "[속보] 한국은행, 기준금리 0.5%p 인상" },
      ],
      rumors: [
        { text: "금리를 한 번에 크게 올린다더라", real: true },
        { text: "두꺼비건설이 공사를 많이 따냈다더라", real: false },
        { text: "알뜰은행이 배당을 늘린다더라", real: true },
        { text: "단단반도체가 공장을 판다더라", real: false },
      ],
      disclosure: "한국은행 기준금리 결정 · 알뜰은행: 분기 순이익 사상 최대",
      recap: "금리가 크게 오르자 이자 수익이 느는 알뜰은행은 급등하고, 빚 부담이 큰 두꺼비건설과 늘봄바이오는 급락했습니다.",
    },
    {
      news: ["오늘 주요 기업 3분기 실적 발표", "원화 약세로 수출 기업 수혜", "부동산 거래 절벽"],
      moves: { dandan: 7, himchan: 2, neulbom: -2, level: 4, harmony: 1, baram: -3, jipbap: 2, dotdan: 6, altteul: 2, dukkeobi: -7 },
      breaking: [{ tick: 40, stock: "dukkeobi", pct: -6, text: "[속보] 두꺼비건설 하청업체 부도" }],
      rumors: [
        { text: "단단반도체 실적이 아주 좋다더라", real: true },
        { text: "두꺼비건설 협력사가 어렵다더라", real: true },
        { text: "바람항공이 흑자로 돌아섰다더라", real: false },
        { text: "늘봄바이오가 주식을 더 찍어 낸다더라", real: false },
      ],
      disclosure: "단단반도체·돛단중공업: 3분기 실적 예상 상회 · 두꺼비건설: 미분양 증가",
      recap: "수출 기업 단단반도체와 돛단중공업이 좋은 실적으로 올랐고, 부동산 거래가 끊긴 두꺼비건설은 하락이 이어졌습니다.",
    },
    {
      news: ["미국 물가 상승세 꺾여", "알뜰은행·집밥식품 오늘 배당 기준일", "금리 인하 기대감 솔솔"],
      moves: { dandan: 3, himchan: 5, neulbom: 6, level: 3, harmony: 2, baram: 3, jipbap: 0.5, dotdan: 1, altteul: -1, dukkeobi: 5 },
      breaking: [{ tick: 35, stock: "neulbom", pct: 5, text: "[속보] 미국 물가 2년 만에 최저… 금리 인하 기대" }],
      rumors: [
        { text: "곧 금리를 내린다더라", real: true },
        { text: "두꺼비건설이 망한다더라", real: false },
        { text: "힘찬배터리가 큰 공장을 새로 짓는다더라", real: false },
        { text: "늘봄바이오가 많이 떨어져서 이제 싸다더라", real: true },
      ],
      disclosure: `알뜰은행 1주당 500원, 집밥식품 1주당 2,500원 배당 · 미국 물가 상승률 둔화`,
      dividends: { altteul: 500, jipbap: 2_500 },
      recap: `물가가 잡혔다는 소식에 많이 떨어졌던 성장주와 건설주가 반등했습니다. 장 마감 때 알뜰은행·집밥식품 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).`,
    },
    {
      news: ["한국은행 긴급 회의 소집", "정부 부동산 규제 완화 발표", "은행권 대출 연체 증가"],
      moves: { dandan: 2, himchan: 6, neulbom: 9, level: 5, harmony: 3, baram: 4, jipbap: -1, dotdan: 0.5, altteul: -6, dukkeobi: 14 },
      breaking: [{ tick: 20, stock: "altteul", pct: -4, text: "[속보] 한국은행, 기준금리 0.25%p 깜짝 인하" }],
      rumors: [
        { text: "금리를 깜짝 내린다더라", real: true },
        { text: "부동산 규제가 풀린다더라", real: true },
        { text: "알뜰은행 이익이 더 늘어난다더라", real: false },
        { text: "레벨게임즈 사장이 회사를 떠난다더라", real: false },
      ],
      disclosure: "한국은행 기준금리 인하 · 정부 부동산 규제 완화 · 알뜰은행: 대출 연체율 상승",
      recap: "깜짝 금리 인하로 두꺼비건설이 급등하고, 금리 덕에 올랐던 알뜰은행은 하락했습니다.",
    },
    {
      news: ["금리 인하 효과 기대", "힘찬배터리 미국 공장 가동", "해외여행 수요 증가"],
      moves: { dandan: 3, himchan: 7, neulbom: 4, level: 2, harmony: 2, baram: 5, jipbap: 0.5, dotdan: 1, altteul: 1, dukkeobi: 4 },
      breaking: [{ tick: 30, stock: "himchan", pct: 4, text: "[속보] 힘찬배터리 미국 공장 첫 출하" }],
      rumors: [
        { text: "힘찬배터리 미국 공장이 돌아간다더라", real: true },
        { text: "금리가 다시 오른다더라", real: false },
        { text: "바람항공 예약이 꽉 찼다더라", real: true },
        { text: "돛단중공업이 배를 제때 못 만든다더라", real: false },
      ],
      disclosure: "힘찬배터리: 미국 공장 가동 시작 · 바람항공: 여행 수요 증가로 증편",
      recap: "금리가 내려가자 시장 전체가 올랐습니다. 금리가 오를 때와 내릴 때 웃는 회사가 다르다는 걸 보여 준 6일이었습니다.",
    },
  ],
};

const CRASH: Scenario = {
  title: "폭락장과 회복",
  summary: "미국 은행 파산으로 시장 전체가 폭락했다가 다시 회복하는 6일. 공포에 팔면 손해",
  stocks: [
    { id: "bitnal", name: "빛날반도체", sector: "반도체", price: 147_200, vol: 0.004 },
    { id: "volt", name: "볼트배터리", sector: "2차전지", price: 298_500, vol: 0.005 },
    { id: "saessak", name: "새싹바이오", sector: "바이오", price: 33_850, vol: 0.007 },
    { id: "play", name: "플레이게임즈", sector: "게임", price: 52_400, vol: 0.005 },
    { id: "byeolmuri", name: "별무리엔터", sector: "엔터", price: 26_700, vol: 0.005 },
    { id: "saenal", name: "새날항공", sector: "항공", price: 8_930, vol: 0.004 },
    { id: "ttakkeun", name: "따끈식품", sector: "식품", price: 184_600, vol: 0.002 },
    { id: "deungdae", name: "등대조선", sector: "조선", price: 28_450, vol: 0.004 },
    { id: "sinroe", name: "신뢰금융", sector: "은행", price: 11_760, vol: 0.002 },
    { id: "giwa", name: "기와건설", sector: "건설", price: 6_150, vol: 0.004 },
  ],
  days: [
    {
      news: ["미국 대형 은행 부실 우려", "세계 증시 불안감 확산", "따끈식품 신제품 출시"],
      moves: { bitnal: -2, volt: -3, saessak: -2, play: -1.5, byeolmuri: -1, saenal: -2, ttakkeun: 1.5, deungdae: -1, sinroe: -4, giwa: -2 },
      breaking: [{ tick: 45, stock: "sinroe", pct: -3, text: "[속보] 미국 대형 은행 예금 인출 사태" }],
      rumors: [
        { text: "미국 은행 하나가 무너진다더라", real: true },
        { text: "따끈식품 신제품이 잘 팔린다더라", real: true },
        { text: "빛날반도체가 적자라더라", real: false },
        { text: "새싹바이오 임상이 성공했다더라", real: false },
      ],
      disclosure: "",
      recap: "미국 은행 불안에 시장 전체가 약세였습니다. 생활 필수품을 파는 따끈식품만 올랐습니다.",
    },
    {
      news: ["세계 증시 동반 폭락", "공포 지수 사상 최고치", "정부 긴급 경제 회의"],
      moves: { bitnal: -9, volt: -11, saessak: -12, play: -8, byeolmuri: -9, saenal: -10, ttakkeun: -2, deungdae: -8, sinroe: -13, giwa: -10 },
      breaking: [{ tick: 20, stock: "bitnal", pct: -5, text: "[속보] 미국 은행 파산 신청… 세계 증시 패닉" }],
      rumors: [
        { text: "오늘 주가가 크게 떨어진다더라", real: true },
        { text: "따끈식품은 덜 떨어진다더라", real: true },
        { text: "정부가 증시 문을 닫는다더라", real: false },
        { text: "신뢰금융도 파산한다더라", real: false },
      ],
      disclosure: "정부 긴급 경제 회의 소집 · 따끈식품: 위기에도 판매량 증가",
      recap: "공포가 시장을 덮쳐 거의 모든 종목이 폭락했습니다. 이럴 때 팔아야 할까요, 버텨야 할까요?",
    },
    {
      news: ["정부 금융시장 안정 대책 발표 예정", "미국 중앙은행 긴급 자금 투입", "싸진 주식 사려는 투자자 몰려"],
      moves: { bitnal: 6, volt: 5, saessak: 4, play: 5, byeolmuri: 4, saenal: 3, ttakkeun: 0.5, deungdae: 4, sinroe: 9, giwa: 3 },
      breaking: [{ tick: 15, stock: "sinroe", pct: 5, text: "[속보] 정부, 100조 원 금융시장 안정 대책 발표" }],
      rumors: [
        { text: "정부가 큰 대책을 내놓는다더라", real: true },
        { text: "오늘 또 폭락한다더라", real: false },
        { text: "신뢰금융은 안전하다더라", real: true },
        { text: "등대조선이 배를 못 판다더라", real: false },
      ],
      disclosure: "정부 금융시장 안정 대책 발표 · 신뢰금융: 자본 건전성 양호",
      recap: "정부 대책과 긴급 자금 투입에 시장이 반등했습니다. 어제 공포에 판 사람은 반등을 놓쳤습니다.",
    },
    {
      news: ["신뢰금융·따끈식품 오늘 배당 기준일", "수출 지표 예상보다 양호", "시장 불안은 여전"],
      moves: { bitnal: 3, volt: 4, saessak: 2, play: -2, byeolmuri: 1, saenal: 2, ttakkeun: 0.5, deungdae: 5, sinroe: 1, giwa: 2 },
      breaking: [{ tick: 35, stock: "play", pct: -6, text: "[속보] 플레이게임즈 대주주, 주식 대량 매도" }],
      rumors: [
        { text: "수출이 생각보다 좋다더라", real: true },
        { text: "플레이게임즈 대주주가 주식을 판다더라", real: true },
        { text: "신뢰금융이 배당을 안 준다더라", real: false },
        { text: "새싹바이오가 큰 계약을 했다더라", real: false },
      ],
      disclosure: `신뢰금융 1주당 350원, 따끈식품 1주당 2,000원 배당 · 등대조선: 수주 회복`,
      dividends: { sinroe: 350, ttakkeun: 2_000 },
      recap: `회복이 이어졌지만 대주주가 주식을 판 플레이게임즈는 떨어졌습니다. 장 마감 때 신뢰금융·따끈식품 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).`,
    },
    {
      news: ["미국 증시 하루 최대 상승", "반도체 주문 회복", "여행 심리 회복"],
      moves: { bitnal: 9, volt: 7, saessak: 5, play: 3, byeolmuri: 5, saenal: 8, ttakkeun: 0.5, deungdae: 3, sinroe: 4, giwa: 4 },
      breaking: [{ tick: 30, stock: "bitnal", pct: 4, text: "[속보] 빛날반도체, 대형 고객 주문 재개" }],
      rumors: [
        { text: "반도체 주문이 다시 몰린다더라", real: true },
        { text: "새날항공 예약이 회복된다더라", real: true },
        { text: "다시 폭락이 온다더라", real: false },
        { text: "따끈식품이 큰 손해를 봤다더라", real: false },
      ],
      disclosure: "빛날반도체: 대형 고객 주문 재개 · 새날항공: 예약률 회복",
      recap: "시장이 크게 올라 폭락 전 가격에 가까워졌습니다. 공포에 팔지 않고 버틴 사람이 웃었습니다.",
    },
    {
      news: ["정부 \"금융 위기 끝났다\"", "새싹바이오 신약 미국 허가 결과 오늘 발표", "건설 수주 증가"],
      moves: { bitnal: 3, volt: 2, saessak: -6, play: 4, byeolmuri: 3, saenal: 3, ttakkeun: 0.5, deungdae: 2, sinroe: 2, giwa: 6 },
      breaking: [{ tick: 25, stock: "saessak", pct: 20, text: "[속보] 새싹바이오 신약, 미국 허가 획득" }],
      rumors: [
        { text: "새싹바이오 신약이 허가난다더라", real: true },
        { text: "기와건설이 큰 공사를 땄다더라", real: true },
        { text: "빛날반도체가 다시 떨어진다더라", real: false },
        { text: "별무리엔터 그룹이 해체한다더라", real: false },
      ],
      disclosure: "새싹바이오: 신약 미국 허가 · 기와건설: 대형 공사 수주",
      recap: "마지막 날 새싹바이오가 신약 허가로 급등했습니다. 폭락은 무서웠지만 시장은 결국 회복했습니다. 공포에 팔지 않는 것도 실력입니다.",
    },
  ],
};

export const SCENARIOS: Scenario[] = [SCENARIO, OIL_SHOCK, K_CULTURE, RATES, CRASH];
