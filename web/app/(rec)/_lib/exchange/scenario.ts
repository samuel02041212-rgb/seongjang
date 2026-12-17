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
  summary: "중동 분쟁으로 기름값이 폭등해 정유·태양광이 뜨고 여행·택배가 무너지다가, 휴전으로 뒤집히는 6일",
  stocks: [
    { id: "bulkkot", name: "불꽃정유", sector: "정유", price: 118_500, vol: 0.005 },
    { id: "haetsal", name: "햇살솔라", sector: "태양광", price: 34_600, vol: 0.006 },
    { id: "dalrim", name: "달림자동차", sector: "자동차", price: 187_000, vol: 0.003 },
    { id: "pado", name: "파도해운", sector: "해운", price: 16_720, vol: 0.005 },
    { id: "saemul", name: "새물화학", sector: "화학", price: 52_300, vol: 0.004 },
    { id: "nadeuri", name: "나들이여행", sector: "여행", price: 21_450, vol: 0.005 },
    { id: "ssing", name: "씽씽택배", sector: "택배", price: 9_870, vol: 0.004 },
    { id: "motungi", name: "모퉁이편의점", sector: "편의점", price: 43_150, vol: 0.002 },
    { id: "hwangso", name: "황소증권", sector: "증권", price: 7_320, vol: 0.004 },
    { id: "musoe", name: "무쇠철강", sector: "철강", price: 24_800, vol: 0.004 },
  ],
  days: [
    {
      news: ["중동 지역 긴장 고조… 유가 배럴당 85달러", "여름 휴가철 해외여행 예약 증가", "정부, 태양광 보조금 확대 검토"],
      moves: { bulkkot: 2.5, haetsal: 3, dalrim: -0.8, pado: 1.2, saemul: -1, nadeuri: 3.5, ssing: -0.5, motungi: 0.3, hwangso: 0.6, musoe: 0.4 },
      breaking: [{ tick: 40, stock: "nadeuri", pct: -6, text: "[속보] 중동 산유국 간 무력 충돌… 유가 급등" }],
      rumors: [
        { text: "중동 분쟁이 커져서 기름값이 폭등한다더라", real: true },
        { text: "나들이여행이 다른 회사에 팔린다더라", real: false },
        { text: "햇살솔라가 정부 사업을 따낸다더라", real: true },
        { text: "모퉁이편의점이 점포를 절반이나 닫는다더라", real: false },
      ],
      disclosure: "",
      recap: "휴가철 기대감에 오르던 나들이여행이 장 막판 중동 충돌 속보에 상승분을 반납했습니다. 유가 상승에 불꽃정유, 보조금 기대에 햇살솔라가 올랐습니다.",
    },
    {
      news: ["국제 유가 하루 만에 12% 폭등", "정유사 정제 마진 사상 최대", "기름값 부담에 태양광 관심 급증"],
      moves: { bulkkot: 12, haetsal: 9, dalrim: -5, pado: 3, saemul: -6, nadeuri: -12, ssing: -7, motungi: 0.5, hwangso: -1, musoe: -2 },
      breaking: [{ tick: 25, stock: "bulkkot", pct: 5, text: "[속보] 불꽃정유, 분기 최대 이익 전망" }],
      rumors: [
        { text: "정유사가 떼돈을 번다더라", real: true },
        { text: "나들이여행이 해외 패키지를 다 취소한다더라", real: false },
        { text: "씽씽택배가 배송비를 올린다더라", real: true },
        { text: "달림자동차가 신차를 공짜로 준다더라", real: false },
      ],
      disclosure: "불꽃정유: 정제 마진 사상 최대 · 씽씽택배: 유류비 부담으로 배송비 인상 검토",
      recap: "유가 폭등으로 불꽃정유와 햇살솔라가 급등하고, 연료비 부담이 큰 나들이여행과 씽씽택배는 급락했습니다.",
    },
    {
      news: ["정부, 유류세 인하 검토", "원자재값 상승에 화학 업계 비상", "달림자동차 오늘 전기차 신모델 공개"],
      moves: { bulkkot: 2, haetsal: 4, dalrim: 11, pado: 2, saemul: -4, nadeuri: -3, ssing: 1, motungi: 2, hwangso: 0.5, musoe: -1.5 },
      breaking: [{ tick: 30, stock: "dalrim", pct: -6, text: "[속보] 달림자동차 전기차, 공개 직후 배터리 결함 지적" }],
      rumors: [
        { text: "달림자동차 신차에 문제가 있다더라", real: true },
        { text: "모퉁이편의점 매출이 늘고 있다더라", real: true },
        { text: "새물화학 공장에 불이 났다더라", real: false },
        { text: "정부가 여행사에 돈을 지원한다더라", real: false },
      ],
      disclosure: "달림자동차: 전기차 신모델 공개 · 새물화학: 원재료 가격 상승으로 이익 감소 전망",
      recap: "전기차 신모델 기대에 달림자동차가 크게 올랐지만 결함 지적에 상승폭이 줄었습니다. 원재료값이 오른 새물화학은 하락이 이어졌습니다.",
    },
    {
      news: ["산유국 휴전 협상 시작", "모퉁이편의점·황소증권 오늘 배당 기준일", "해외여행 수요 회복세"],
      moves: { bulkkot: -3, haetsal: -2, dalrim: 2, pado: -1, saemul: 3, nadeuri: 6, ssing: 3, motungi: 0.5, hwangso: 1, musoe: 1.5 },
      breaking: [{ tick: 45, stock: "nadeuri", pct: 9, text: "[속보] 중동 산유국, 휴전 합의 임박" }],
      rumors: [
        { text: "곧 휴전한다더라", real: true },
        { text: "황소증권이 배당을 두 배로 준다더라", real: false },
        { text: "나들이여행이 바닥을 쳤다더라", real: true },
        { text: "햇살솔라가 공장을 해외로 옮긴다더라", real: false },
      ],
      disclosure: "모퉁이편의점 1주당 900원, 황소증권 1주당 300원 배당 · 중동 휴전 협상 시작",
      dividends: { motungi: 900, hwangso: 300 },
      recap: "휴전 기대감에 많이 떨어졌던 나들이여행이 반등했습니다. 장 마감 때 모퉁이편의점·황소증권 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).",
    },
    {
      news: ["중동 휴전 공식 발표", "국제 유가 20% 급락", "여름 성수기 해외여행 매진 행렬"],
      moves: { bulkkot: -14, haetsal: -8, dalrim: 3, pado: 4, saemul: 7, nadeuri: 18, ssing: 6, motungi: 1, hwangso: 2, musoe: 3 },
      breaking: [{ tick: 20, stock: "haetsal", pct: -5, text: "[속보] 유가 급락에 태양광 보조금 축소 검토" }],
      rumors: [
        { text: "기름값이 내려가면 여행주가 날아간다더라", real: true },
        { text: "불꽃정유가 계속 오른다더라", real: false },
        { text: "무쇠철강이 큰 계약을 따낸다더라", real: true },
        { text: "파도해운 배가 고장 났다더라", real: false },
      ],
      disclosure: "중동 휴전 공식 발표 · 나들이여행: 여름 성수기 예약률 98%",
      recap: "휴전으로 유가가 급락하자 나들이여행이 폭등했습니다. 반대로 유가 덕에 올랐던 불꽃정유와 햇살솔라는 크게 떨어졌습니다.",
    },
    {
      news: ["정부, 대규모 철도·도로 투자 발표", "해운 운임 회복", "증시 거래대금 증가"],
      moves: { bulkkot: -1, haetsal: 2, dalrim: 3, pado: 6, saemul: 2, nadeuri: 2, ssing: 1, motungi: 0.5, hwangso: 5, musoe: 9 },
      breaking: [{ tick: 30, stock: "musoe", pct: 6, text: "[속보] 무쇠철강, 정부 철도 사업에 철강 단독 공급" }],
      rumors: [
        { text: "무쇠철강이 정부 사업을 따낸다더라", real: true },
        { text: "황소증권 거래가 크게 늘고 있다더라", real: true },
        { text: "나들이여행이 다시 폭락한다더라", real: false },
        { text: "달림자동차가 리콜한다더라", real: false },
      ],
      disclosure: "무쇠철강: 철도 사업 철강 단독 공급 · 파도해운: 운임 회복",
      recap: "마지막 날 인프라 투자 소식에 무쇠철강이 급등했습니다. 기름값 하나가 정유·여행·택배의 운명을 뒤집은 6일이었습니다.",
    },
  ],
};

