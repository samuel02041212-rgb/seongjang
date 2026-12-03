# 성경나눔장소 모바일 앱 개발 계획

웹(`web/`) API·인증을 재사용하는 **Expo + TypeScript** 네이티브 클라이언트.  
모바일 웹은 차단됨 → 앱이 모바일 유일 진입점.

---

## 기술 스택

| 항목 | 선택 |
|------|------|
| 프레임워크 | Expo (React Native) + TypeScript |
| 빌드·배포 | EAS Build |
| API | 기존 `https://www.sda-growth.com/api/*` |
| 인증 | 카카오 SDK → 서버 모바일 JWT (쿠키 세션 X) |
| 카메라·사진 | `expo-image-picker` (1차), 필요 시 `expo-camera` |
| 네비게이션 | React Navigation (하단 탭 4개) |

**하지 않는 것 (1차):** WebView로 웹 감싸기, 웹 UI 그대로 이식

---

## 크로스플랫폼 개발 원칙 (필수 준수)

Android 먼저 개발 → iOS는 같은 코드베이스로 이어감. 아래 규칙을 **처음부터** 지킨다.

| # | 원칙 | 이유 |
|---|------|------|
| 1 | **Expo 공식 API만** (`expo-image-picker`, `expo-router`, `expo-file-system` 등) | 네이티브 모듈 직접 건드리면 iOS 작업·유지보수 급증 |
| 2 | **플랫폼 분기 최소화** — `Platform.OS === 'ios'` 남발 금지 | 분기 많을수록 iOS 맞출 때 버그·누락 증가 |
| 3 | **Safe Area** — `react-native-safe-area-context` (`SafeAreaProvider`, `SafeAreaView`) 처음부터 | 노치·홈 인디케이터 iOS 레이아웃 깨짐 방지 |
| 4 | **권한 문구** — `app.json` / `app.config.ts`에 Android·iOS **둘 다** | 카메라·사진 라이브러리 심사·런타임 권한 |
| 5 | **카카오** — Android·iOS 콘솔 설정을 아래 표에 맞춰 **처음부터 문서화** | 나중에 iOS 붙일 때 재작업 방지 |

### 카카오 콘솔 체크리스트 (개발 시 갱신)

| 플랫폼 | 항목 | 값 (확정 후 기입) |
|--------|------|-------------------|
| Android | 패키지명 | |
| Android | 키 해시 (debug/release) | |
| Android | Redirect URI | `seongjang://oauth` |
| iOS | Bundle ID | `com.percent.seongjang` |
| iOS | Redirect URI (커스텀 스킴) | `seongjang://oauth` |
| 공통 | 네이티브 앱 키 / REST API 키 구분 | REST API 키 → `EXPO_PUBLIC_KAKAO_REST_API_KEY` |

### 권한 문구 예시 (`app.config.ts`)

- **카메라:** 게시글에 사진을 촬영해 첨부하기 위해 사용합니다.
- **사진 라이브러리:** 게시글에 사진을 선택해 첨부하기 위해 사용합니다.

---

## 개발 환경: Windows + iPhone (Mac 없이)

**맥북은 필수 아님.** Windows PC만으로 Android·iOS 개발·테스트·스토어 출시 가능 (Expo + EAS).

| 목적 | Windows에서 방법 |
|------|------------------|
| 일상 개발·핫 리로드 | `npx expo start` → **Expo Go** (Android/iPhone) 또는 개발 빌드 |
| Android 실기기 | USB 디버깅 또는 Expo Go |
| **iPhone 테스트** | Expo Go 또는 **EAS development build** + TestFlight |
| Android 스토어 빌드 | `eas build --platform android` (클라우드) |
| **iOS 스토어 빌드** | `eas build --platform ios` (클라우드, Mac 불필요) |
| App Store 제출 | `eas submit` (브라우저 + Apple Developer 계정) |

**필요한 것**

- Windows PC (현재 환경)
- **iPhone 1대** — iOS 실기기 테스트·TestFlight
- **Apple Developer Program** ($99/년) — iOS 배포 시
- **Google Play Console** ($25 일회) — Android 배포 시
- (선택) Android 폰 — Android 전용 테스트

