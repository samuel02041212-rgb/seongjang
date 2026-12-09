# 성경나눔장소 (seongjang)

교회 공동체용 성경 묵상·나눔 서비스. 운영: https://www.sda-growth.com (Vercel, 루트 = `web/`, DB = Neon Postgres). 지금 배포는 연습용.

**기획서: `PLAN.md` — 모든 개발은 이 문서 기준.** (앱 메인, 기존 PC 중심 기능은 대부분 폐기 예정)

- `web/` — Next.js 16 App Router + React 19 + Auth.js(카카오 전용) + Prisma 7. PC 웹 화면 + 모든 API
- `mobile/` — Expo 57 앱. `web` API를 Bearer JWT로 호출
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

- 명령: `npm run dev`, `npm run lint`, `npx tsc --noEmit`, `npm run db:migrate`, `npm run db:studio`
- 환경변수: `web/.env.example` 참고. `AUTH_URL`은 로컬에서 항상 `http://localhost:3000`
- `web/.env`를 운영 Neon 주소로 바꾸면 로컬에서 운영 데이터가 바뀜. 스크립트(`db:delete-all-users` 등) 실행 시 특히 주의
- 빌드 검증은 운영 DB를 건드리지 않게 가짜 주소로:
  `$env:DATABASE_URL="postgresql://x:x@127.0.0.1:1/x"; npx next build`
- 인증: `lib/server-auth.ts`의 `auth()`가 웹 쿠키 세션과 앱 Bearer JWT를 둘 다 처리. API 라우트는 이것만 사용
- 가입 흐름: 카카오 로그인 → `/register/kakao` 추가 정보 → `/register/pending` 관리자 승인 (`middleware.ts`)
- 관리자 판별: `isAdminUser()` (`lib/auth-constants.ts`)
- 모바일 브라우저는 `/mobile-unavailable`로 막음 (앱 UA `SeongjangApp`/`Expo`는 예외)
- 색: 포인트 `#ffcd38`. `globals.css` 토큰(`bg-accent`, `text-accent-foreground`, `bg-accent-soft`, `text-ink`, `text-muted`, `border-line`)만 사용
- localStorage 설정값은 `lib/stored-choice.ts`의 `useStoredChoice` 사용

## mobile

- Expo가 크게 바뀌었으므로 코드 작성 전 https://docs.expo.dev/versions/v57.0.0/ 확인
- 명령: `npx expo start`, `npx tsc --noEmit`
- 개발 중엔 로컬 web(`localhost:3000`, Android 에뮬레이터는 `10.0.2.2:3000`)을 호출 (`lib/config.ts`)
- 색은 `useColors()` (`lib/colors.ts`)