const K_CULTURE: Scenario = {
  title: "K-컬처 돌풍",
  summary: "웹툰 드라마·화장품·관광이 해외 열풍으로 치솟다가 거품이 꺼지고, 실적 좋은 회사가 마지막에 웃는 6일",
  stocks: [
    { id: "malpung", name: "말풍선웹툰", sector: "웹툰", price: 42_350, vol: 0.006 },
    { id: "goun", name: "고운화장품", sector: "화장품", price: 128_400, vol: 0.005 },
    { id: "melody", name: "멜로디뮤직", sector: "음원", price: 36_800, vol: 0.005 },
    { id: "eunmak", name: "은막시네마", sector: "영화", price: 14_260, vol: 0.005 },
    { id: "maepsi", name: "맵시패션", sector: "패션", price: 27_550, vol: 0.004 },
    { id: "haneulgil", name: "하늘길면세점", sector: "면세점", price: 61_900, vol: 0.004 },
    { id: "swimpyo", name: "쉼표호텔", sector: "호텔", price: 89_400, vol: 0.004 },
    { id: "dalkom", name: "달콤제과", sector: "제과", price: 156_000, vol: 0.002 },
    { id: "onnuri", name: "온누리방송", sector: "방송", price: 8_640, vol: 0.004 },
    { id: "ieum", name: "이음통신", sector: "통신", price: 33_150, vol: 0.002 },
  ],
  days: [
    {
      news: ["말풍선웹툰 원작 드라마, 해외 OTT 1위", "정부, 콘텐츠 산업 지원 확대", "이음통신 요금제 개편"],
      moves: { malpung: 8, goun: 2, melody: 3, eunmak: 1, maepsi: 1.5, haneulgil: 1, swimpyo: 0.5, dalkom: 0.3, onnuri: 5, ieum: 0.2 },
      breaking: [{ tick: 35, stock: "malpung", pct: 4, text: "[속보] 말풍선웹툰 원작 드라마, 해외 시청 1억 시간 돌파" }],
      rumors: [
        { text: "드라마 시즌 2가 곧 확정된다더라", real: true },
        { text: "은막시네마가 문을 닫는다더라", real: false },
        { text: "고운화장품이 해외에서 품절이라더라", real: true },
        { text: "이음통신이 요금을 두 배로 올린다더라", real: false },
      ],
      disclosure: "",
      recap: "웹툰 원작 드라마가 해외에서 대박이 나며 말풍선웹툰과 드라마를 만든 온누리방송이 올랐습니다.",
    },
    {
      news: ["외국인 관광객 사상 최대", "고운화장품 해외 매출 급증", "드라마 촬영지 관광 열풍"],
      moves: { malpung: 5, goun: 12, melody: 2, eunmak: 0.5, maepsi: 4, haneulgil: 9, swimpyo: 7, dalkom: 2, onnuri: 3, ieum: 0.3 },
      breaking: [{ tick: 28, stock: "swimpyo", pct: 4, text: "[속보] 쉼표호텔, 외국인 예약 몰려 객실 만실" }],
      rumors: [
        { text: "외국인 관광객이 면세점을 싹쓸이한다더라", real: true },
        { text: "고운화장품 립스틱이 해외에서 동났다더라", real: true },
        { text: "맵시패션 대표가 바뀐다더라", real: false },
        { text: "달콤제과가 공장을 판다더라", real: false },
      ],
      disclosure: "고운화장품: 해외 매출 전년 대비 80% 증가 · 하늘길면세점: 외국인 매출 사상 최대",
      recap: "관광객이 몰리며 하늘길면세점과 쉼표호텔이 오르고, 해외 매출이 늘어난 고운화장품이 급등했습니다.",
    },
    {
      news: ["멜로디뮤직 소속 가수 월드투어 발표", "은막시네마 영화, 해외 영화제 초청", "증권가 \"K-컬처주 너무 올랐다\" 경고"],
      moves: { malpung: -3, goun: -2, melody: 12, eunmak: 10, maepsi: 1, haneulgil: 2, swimpyo: 1, dalkom: 0.5, onnuri: -2, ieum: 0.5 },
      breaking: [{ tick: 20, stock: "eunmak", pct: 6, text: "[속보] 은막시네마 제작 영화, 해외 영화제 최고상 후보" }],
      rumors: [
        { text: "멜로디뮤직 월드투어가 전석 매진이라더라", real: true },
        { text: "고운화장품이 너무 올라서 큰손들이 판다더라", real: true },
        { text: "쉼표호텔에 불이 났다더라", real: false },
        { text: "온누리방송이 다른 회사에 팔린다더라", real: false },
      ],
      disclosure: "멜로디뮤직: 소속 가수 월드투어 30개 도시 확정 · 은막시네마: 해외 영화제 초청",
      recap: "월드투어와 영화제 소식에 멜로디뮤직과 은막시네마가 급등했습니다. 너무 올랐다는 경고에 말풍선웹툰과 고운화장품은 쉬어 갔습니다.",
    },
    {
      news: ["달콤제과·이음통신 오늘 배당 기준일", "해외 일부 국가, 한국 화장품 수입 규제 검토", "관광객 증가세 둔화"],
      moves: { malpung: -2, goun: -8, melody: 1, eunmak: -1, maepsi: -2, haneulgil: -4, swimpyo: -2, dalkom: 0.5, onnuri: -1, ieum: 0.8 },
      breaking: [{ tick: 40, stock: "goun", pct: -10, text: "[속보] 해외 정부, 한국 화장품 수입 규제 발표" }],
      rumors: [
        { text: "해외에서 한국 화장품을 막는다더라", real: true },
        { text: "면세점 손님이 줄고 있다더라", real: true },
        { text: "달콤제과가 배당을 안 준다더라", real: false },
        { text: "멜로디뮤직 가수가 은퇴한다더라", real: false },
      ],
      disclosure: "달콤제과 1주당 2,000원, 이음통신 1주당 1,000원 배당 · 해외 화장품 수입 규제 논의",
      dividends: { dalkom: 2_000, ieum: 1_000 },
      recap: "수입 규제 소식에 고운화장품이 급락했습니다. 장 마감 때 달콤제과·이음통신 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).",
    },
    {
      news: ["말풍선웹툰 원작 드라마 시즌 2 제작 중단설", "멜로디뮤직 소속 가수 계약 분쟁", "맵시패션 해외 매장 확대"],
      moves: { malpung: -14, goun: -3, melody: -12, eunmak: -2, maepsi: 6, haneulgil: -5, swimpyo: -3, dalkom: 1, onnuri: -9, ieum: 0.5 },
      breaking: [{ tick: 25, stock: "malpung", pct: -6, text: "[속보] 드라마 시즌 2, 제작 무기한 연기 확정" }],
      rumors: [
        { text: "드라마 시즌 2가 엎어졌다더라", real: true },
        { text: "맵시패션이 해외에 매장을 연다더라", real: true },
        { text: "멜로디뮤직 분쟁이 다 끝났다더라", real: false },
        { text: "이음통신이 망한다더라", real: false },
      ],
      disclosure: "말풍선웹툰·온누리방송: 드라마 시즌 2 제작 연기 · 멜로디뮤직: 소속 가수 전속계약 분쟁",
      recap: "거품이 꺼진 날. 드라마 시즌 2가 미뤄지며 말풍선웹툰과 온누리방송이, 계약 분쟁에 멜로디뮤직이 크게 떨어졌습니다. 조용하던 맵시패션은 올랐습니다.",
    },
    {
      news: ["이음통신 6G 시범 서비스 시작", "맵시패션 해외 1호 매장 개장", "달콤제과 신제품 해외 수출"],
      moves: { malpung: 3, goun: 2, melody: 4, eunmak: 1, maepsi: 9, haneulgil: 1, swimpyo: 1, dalkom: 5, onnuri: 1, ieum: 6 },
      breaking: [{ tick: 35, stock: "ieum", pct: 5, text: "[속보] 이음통신, 6G 시범 서비스 세계 최초 성공" }],
      rumors: [
        { text: "이음통신이 6G를 처음 시작한다더라", real: true },
        { text: "맵시패션 해외 매장에 줄이 길다더라", real: true },
        { text: "고운화장품이 문을 닫는다더라", real: false },
        { text: "쉼표호텔이 팔린다더라", real: false },
      ],
      disclosure: "이음통신: 6G 시범 서비스 시작 · 맵시패션: 해외 1호 매장 개장 · 달콤제과: 신제품 수출 계약",
      recap: "마지막 날엔 실적이 탄탄한 이음통신·맵시패션·달콤제과가 올랐습니다. 유행을 타고 오른 주식은 빨리 떨어질 수도 있다는 걸 보여 준 6일이었습니다.",
    },
  ],
};