**Mac이 있으면 좋은 경우 (필수 아님)**

- iOS 시뮬레이터로 빠른 UI 확인
- 네이티브 iOS 이슈 깊은 디버깅

**전략:** Android에서 화면·기능 완성 → `eas build`로 iOS 빌드 → iPhone/TestFlight에서 검증 → 스토어 제출.

---

## MVP 기능 (4가지 + 핵심)

| # | 기능 | 설명 |
|---|------|------|
| 1 | 게시글 보기 | 메인 피드 목록·상세 |
| 2 | 게시글 작성 | **카메라/갤러리 → 사진 → 바로 게시** (최우선) |
| 3 | 소그룹 게시글 | 내 소그룹 선택 → 해당 그룹 피드만 |
| 4 | 마이페이지 | 프로필 보기·수정 |

**1차에서 제외:** 채팅, 말씀묵상 에디터, 커뮤니티, 관리자, 북마크, 공지 투어 등

**핵심 가치:** 앱 실행 후 **찍고 → 올리기**까지 최소 탭 수 (목표 3탭 이내).

---

## 화면 구성 (모바일 전용)

```
[로그인] 카카오
    ↓
[가입 추가정보] / [승인 대기]  (웹과 동일 정책)
    ↓
┌──────────────────────────────┐
│  홈(피드) | 쓰기 | 소그룹 | 나 │
└──────────────────────────────┘
```

| 탭 | 화면 |
|----|------|
| 홈 | 전체 피드 목록 → 게시글 상세 |
| 쓰기 | 카메라/갤러리 우선, 미리보기, 본문(선택), 게시 대상(전체/소그룹) |
| 소그룹 | 소그룹 목록 → 그룹 피드 |
| 나 | 프로필 보기·수정 |

### 쓰기 탭 플로우 (최우선 UX)

1. 쓰기 탭 또는 앱 진입 → 카메라 / 갤러리
2. 촬영·선택 → 미리보기 (자르기·회전은 2차)
3. 본문(선택) + **전체 피드 / 소그룹** 선택
4. 업로드 → 피드 반영

웹의 긴 묵상 폼이 아닌 **사진 + 짧은 글 + 게시 위치** 중심.

---

## 개발 단계

### 1단계: 화면 + 기능 (MVP end-to-end)

**완료 기준:** 로그인 → 사진 찍어 게시 → 홈/소그룹에서 확인 → 마이페이지 수정.

| 순서 | 작업 |
|------|------|
| 1 | `mobile/` Expo 프로젝트, 탭 네비 (홈·쓰기·소그룹·나) |
| 2 | 목업 UI (쓰기 탭 = 큰 카메라 버튼) |
| 3 | API 클라이언트, `API_BASE_URL` |
| 4 | 모바일 인증 API 연동 (카카오 SDK → JWT) |
| 5 | 카메라/갤러리 → `/api/upload` → `POST /api/posts` |
| 6 | `GET /api/posts` 피드·상세 |
| 7 | `GET /api/groups/mine` + 그룹 피드 |
| 8 | `GET/PATCH /api/me` 마이페이지 |

### 2단계: 로그인·계정·안정화

- 가입 → 추가정보 → 관리자 승인 (웹과 동일)
- 승인 전: 대기 화면만
- 자동 로그인: refresh token
- 로그아웃 / 카카오 계정 전환
- 업로드 전 이미지 리사이즈·압축 (앱 측)

### 3단계: 심사 준비

| 항목 | 내용 |
|------|------|
| 정책 | 개인정보처리방침 URL (웹 `/privacy` 등) |
| 스토어 자료 | 이름, 설명, 아이콘 1024, 스플래시, 스크린샷 |
| 권한 문구 | 카메라·사진: 게시글 첨부 목적 (iOS Info.plist, Android) |
| 계정 | Apple Developer, Google Play Console |
| 카카오 | iOS Bundle ID, Android 패키지·키해시, 앱 스킴 redirect |
| 심사 | 테스트용 승인 완료 계정 안내 |
| (선택) | Sentry 크래시 리포팅 |

