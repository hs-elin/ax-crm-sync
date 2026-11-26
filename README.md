# 해시스냅 통화 녹음 자동 업로드

삼성 법인폰의 통화 녹음을 감시해 녹음이 끝난 뒤 HS CRM 수신 API로 자동 전송하는
안드로이드 앱입니다. 앱 소스코드는 `android/`에, 자동 빌드 설정은
`.github/workflows/android-apk.yml`에, 설치 안내·다운로드 웹페이지는 `src/`에
있습니다.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/dabad722-7312-4a28-92c5-8ad1aad10d0a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