const RATES: Scenario = {
  title: "금리 롤러코스터",
  summary: "금리가 크게 올라 보험이 웃고 리츠·가구·성장주가 울다가, 깜짝 인하로 처지가 뒤바뀌는 6일",
  stocks: [
    { id: "jikimi", name: "지킴이생명", sector: "보험", price: 46_850, vol: 0.002 },
    { id: "cheokcheok", name: "척척카드", sector: "카드", price: 21_700, vol: 0.003 },
    { id: "byeokdol", name: "벽돌리츠", sector: "리츠", price: 4_920, vol: 0.002 },
    { id: "bogeum", name: "보금가구", sector: "가구", price: 31_850, vol: 0.004 },
    { id: "teunteun", name: "튼튼시멘트", sector: "시멘트", price: 13_640, vol: 0.004 },
    { id: "banjjak", name: "반짝가전", sector: "가전", price: 94_300, vol: 0.004 },
    { id: "kkangtong", name: "깡통로봇", sector: "로봇", price: 67_800, vol: 0.007 },
    { id: "mungge", name: "뭉게클라우드", sector: "클라우드", price: 112_500, vol: 0.006 },
    { id: "bakwi", name: "바퀴렌터카", sector: "렌터카", price: 18_340, vol: 0.004 },
    { id: "sumgyeol", name: "숨결메디컬", sector: "의료기기", price: 39_450, vol: 0.005 },
  ],
  days: [
    {
      news: ["미국 물가 예상보다 높게 나와", "한국은행 총재 \"물가부터 잡겠다\"", "아파트 분양 시장 위축"],
      moves: { jikimi: 3, cheokcheok: -2, byeokdol: -2.5, bogeum: -3, teunteun: -2, banjjak: -1, kkangtong: -4, mungge: -3, bakwi: -1, sumgyeol: 0.5 },
      breaking: [{ tick: 30, stock: "jikimi", pct: 2, text: "[속보] 시중 대출 금리 일제히 상승" }],
      rumors: [
        { text: "다음 주에 금리가 크게 오른다더라", real: true },
        { text: "깡통로봇이 상장 폐지된다더라", real: false },
        { text: "지킴이생명 이익이 크게 늘었다더라", real: true },
        { text: "숨결메디컬 제품에 결함이 있다더라", real: false },
      ],
      disclosure: "",
      recap: "금리가 오를 거라는 예상에 이자로 돈을 버는 지킴이생명은 오르고, 빚을 내서 크는 깡통로봇·뭉게클라우드와 집 관련 주식은 약세였습니다.",
    },
    {
      news: ["한국은행 오늘 기준금리 결정", "가계 대출 이자 부담 커져", "카드 연체율 상승"],
      moves: { jikimi: 6, cheokcheok: -6, byeokdol: -5, bogeum: -4, teunteun: -3, banjjak: -2, kkangtong: -8, mungge: -7, bakwi: -2, sumgyeol: 1 },
      breaking: [
        { tick: 25, stock: "byeokdol", pct: -5, text: "[속보] 한국은행, 기준금리 0.5%p 인상" },
        { tick: 25, stock: "jikimi", pct: 3, text: "[속보] 한국은행, 기준금리 0.5%p 인상" },
      ],
      rumors: [
        { text: "금리를 한 번에 크게 올린다더라", real: true },
        { text: "척척카드 연체가 늘고 있다더라", real: true },
        { text: "벽돌리츠가 건물을 많이 사들였다더라", real: false },
        { text: "반짝가전이 공장을 판다더라", real: false },
      ],
      disclosure: "한국은행 기준금리 결정 · 지킴이생명: 분기 순이익 사상 최대 · 척척카드: 연체율 상승",
      recap: "금리가 크게 오르자 지킴이생명은 급등하고, 이자 부담이 큰 벽돌리츠와 연체가 늘어난 척척카드, 성장주 깡통로봇·뭉게클라우드는 급락했습니다.",
    },
    {
      news: ["오늘 주요 기업 3분기 실적 발표", "고령화로 의료기기 수요 증가", "부동산 거래 절벽"],
      moves: { jikimi: 1, cheokcheok: -1, byeokdol: -3, bogeum: -6, teunteun: -5, banjjak: 4, kkangtong: 2, mungge: 6, bakwi: 1, sumgyeol: 9 },
      breaking: [{ tick: 40, stock: "bogeum", pct: -5, text: "[속보] 보금가구 주요 거래처 부도" }],
      rumors: [
        { text: "숨결메디컬 실적이 아주 좋다더라", real: true },
        { text: "보금가구 거래처가 어렵다더라", real: true },
        { text: "바퀴렌터카가 흑자로 돌아섰다더라", real: false },
        { text: "지킴이생명이 주식을 더 찍어 낸다더라", real: false },
      ],
      disclosure: "숨결메디컬·뭉게클라우드: 3분기 실적 예상 상회 · 보금가구·튼튼시멘트: 주택 경기 부진",
      recap: "실적이 좋은 숨결메디컬과 뭉게클라우드가 올랐고, 부동산 거래가 끊긴 보금가구와 튼튼시멘트는 하락이 이어졌습니다.",
    },
    {
      news: ["미국 물가 상승세 꺾여", "지킴이생명·벽돌리츠 오늘 배당 기준일", "금리 인하 기대감 솔솔"],
      moves: { jikimi: -1, cheokcheok: 3, byeokdol: 4, bogeum: 5, teunteun: 4, banjjak: 3, kkangtong: 6, mungge: 5, bakwi: 3, sumgyeol: 1 },
      breaking: [{ tick: 35, stock: "kkangtong", pct: 5, text: "[속보] 미국 물가 2년 만에 최저… 금리 인하 기대" }],
      rumors: [
        { text: "곧 금리를 내린다더라", real: true },
        { text: "보금가구가 망한다더라", real: false },
        { text: "반짝가전이 큰 공장을 새로 짓는다더라", real: false },
        { text: "깡통로봇이 많이 떨어져서 이제 싸다더라", real: true },
      ],
      disclosure: "지킴이생명 1주당 1,500원, 벽돌리츠 1주당 200원 배당 · 미국 물가 상승률 둔화",
      dividends: { jikimi: 1_500, byeokdol: 200 },
      recap: "물가가 잡혔다는 소식에 많이 떨어졌던 성장주와 집 관련 주식이 반등했습니다. 장 마감 때 지킴이생명·벽돌리츠 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).",
    },
    {
      news: ["한국은행 긴급 회의 소집", "정부 부동산 규제 완화 발표", "보험사 운용 수익 감소 우려"],
      moves: { jikimi: -6, cheokcheok: 6, byeokdol: 9, bogeum: 12, teunteun: 10, banjjak: 3, kkangtong: 7, mungge: 6, bakwi: 4, sumgyeol: 1 },
      breaking: [{ tick: 20, stock: "jikimi", pct: -4, text: "[속보] 한국은행, 기준금리 0.25%p 깜짝 인하" }],
      rumors: [
        { text: "금리를 깜짝 내린다더라", real: true },
        { text: "부동산 규제가 풀린다더라", real: true },
        { text: "지킴이생명 이익이 더 늘어난다더라", real: false },
        { text: "숨결메디컬 사장이 회사를 떠난다더라", real: false },
      ],
      disclosure: "한국은행 기준금리 인하 · 정부 부동산 규제 완화 · 지킴이생명: 운용 수익 감소 전망",
      recap: "깜짝 금리 인하로 보금가구·튼튼시멘트·벽돌리츠가 급등하고, 금리 덕에 올랐던 지킴이생명은 하락했습니다.",
    },
    {
      news: ["금리 인하 효과 기대", "깡통로봇 물류 로봇 대량 수주", "여행·이사 수요 증가"],
      moves: { jikimi: 1, cheokcheok: 3, byeokdol: 2, bogeum: 3, teunteun: 2, banjjak: 4, kkangtong: 9, mungge: 4, bakwi: 6, sumgyeol: 1 },
      breaking: [{ tick: 30, stock: "kkangtong", pct: 4, text: "[속보] 깡통로봇, 대형 물류센터 로봇 수주" }],
      rumors: [
        { text: "깡통로봇이 큰 계약을 맺는다더라", real: true },
        { text: "금리가 다시 오른다더라", real: false },
        { text: "바퀴렌터카 예약이 꽉 찼다더라", real: true },
        { text: "반짝가전 제품에서 불이 난다더라", real: false },
      ],
      disclosure: "깡통로봇: 물류 로봇 대량 수주 · 바퀴렌터카: 여행 수요 증가로 차량 증차",
      recap: "금리가 내려가자 시장 전체가 올랐습니다. 금리가 오를 때와 내릴 때 웃는 회사가 다르다는 걸 보여 준 6일이었습니다.",
    },
  ],
};

