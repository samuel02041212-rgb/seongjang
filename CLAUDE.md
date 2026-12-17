# 성경나눔장소 (seongjang)

교회 공동체용 성경 묵상·나눔 서비스. 운영: https://www.sdagrowth.com (Vercel, 루트 = `web/`, DB = Neon Postgres). 지금 배포는 연습용.

**기획서: `PLAN.md` — 모든 개발은 이 문서 기준.** (앱 메인)

- `web/` — Next.js 16 App Router + React 19 + Prisma 7. 모든 API(`app/api`) + 웹 화면(`app/(auth)` 로그인·가입, `app/(site)` 로그인한 화면). 웹 화면은 클라이언트 컴포넌트가 같은 API를 쿠키로 호출(`lib/client.ts`의 `api()`, `components/session.tsx`)
- `mobile/` — Expo 58 앱. `web` API를 `Authorization: Bearer <세션 토큰>`으로 호출
- `docker-compose.yml` — 로컬 Postgres

## 원칙 (최우선)

- 가장 짧고 단순한 해법. 추상화·새 파일·주석·문서는 꼭 필요할 때만.
- 요청 범위 밖 리팩터링 금지. 기존 패턴을 따른다.
- 파일 이름은 kebab-case.
- UI 문구는 한국어.

## 이 PC 환경

Node와 Git은 PATH에 없음. 명령 전에:

```powershell
$env:Path = "D:\프로그램\node;D:\프로그램\Git\cmd;" + $env:Path
```

## web

- 명령: `npm run dev`, `npm run lint`, `npx tsc --noEmit`, `npm run db:migrate`, `npm run db:seed`, `npm run db:studio`
- 환경변수: `web/.env.example` 참고
- `web/.env`를 운영 Neon 주소로 바꾸면 로컬에서 운영 데이터가 바뀜. 주의
- 빌드 검증은 운영 DB를 건드리지 않게 가짜 주소로:
  `$env:DATABASE_URL="postgresql://x:x@127.0.0.1:1/x"; npx next build`
- API 라우트는 `handler()`(`lib/api.ts`)로 감싸고, 에러는 `fail(status, "한국어 문구")`
- 인증: 자체 세션(`Session` 테이블, 토큰은 해시로 저장). `requireUser(req)`(`lib/auth.ts`)가 쿠키와 Bearer를 둘 다 처리하고 프로필·정지 여부도 확인
- 로그인: Apple(앱의 identityToken 검증), 이메일+인증번호. 카카오는 보류(커밋 "Remove Kakao login for now"를 되돌리면 복구)
- 성경 구절은 `lib/bible.ts`(`parseRef`, 저장 형태 `롬8:28-30`). 본문은 개역한글 `public/bible/krv.json`
- 기본 공동체 "성경나눔장소"의 id는 `seongjang` (마이그레이션에서 생성). 관리는 임원·관리자, 다른 공동체는 대표만
- 라운지(새 탭, `app/(lounge)/lounge/`): 말씀 연구(본문·주석·원어 칸 + 나만 보는 연구 노트 `StudyNote`) · 레크레이션(게임 소개 → `/angels`, `/exchange` 새 탭) · 커뮤니티(자료실 `Resource` 임원·관리자가 링크 올림 + 게시판 `BoardPost` 회원 누구나, 신고·차단 포함). 틀은 `Shell lounge`
- 레크레이션(엔젤스·천국 거래소)은 전부 `web/app/(rec)/` 안에 있음 (화면, `api/`, 로직 `_lib/`). 주소는 `/angels`, `/exchange` 그대로. 진행자 = 게임을 만든 사이트 회원(`requireUser`, 게임 표 `owner_id`), 참가자는 로그인 없이 QR → 이름
- 색: 포인트 `#ffcd38`. `globals.css` 토큰(`bg-accent`, `text-accent-foreground`, `bg-accent-soft`, `text-ink`, `text-muted`, `border-line`)만 사용

## mobile

- Expo가 크게 바뀌었으므로 코드 작성 전 https://docs.expo.dev/versions/v58.0.0/ 확인
- 명령: `npx expo start`, `npx tsc --noEmit`
- 개발 중엔 노트북 web(3000번)을 호출. 휴대폰 Expo Go는 노트북 IP를 자동으로 씀 (`lib/config.ts`)
- 서버 호출은 `api()`(`lib/api.ts`), 로그인 상태는 `useSession()`(`components/session.tsx`)
- 색은 `useColors()` (`lib/colors.ts`), 공통 UI는 `components/ui.tsx`
- 브라우저 미리보기: `.claude/launch.json`의 `app-web`(Expo 웹). 개발 중 web API가 CORS를 열어 둠
