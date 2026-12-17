// 게임 구성(진행자가 고름)과 룰 설명 문구. 스크린 슬라이드·폰·진행자 화면이 같이 쓴다.
import { gamePoints } from "./engine";
import { KIND_BY_ROUND, KIND_LABEL, type Kind } from "./minigames";

export type Config = {
  manitto: boolean; // 마니또·마니악 버전 (역할·추측·탈락·부활)
  autoRoles: boolean; // 시작할 때 역할 자동 랜덤 배정
  kinds: Kind[]; // 라운드별 미니게임 (길이 = 라운드 수)
  lastMult: number; // 마지막 라운드 점수 배수
  guessMinutes: number; // 추측 시간 타이머 기본값 (0 = 없음)
  stopwatchSec: number; // 스톱워치 목표 시간
};

export const DEFAULT_CONFIG: Config = {
  manitto: true,
  autoRoles: true,
  kinds: KIND_BY_ROUND,
  lastMult: 2,
  guessMinutes: 3,
  stopwatchSec: 7.77,
};

export const KINDS = Object.keys(KIND_LABEL) as Kind[];
export const MIN_ROUNDS = 3;
export const MAX_ROUNDS = 7;

export const PRESETS: { label: string; kinds: Kind[]; lastMult: number }[] = [
  { label: "짧게 · 3라운드", kinds: ["stopwatch", "zones", "hilo"], lastMult: 2 },
  { label: "기본 · 5라운드", kinds: KIND_BY_ROUND, lastMult: 2 },
  { label: "길게 · 7라운드", kinds: ["stopwatch", "zones", "puzzle", "dilemma", "scale", "stopwatch", "hilo"], lastMult: 3 },
];

export function configError(c: Config): string | null {
  if (!Array.isArray(c.kinds) || c.kinds.length < MIN_ROUNDS || c.kinds.length > MAX_ROUNDS)
    return `라운드는 ${MIN_ROUNDS}~${MAX_ROUNDS}개로 정하세요.`;
  if (c.kinds.some((k) => !KINDS.includes(k))) return "없는 미니게임이 있습니다.";
  if (c.kinds.filter((k) => k === "puzzle").length > 1) return "아파트 단서 거래전은 한 번만 넣을 수 있습니다 (문제가 하나뿐).";
  if (![1, 2, 3].includes(c.lastMult)) return "마지막 라운드 배수는 1~3배입니다.";
  if (!(c.guessMinutes >= 0 && c.guessMinutes <= 10)) return "추측 시간은 0~10분입니다.";
  if (!(c.stopwatchSec >= 1 && c.stopwatchSec <= 60)) return "스톱워치 목표는 1~60초입니다.";
  return null;
}

// 대략적인 진행 시간 (설명 포함)
const KIND_MIN: Record<Kind, number> = { stopwatch: 6, puzzle: 15, zones: 6, dilemma: 10, scale: 8, hilo: 8 };
export const estimateMinutes = (c: Config) =>
  10 + c.kinds.reduce((a, k) => a + KIND_MIN[k] + (c.manitto ? 6 : 2), 0);

export const multOf = (c: Config, round: number) => (round === c.kinds.length ? c.lastMult : 1);

export type Slide = { title: string; lines: string[] };

