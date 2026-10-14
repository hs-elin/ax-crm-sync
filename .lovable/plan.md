# 통화 녹음 자동 업로드 안드로이드 앱 — 이 프로젝트 계획

## 역할 나누기

- **HS CRM [Live TKO] 프로젝트**: 수신 주소(업로드 API) + 법인폰별 토큰 발급 화면. 이 작업은 CRM 프로젝트 안에서 해야 합니다. 이 프로젝트에서는 CRM 코드를 바꿀 수 없습니다.
- **이 프로젝트**: 안드로이드 앱 전체 소스코드 + GitHub 자동 빌드 설정 + 설치/설정 안내 웹페이지.

참고: Lovable은 안드로이드 앱을 직접 실행하거나 APK를 만들지 못합니다. 코드를 이 프로젝트에 모두 작성하고, GitHub에 연결하면 GitHub가 APK를 자동으로 만들어 줍니다.

## 1. 안드로이드 앱 (android/ 폴더)

- 첫 화면: CRM 주소 + 토큰 입력 (QR 스캔 지원) → 한 번만 설정
- 파일 접근 권한 안내 (삼성 '모든 파일 접근' 허용, 배터리 최적화 제외 안내)
- 백그라운드 감시: `/Recordings/Call` 폴더를 주기적으로 확인 + 폰 재부팅 후 자동 재시작
- 새 녹음 발견 시: 파일명에서 전화번호·날짜·시각 추출 → CRM으로 전송
- 실패 시 자동 재시도 (Wi-Fi/데이터 끊김 대비), 중복 전송 방지
- 알림으로 성공/실패 표시, 앱 안에 최근 전송 목록

## 2. GitHub 자동 빌드

- `.github/workflows` 설정 추가 → 코드가 올라가면 APK 자동 생성
- 대표님이 할 일: Lovable에서 GitHub 연결 버튼 클릭 → Actions 탭에서 APK 다운로드

## 3. 안내 웹페이지 (첫 화면)

- 단계별 설치 가이드 (GitHub 연결 → APK 받기 → 법인폰 설치 → 권한 허용 → 토큰 입력)
- 매크로 앱(MacroDroid)으로 먼저 시험해보는 방법
- CRM 프로젝트에 붙여넣을 "수신 API 요청서" (필요한 주소·전송 형식 정리) 복사 버튼

## 기술 세부

- Kotlin + Jetpack Compose, WorkManager(15분 주기 + 즉시 실행), FileObserver 포그라운드 서비스, BOOT_COMPLETED 리시버
- 전송 형식(CRM과 맞춰야 함): `POST {CRM주소}/api/public/phone-recordings`, 헤더 `Authorization: Bearer {토큰}`, multipart 필드 `file`, `phone`, `recorded_at`, `file_name`
- 파일명 정규식: `통화 녹음 (.+?)_(\d{6})_(\d{6})\.m4a` (저장된 연락처 이름일 경우도 처리)
- 보낸 파일 기록은 앱 내부 저장소(Room)에 보관
- Gradle wrapper 포함, GitHub Actions에서 `assembleDebug` 후 APK 아티팩트 업로드
