import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  PhoneCall,
  Smartphone,
  Github,
  Download,
  KeyRound,
  FolderSearch,
  UploadCloud,
  CheckCircle2,
  Copy,
  Check,
  Zap,
} from "lucide-react";

const CRM_SPEC = `HS CRM 프로젝트에 붙여넣을 요청서 — "통화 녹음 수신 API 만들어줘"

아래 내용을 HS CRM [Live TKO] 프로젝트 채팅에 그대로 붙여넣으세요:

---
안드로이드 앱이 통화 녹음을 보낼 수신 API를 만들어줘.

1. 엔드포인트: POST /api/public/phone-recordings
   - 무로그인 공개 경로지만, 반드시 Bearer 토큰으로 호출자를 검증할 것
2. 인증: 헤더 "Authorization: Bearer {법인폰 토큰}"
   - 법인폰마다 고유 토큰 발급 (예: "영업1팀 법인폰", "픽박스 영업폰")
   - 토큰은 phone_devices 테이블에 저장하고, 어떤 폰에서 온 통화인지 구분
3. 요청 형식: multipart/form-data
   - file: 녹음 파일 (m4a, 최대 500MB)
   - phone: 상대방 전화번호 또는 연락처 이름 (파일명에서 추출됨)
   - recorded_at: 통화 시각 ISO-8601 (예: 2026-10-14T15:08:20)
   - file_name: 원본 파일명
4. 동작: 기존 voice_inbox 흐름에 그대로 연결
   - 비공개 스토리지 저장 → 전화번호 정규화·고객/딜 매칭 → 자동 전사(STT) + AI 요약 → 법인폰 수신함 표시
5. 응답: 성공 시 200 JSON { "ok": true }, 실패 시 4xx/5xx + 오류 메시지
6. 토큰 발급/관리 화면도 만들어줘. 각 토큰별로 QR 설정 링크를 보여줘:
   callupload://setup?url={CRM주소}&token={토큰}
---`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "통화 녹음 자동 업로드 — 해시스냅 법인폰 앱" },
      {
        name: "description",
        content:
          "법인폰 통화가 끝나면 녹음 파일을 HS CRM으로 자동 전송하는 안드로이드 앱. 설치에서 설정까지 단계별 안내.",
      },
      { property: "og:title", content: "통화 녹음 자동 업로드 — 해시스냅 법인폰 앱" },
      {
        property: "og:description",
        content:
          "법인폰 통화가 끝나면 녹음 파일을 HS CRM으로 자동 전송하는 안드로이드 앱. 설치에서 설정까지 단계별 안내.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
      },
    ],
  }),
  component: GuidePage,
});

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-step text-sm font-bold text-step-foreground">
          {n}
        </span>
        <h2 className="text-lg font-semibold text-card-foreground">{title}</h2>
      </div>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function GuidePage() {
  const [copied, setCopied] = useState(false);

  const copySpec = async () => {
    await navigator.clipboard.writeText(CRM_SPEC);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-2xl px-5 py-10">
          <div className="flex items-center gap-2 text-primary">
            <PhoneCall className="h-5 w-5" />
            <span className="text-sm font-semibold tracking-wide">해시스냅 법인폰</span>
          </div>
          <nav className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground">
              설치 안내
            </span>
            <Link
              to="/app-preview"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Smartphone className="h-3.5 w-3.5" />
              앱 화면 미리보기
            </Link>
            <Link
              to="/download"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Download className="h-3.5 w-3.5" />
              앱 다운로드 · QR
            </Link>
          </nav>
          <h1 className="mt-6 text-3xl font-bold leading-tight text-foreground">
            통화가 끝나면
            <br />
            녹음이 CRM으로 자동 전송
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            직원은 아무것도 누르지 않습니다. 통화가 끝나면 앱이 녹음 파일을 찾아 CRM에 올리고,
            PC에서는 전사와 AI 요약이 바로 뜹니다.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-5 py-8">
        <Step n={1} title="CRM에 수신 주소 만들기 (CRM 프로젝트에서)">
          <p>
            먼저 HS CRM 프로젝트에 "녹음을 받는 주소"를 만들어야 합니다. 아래 요청서를 복사해서
            CRM 프로젝트 채팅에 붙여넣으세요.
          </p>
          <button
            onClick={copySpec}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "복사됨 — CRM 채팅에 붙여넣으세요" : "CRM 요청서 복사하기"}
          </button>
          <details className="rounded-lg border border-border">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-muted-foreground">
              요청서 내용 미리보기
            </summary>
            <pre className="code-block m-3 mt-0">{CRM_SPEC}</pre>
          </details>
        </Step>

        <Step n={2} title="앱 설치 파일(APK) 받기">
          <div className="flex items-start gap-3">
            <Github className="mt-0.5 h-5 w-5 shrink-0 text-foreground" />
            <p>
              이 프로젝트에는 안드로이드 앱 전체 소스코드와 자동 빌드 설정이 들어 있습니다.{" "}
              <strong className="text-foreground">Lovable에서 GitHub 연결</strong>을 눌러 코드를
              올리면, GitHub이 자동으로 APK를 만들어 줍니다.
            </p>
          </div>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Lovable 오른쪽 위 GitHub 버튼 → 저장소 만들기</li>
            <li>GitHub 저장소에서 Actions 탭 열기</li>
            <li>"Build Android APK" 실행 완료 → call-upload-apk 다운로드</li>
            <li>법인폰에 카톡/메일로 보내서 설치 (출처不明 앱 설치 허용 필요)</li>
          </ol>
        </Step>

        <Step n={3} title="법인폰에서 앱 설정하기">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-foreground" />
            <p>앱을 처음 열면 두 가지 권한을 허용해야 합니다. 앱 화면의 "허용하기" 버튼을 누르면 해당 설정으로 바로 이동합니다.</p>
          </div>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>모든 파일 접근 — 녹음 폴더를 읽기 위해 필요</li>
            <li>배터리 최적화 제외 — 백그라운드에서 계속 동작하기 위해 필요</li>
          </ul>
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-foreground" />
            <p>
              CRM에서 발급받은 <strong className="text-foreground">법인폰 토큰</strong>을 입력하고
              "저장하고 시작"을 누르면 끝입니다. CRM의 토큰 화면에 있는 QR 코드를 폰 카메라로
              찍으면 주소와 토큰이 자동으로 입력됩니다.
            </p>
          </div>
          <Link
            to="/app-preview"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Smartphone className="h-4 w-4" />
            이 화면이 어떻게 보이는지 미리보기
          </Link>
        </Step>

        <Step n={4} title="이후 동작 (자동)">
          <div className="grid gap-2">
            {[
              { icon: FolderSearch, text: "통화가 끝나면 삼성 전화 앱이 녹음 파일을 자동 저장" },
              { icon: Zap, text: "앱이 새 파일을 감지한 뒤, 녹음이 끝나고 파일이 완성될 때까지 기다렸다가 전송 (최대 15분 내 자동 확인)" },
              { icon: UploadCloud, text: "파일명의 전화번호·시각과 함께 CRM으로 전송" },
              { icon: CheckCircle2, text: "CRM에서 자동 전사·AI 요약·고객 매칭 — 성공/실패는 폰 알림으로 확인" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 rounded-lg bg-secondary px-4 py-3">
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <span className="text-secondary-foreground">{text}</span>
              </div>
            ))}
          </div>
          <p>
            전송에 실패해도 앱이 알아서 다시 시도합니다. 앱을 열면 최근 전송 목록을 확인할 수
            있습니다.
          </p>
        </Step>

        <section className="rounded-2xl border border-border bg-accent/40 p-5">
          <h2 className="text-lg font-semibold text-accent-foreground">
            앱 완성 전에 먼저 시험해보기 (선택)
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            법인폰에 MacroDroid 같은 매크로 앱을 설치하고, "녹음 폴더에 새 파일 → CRM 주소로
            전송" 규칙 하나만 등록하면 오늘 당장 업로드→전사→매칭이 돌아가는지 확인할 수
            있습니다.
          </p>
        </section>

        <footer className="flex items-center gap-2 pt-4 text-xs text-muted-foreground">
          <Download className="h-3.5 w-3.5" />
          앱 소스코드는 이 프로젝트의 android/ 폴더에, 자동 빌드 설정은 .github/workflows/에
          있습니다.
        </footer>
      </main>
    </div>
  );
}