export const KIND_RULES: Record<Kind, string[]> = {
  stopwatch: [
    "폰에서 시작을 누르고, 목표 시간이 됐다고 생각할 때 정지를 누르세요.",
    "판마다 기회는 한 번! 화면에 흐르는 시간은 안 보여요.",
    "판마다 오차를 더해 누적 오차가 가장 적은 사람이 1등이에요.",
    "기록하지 않으면 큰 벌점을 받아요.",
  ],
  puzzle: [
    "1~6층 아파트에 A~F 여섯 명이 한 층에 한 명씩 살아요. 누가 몇 층인지 맞히세요.",
    "단서는 8개. 판마다 원하는 단서를 1개씩 열 수 있고, 내 폰에만 보여요.",
    "단서를 말로 나누거나 거래해도 돼요. 거짓말도 가능!",
    "정답은 게임 중 딱 한 번 제출해요. 맞힌 층 수가 많은 순, 같으면 먼저 낸 순으로 순위가 정해져요.",
  ],
  zones: [
    "판마다 A 구역(100점)과 B 구역(200점) 중 하나를 고르세요.",
    "같은 구역을 고른 사람끼리 점수를 똑같이 나눠 가져요 (소수점 버림).",
    "고르지 않으면 0점. 누적 점수 순으로 순위가 정해져요.",
  ],
  dilemma: [
    "판마다 먼저 A팀·B팀 중 하나를 고르세요 (안 고르면 인원이 적은 팀).",
    "그다음 내 팀 안에서 협력 또는 배신을 몰래 고릅니다.",
    "모두 협력: 모두 +5 · 일부 배신: 배신자만 +10, 협력자 0 · 모두 배신: 모두 −3",
    "고르지 않으면 협력이에요. 누적 점수 순으로 순위가 정해져요.",
  ],
  scale: [
    "모두 10점으로 시작해요.",
    "판마다 한 사람에게 축복(+3), 다른 한 사람에게 저주(−3)를 줘요. 자기 자신은 안 돼요.",
    "누적 점수 순으로 순위가 정해져요.",
  ],
  hilo: [
    "코인 10개로 시작해요.",
    "화면의 숫자(1~100)보다 다음 숫자가 높을지(HIGH) 낮을지(LOW) 고르고 코인을 거세요.",
    "맞히면 건 만큼 얻고, 틀리면 잃어요. 가장 많이 걸어서 맞힌 사람은 보너스 +3!",
    "코인이 많은 순으로 순위가 정해져요.",
  ],
};

// 입장 단계에서 스크린에 띄우는 전체 룰 슬라이드 (구성에 맞춰 달라짐)
export function gameSlides(c: Config): Slide[] {
  const n = c.kinds.length;
  const pts = gamePoints(10);
  const slides: Slide[] = [
    {
      title: c.manitto ? "엔젤스 플랜 · 마니또마니악" : "엔젤스 플랜",
      lines: [
        `라운드 ${n}개. 라운드마다 미니게임을 하고 순위대로 점수를 받아요.`,
        ...c.kinds.map((k, i) => `라운드 ${i + 1}: ${KIND_LABEL[k]}${i === n - 1 && c.lastMult > 1 ? ` (점수 ${c.lastMult}배)` : ""}`),
      ],
    },
    {
      title: "점수",
      lines: [
        `미니게임 순위대로: 1등 ${pts[0]}점 · 2등 ${pts[1]}점 · 3등 ${pts[2]}점 · 그 외 ${pts[3]}점 · 꼴찌 0점`,
        ...(c.lastMult > 1 ? [`마지막 라운드는 모든 점수가 ${c.lastMult}배!`] : []),
        c.manitto ? "점수는 아래 역할 점수와 합쳐 누적돼요." : `${n}라운드 점수를 모두 더해 1위가 우승해요.`,
      ],
    },
  ];
  if (!c.manitto) return slides;
  return [
    ...slides,
    {
      title: "마니또 · 마니악",
      lines: [
        "모두 몰래 마니또 대상(도울 사람) 1명, 마니악 대상(방해할 사람) 1명을 받아요. 폰에서 확인하세요.",
        "내 마니또 대상이 미니게임 1등이면 +5, 꼴찌면 −3",
        "내 마니악 대상이 꼴찌면 +5, 1등이면 −3",
        "누적 1위: 그 마니또 +3, 마니악 −2 · 누적 꼴찌: 그 마니또 −2, 마니악 +3",
      ],
    },
    {
      title: "추측과 탈락",
      lines: [
        "라운드마다 추측 시간! 한 사람을 골라 그 사람의 마니또 대상과 마니악 대상을 둘 다 맞히면 그 사람은 탈락해요.",
        "맞힌 사람 +8 · 탈락한 사람의 마니악 +10 · 탈락한 사람의 마니또 −5",
        "추측은 안 내도 되고, 누적 순위가 높은 사람부터 판정해요.",
        "탈락하면 점수는 0이 돼요.",
      ],
    },
    {
      title: "부활과 우승",
      lines: [
        "탈락해도 추측은 계속할 수 있어요.",
        "탈락자가 내 마니악 대상의 정체를 맞혀 탈락시키면 부활! (한 번만, 마지막 라운드 제외) 부활하면 3위 점수로 돌아와요.",
        "마지막까지 살아남은 1위가 우승!",
        "우승자를 도운 마니또가 살아 있으면 상품을 반씩 나눠요.",
      ],
    },
  ];
}
