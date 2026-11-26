import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { Download, Smartphone, ShieldCheck, QrCode, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/download")({
  head: () => ({
    meta: [
      { title: "앱 다운로드 — 해시스냅 법인폰 통화 녹음 앱" },
      {
        name: "description",
        content:
          "법인폰 통화 녹음 자동 업로드 앱을 다운로드하세요. QR 코드를 스캔하거나 버튼을 눌러 APK를 바로 설치할 수 있습니다.",
      },
      { property: "og:title", content: "앱 다운로드 — 해시스냅 법인폰 통화 녹음 앱" },
      {
        property: "og:description",
        content:
          "QR 코드를 스캔하거나 버튼을 눌러 통화 녹음 자동 업로드 앱을 바로 다운로드하세요.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DownloadPage,
});

const APK_PATH = "/app-debug.apk";

function DownloadPage() {
  const [apkUrl, setApkUrl] = useState<string | null>(null);

  useEffect(() => {
    setApkUrl(window.location.origin + APK_PATH);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="glow-grid pointer-events-none absolute inset-0" />

      <main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-14 px-6 py-16 lg:flex-row lg:gap-20">
        {/* Left: copy + download */}
        <section className="flex max-w-md flex-col items-center text-center lg:items-start lg:text-left">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            설치 안내로 돌아가기
          </Link>

          <div className="animate-float-slow mb-8 flex size-20 items-center justify-center rounded-3xl bg-secondary accent-glow">
            <Smartphone className="size-10 text-primary" strokeWidth={1.75} />
          </div>

          <p className="mb-3 text-sm font-semibold tracking-widest text-primary uppercase">
            해시스냅 법인폰 앱
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            앱 다운로드
          </h1>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            법인폰 카메라로 QR 코드를 스캔하거나 버튼을 누르면 통화 녹음 자동
            업로드 앱이 바로 다운로드됩니다.
          </p>

          <a
            href={APK_PATH}
            download="app-debug.apk"
            className="accent-glow mt-9 inline-flex items-center gap-3 rounded-2xl bg-primary px-8 py-4 text-lg font-bold text-primary-foreground transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
          >
            <Download className="size-5" />
            APK 다운로드
          </a>

          <div className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" />
            <span>app-debug.apk · 약 10MB · Android</span>
          </div>

          <p className="mt-6 rounded-xl border border-border bg-card/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            설치 전 휴대폰 설정에서 "출처를 알 수 없는 앱 설치"를 허용해 주세요.
            설치 후에는 설치 안내 페이지의 3단계(권한 허용·토큰 입력)를 따라주세요.
          </p>

          <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">注意:</strong> 지금 올라 있는 APK는
            "녹음이 끝나기 전에 파일을 보내는" 옛버전입니다. GitHub Actions에서 새로
            빌드한 app-debug.apk로 이 파일을 교체하기 전까지는 이 구버전이
            다운로드됩니다.
          </p>
        </section>

        {/* Right: QR card */}
        <section className="flex flex-col items-center">
          <div className="rounded-3xl border border-border bg-card p-8 shadow-2xl">
            <div className="mb-5 flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground">
              <QrCode className="size-4 text-primary" />
              법인폰 카메라로 스캔하세요
            </div>
            <div className="rounded-2xl bg-white p-5">
              {apkUrl ? (
                <QRCode value={apkUrl} size={220} level="M" />
              ) : (
                <div className="size-[220px] animate-pulse rounded-lg bg-muted" />
              )}
            </div>
            <p className="mt-5 max-w-[220px] text-center text-xs break-all text-muted-foreground">
              {apkUrl ?? "…"}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