### 4단계: 스토어 출시

1. EAS Build — Android AAB, iOS IPA
2. 내부 테스트 (TestFlight / Play 내부)
3. 실기기: 카메라·업로드·소그룹·승인 계정 검증
4. 프로덕션 제출 (Android 보통 먼저, iOS 심사 1~3일)
5. (선택) 웹 `mobile-unavailable` 페이지에 스토어 링크

---

## 백엔드 작업 (web/, 앱과 병행)

웹 Auth.js **쿠키 세션은 앱에서 사용 불가**. 앱 전용 레이어 필요.

```
[앱] 카카오 SDK → POST /api/auth/mobile/kakao → JWT
[앱] Authorization: Bearer <token> → 기존 /api/*
```

| 작업 | 설명 |
|------|------|
| `POST /api/auth/mobile/kakao` | 카카오 토큰/code → 앱 JWT 발급 |
| `POST /api/auth/mobile/refresh` | 토큰 갱신 |
| `POST /api/auth/mobile/logout` | 무효화 |
| API `auth()` | Bearer 토큰 지원 추가 |
| 미들웨어 | UA `SeongjangApp/...` 는 모바일 웹 차단 예외 |
| (선택) DB | RefreshToken / DeviceSession |

### 카카오 개발자 콘솔

- Android: 패키지명 + 키 해시
- iOS: Bundle ID
- Redirect: `seongjang://oauth/kakao` 등 커스텀 스킴
- 네이티브 앱 키 vs REST API 키 구분

---

## 카메라 → 게시 기술 플로우

```
[카메라/갤러리]
  → [앱: 리사이즈·JPEG 압축]
  → POST /api/upload
  → image URL
  → POST /api/posts { content, images?, groupId? }
  → 홈 또는 소그룹 피드 갱신
```

- 1차: `expo-image-picker` (카메라 + 갤러리)
- 업로드 중 본문 입력 가능 (체감 속도)
- 소그룹 게시: `groupId` 필드 (웹 API 스펙 확인 후 맞춤)

---

## 사용 API (MVP)

| 용도 | API |
|------|-----|
| 로그인 | `POST /api/auth/mobile/kakao` (신규) |
| 가입 | `POST /api/register/kakao` |
| 피드 | `GET /api/posts` |
| 상세 | `GET /api/posts/[id]` |
| 작성 | `POST /api/posts` |
| 업로드 | `POST /api/upload` |
| 소그룹 목록 | `GET /api/groups/mine` |
| 그룹 피드 | 그룹별 posts API (웹과 동일 경로 확인) |
| 내 정보 | `GET/PATCH /api/me` |

---

## 레포 구조 (목표)

```
seongjang/
  web/              기존 Next.js (API + PC 웹)
  mobile/           Expo 앱 (이 폴더)
    PLAN.md         본 문서
  packages/         (선택) 공유 TypeScript 타입
```

---

## 일정 감각 (참고)

| 구간 | 기간 |
|------|------|
| 기획·와이어프레임 (쓰기 탭 중심) | ~1주 |
| 백엔드 모바일 인증 + Bearer | 1~2주 |
| Expo + 로그인 + 카메라→게시 | 2~3주 |
| 피드·소그룹·마이페이지 | 1~2주 |
| 심사·스토어 | 2~3주 |

---

## 다음 코드 작업 순서

1. ~~`mobile/` Expo + 탭 4개(홈·쓰기·소그룹·나)~~ ✅
2. ~~`web/` — `/api/auth/mobile/kakao` + Bearer 인증~~ ✅
3. ~~앱 카카오 로그인 화면~~ ✅
4. 카메라 → upload → posts E2E
5. 피드 · 소그룹 · 마이페이지 (로그인 후 피드 확인)

---

## 버전·환경

- 웹 현재: `1.0.0` (`web/package.json`)
- 앱 출시 시 웹과 메이저 버전 맞추기 권장
- API Base: `https://www.sda-growth.com` (prod), 로컬 개발 시 `web` dev server