const CRASH: Scenario = {
  title: "폭락장과 회복",
  summary: "미국 은행 파산으로 시장 전체가 폭락했다가 다시 회복하는 6일. 공포에 팔면 손해",
  stocks: [
    { id: "neulpureun", name: "늘푸른제약", sector: "제약", price: 68_200, vol: 0.004 },
    { id: "siwon", name: "시원음료", sector: "음료", price: 23_650, vol: 0.002 },
    { id: "hwanhan", name: "환한전력", sector: "전력", price: 19_120, vol: 0.002 },
    { id: "byeolnara", name: "별나라우주", sector: "우주항공", price: 54_700, vol: 0.007 },
    { id: "jangbaguni", name: "장바구니", sector: "전자상거래", price: 37_250, vol: 0.005 },
    { id: "bureung", name: "부릉배달", sector: "배달앱", price: 12_830, vol: 0.006 },
    { id: "sonkkeut", name: "손끝부품", sector: "스마트폰 부품", price: 8_470, vol: 0.005 },
    { id: "ttoryeot", name: "또렷디스플레이", sector: "디스플레이", price: 26_300, vol: 0.005 },
    { id: "meongnyang", name: "멍냥펫", sector: "반려동물", price: 15_940, vol: 0.005 },
    { id: "baeum", name: "배움에듀", sector: "교육", price: 44_600, vol: 0.003 },
  ],
  days: [
    {
      news: ["미국 대형 은행 부실 우려", "세계 증시 불안감 확산", "시원음료 여름 신제품 출시"],
      moves: { neulpureun: -0.5, siwon: 1.5, hwanhan: 0.3, byeolnara: -4, jangbaguni: -3, bureung: -3.5, sonkkeut: -2, ttoryeot: -2, meongnyang: -1, baeum: -1 },
      breaking: [{ tick: 45, stock: "byeolnara", pct: -3, text: "[속보] 미국 대형 은행 예금 인출 사태" }],
      rumors: [
        { text: "미국 은행 하나가 무너진다더라", real: true },
        { text: "시원음료 신제품이 잘 팔린다더라", real: true },
        { text: "손끝부품이 적자라더라", real: false },
        { text: "별나라우주 로켓 발사가 성공했다더라", real: false },
      ],
      disclosure: "",
      recap: "미국 은행 불안에 시장 전체가 약세였습니다. 여름 신제품을 낸 시원음료만 올랐습니다.",
    },
    {
      news: ["세계 증시 동반 폭락", "공포 지수 사상 최고치", "정부 긴급 경제 회의"],
      moves: { neulpureun: -4, siwon: -2, hwanhan: -2, byeolnara: -14, jangbaguni: -11, bureung: -13, sonkkeut: -10, ttoryeot: -10, meongnyang: -8, baeum: -6 },
      breaking: [{ tick: 20, stock: "sonkkeut", pct: -5, text: "[속보] 미국 은행 파산 신청… 세계 증시 패닉" }],
      rumors: [
        { text: "오늘 주가가 크게 떨어진다더라", real: true },
        { text: "제약·음료 주식은 덜 떨어진다더라", real: true },
        { text: "정부가 증시 문을 닫는다더라", real: false },
        { text: "환한전력도 망한다더라", real: false },
      ],
      disclosure: "정부 긴급 경제 회의 소집 · 시원음료: 위기에도 판매량 증가",
      recap: "공포가 시장을 덮쳐 거의 모든 종목이 폭락했습니다. 생활에 꼭 필요한 제약·음료·전력은 덜 떨어졌습니다. 이럴 때 팔아야 할까요, 버텨야 할까요?",
    },
    {
      news: ["정부 금융시장 안정 대책 발표 예정", "미국 중앙은행 긴급 자금 투입", "싸진 주식 사려는 투자자 몰려"],
      moves: { neulpureun: 2, siwon: 1, hwanhan: 1, byeolnara: 9, jangbaguni: 6, bureung: 7, sonkkeut: 6, ttoryeot: 5, meongnyang: 4, baeum: 3 },
      breaking: [{ tick: 15, stock: "jangbaguni", pct: 5, text: "[속보] 정부, 100조 원 금융시장 안정 대책 발표" }],
      rumors: [
        { text: "정부가 큰 대책을 내놓는다더라", real: true },
        { text: "오늘 또 폭락한다더라", real: false },
        { text: "많이 떨어진 성장주가 먼저 오른다더라", real: true },
        { text: "배움에듀가 학원을 다 닫는다더라", real: false },
      ],
      disclosure: "정부 금융시장 안정 대책 발표 · 장바구니: 온라인 주문 증가",
      recap: "정부 대책과 긴급 자금 투입에 시장이 반등했습니다. 어제 공포에 판 사람은 반등을 놓쳤습니다.",
    },
    {
      news: ["환한전력·시원음료 오늘 배당 기준일", "수출 지표 예상보다 양호", "시장 불안은 여전"],
      moves: { neulpureun: 1, siwon: 0.5, hwanhan: 0.5, byeolnara: 3, jangbaguni: 2, bureung: -2, sonkkeut: 5, ttoryeot: 4, meongnyang: 2, baeum: 1 },
      breaking: [{ tick: 35, stock: "bureung", pct: -6, text: "[속보] 부릉배달 대주주, 주식 대량 매도" }],
      rumors: [
        { text: "수출이 생각보다 좋다더라", real: true },
        { text: "부릉배달 대주주가 주식을 판다더라", real: true },
        { text: "환한전력이 배당을 안 준다더라", real: false },
        { text: "멍냥펫이 큰 회사에 팔린다더라", real: false },
      ],
      disclosure: "환한전력 1주당 800원, 시원음료 1주당 600원 배당 · 손끝부품: 스마트폰 부품 수출 회복",
      dividends: { hwanhan: 800, siwon: 600 },
      recap: "회복이 이어졌지만 대주주가 주식을 판 부릉배달은 떨어졌습니다. 장 마감 때 환한전력·시원음료 보유자에게 배당금이 들어왔습니다(세금 15.4% 제외).",
    },
    {
      news: ["미국 증시 하루 최대 상승", "새 스마트폰 출시 앞두고 부품 주문 증가", "반려동물 시장 성장"],
      moves: { neulpureun: 1, siwon: 0.5, hwanhan: 0.5, byeolnara: 6, jangbaguni: 7, bureung: 5, sonkkeut: 9, ttoryeot: 8, meongnyang: 6, baeum: 2 },
      breaking: [{ tick: 30, stock: "ttoryeot", pct: 4, text: "[속보] 또렷디스플레이, 새 스마트폰 화면 단독 공급" }],
      rumors: [
        { text: "스마트폰 부품 주문이 몰린다더라", real: true },
        { text: "멍냥펫 매출이 크게 늘었다더라", real: true },
        { text: "다시 폭락이 온다더라", real: false },
        { text: "늘푸른제약이 큰 손해를 봤다더라", real: false },
      ],
      disclosure: "또렷디스플레이: 새 스마트폰 화면 공급 · 멍냥펫: 분기 매출 사상 최대",
      recap: "시장이 크게 올라 폭락 전 가격에 가까워졌습니다. 공포에 팔지 않고 버틴 사람이 웃었습니다.",
    },
    {
      news: ["정부 \"금융 위기 끝났다\"", "별나라우주 오늘 위성 발사", "늘푸른제약 신약 허가 결과 발표"],
      moves: { neulpureun: 5, siwon: 0.5, hwanhan: 0.5, byeolnara: -6, jangbaguni: 3, bureung: 2, sonkkeut: 2, ttoryeot: 2, meongnyang: 2, baeum: 1 },
      breaking: [{ tick: 25, stock: "byeolnara", pct: 20, text: "[속보] 별나라우주 위성, 궤도 진입 성공" }],
      rumors: [
        { text: "별나라우주 발사가 성공한다더라", real: true },
        { text: "늘푸른제약 신약이 허가난다더라", real: true },
        { text: "장바구니가 다시 떨어진다더라", real: false },
        { text: "배움에듀가 회사를 정리한다더라", real: false },
      ],
      disclosure: "별나라우주: 위성 발사 · 늘푸른제약: 신약 허가 획득",
      recap: "마지막 날 별나라우주가 위성 발사 성공으로 급등했습니다. 폭락은 무서웠지만 시장은 결국 회복했습니다. 공포에 팔지 않는 것도 실력입니다.",
    },
  ],
};

export const SCENARIOS: Scenario[] = [SCENARIO, OIL_SHOCK, K_CULTURE, RATES, CRASH];
