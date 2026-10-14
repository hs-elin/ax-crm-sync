# 해시스냅 통화 녹음 자동 업로드 (안드로이드)

삼성 법인폰의 통화 녹음(`/sdcard/Recordings/Call/*.m4a`)을 감시하다가
새 파일이 생기면 HS CRM 수신 API로 자동 전송하는 앱입니다.

## 빌드

- GitHub Actions: 저장소에 푸시하면 `.github/workflows/android-apk.yml`이
  `app-debug.apk`를 아티팩트로 만듭니다.
- 로컬: Android Studio에서 이 폴더를 열고 Build > Build APK.

## 설정

1. 앱 실행 → CRM 주소 + 법인폰 토큰 입력 → "저장하고 시작"
2. 또는 QR 링크 `callupload://setup?url={CRM주소}&token={토큰}` 스캔
3. "모든 파일 접근" + "배터리 최적화 제외" 권한 허용

## 전송 형식

```
POST {CRM주소}/api/public/phone-recordings
Authorization: Bearer {토큰}
Content-Type: multipart/form-data

file        녹음 파일 (m4a)
phone       상대방 전화번호 또는 연락처 이름
recorded_at 통화 시각 (ISO-8601)
file_name   원본 파일명
```
