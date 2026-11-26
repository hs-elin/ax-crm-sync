import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  BatteryFull,
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  RefreshCw,
  Signal,
  UploadCloud,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CRM_URL = "https://crm.hashsnap.com";
const TOKEN = "hs_live_9F2C41B7A0";

type TabId = "first" | "ready" | "history" | "failed" | "notify";

const TABS: { id: TabId; label: string }[] = [
  { id: "first", label: "설치 직후" },
  { id: "ready", label: "설정 완료" },
  { id: "history", label: "전송 내역" },
  { id: "failed", label: "실패 · 재시도" },
  { id: "notify", label: "알림" },
];

const NOTES: Record<TabId, { title: string; lines: string[] }> = {
  first: {
    title: "앱을 처음 열면",
    lines: [
      "CRM 주소와 법인폰 토큰을 넣기 전이라 입력칸이 비어 있습니다.",
      "권한 두 개가 ✗로 보이고, 옆의 '허용하기'를 누르면 그 설정 화면으로 바로 이동합니다.",
      "아직 전송한 녹음이 없으므로 최근 전송 목록도 비어 있습니다.",
    ],
  },
  ready: {
    title: "설정 한 번으로 끝",
    lines: [
      "CRM에서 발급한 법인폰 토큰을 넣고 '저장하고 시작'을 누르면 이 상태가 됩니다.",
      "필수 권한이 모두 ✓로 바뀌고, 자동 업로드 스위치가 켜집니다.",
      "CRM의 토큰 화면 QR 코드를 폰 카메라로 찍으면 주소와 토큰이 이 화면처럼 자동으로 채워집니다.",
      "이 화면에서는 입력칸에 직접 입력해 볼 수도 있습니다.",
    ],
  },
  history: {
    title: "전송 내역",
    lines: [
      "앱을 열면 최근 전송한 녹음이 파일명 그대로 최대 50건까지 나타납니다.",
      "파일명에 상대방 전화번호(또는 연락처 이름)와 통화 시각이 들어 있어 어떤 통화인지 바로 알 수 있습니다.",
      "완료 · 전송 중 · 대기 상태가 각각 다른 표시로 보입니다.",
      "'대기'는 녹음이 아직 끝나지 않았거나 파일 완성을 확인 중인 항목으로, 끝나면 알아서 전송됩니다.",
    ],
  },
  failed: {
    title: "실패해도 알아서 재시도",
    lines: [
      "실패한 항목은 원인과 시도 횟수를 함께 보여줍니다.",
      "앱이 스스로 최대 10회까지 다시 시도하므로 직원이 손을 대지 않습니다.",
      "네트워크가 불안정한 지하·차량 안에서도 기록이 사라지지 않고 이 목록에 남아 있습니다.",
    ],
  },
  notify: {
    title: "결과는 폰 알림으로",
    lines: [
      "녹음이 올라가면 '녹음 업로드 완료' 알림이 뜹니다.",
      "실패하면 '자동 재시도 예정' 알림이 떠서 확인만 하면 됩니다.",
      "알림을 누르면 이 앱 화면이 열립니다.",
      "자동 업로드가 켜져 있고 새 녹음을 확인하고 있다는 상시 알림도 함께 표시됩니다.",
    ],
  },
};

type RowStatus = "done" | "uploading" | "pending" | "failed";
type Row = { file: string; status: RowStatus; meta?: string };

const ROWS: Record<TabId, Row[]> = {
  first: [],
  ready: [{ file: "통화 녹음 01012345678_261014_150820.m4a", status: "done" }],
  history: [
    { file: "통화 녹음 01098765432_261014_151204.m4a", status: "uploading" },
    { file: "통화 녹음 01012345678_261014_150820.m4a", status: "done" },
    { file: "통화 녹음 홍길동 이사_261014_143102.m4a", status: "done" },
    { file: "통화 녹음 01055554444_261014_112015.m4a", status: "done" },
    { file: "통화 녹음 01022223333_261014_094510.m4a", status: "pending" },
  ],
  failed: [
    {
      file: "통화 녹음 0234567890_261014_135011.m4a",
      status: "failed",
      meta: "네트워크 오류 (타임아웃)",
    },
    { file: "통화 녹음 01012345678_261014_150820.m4a", status: "done" },
    { file: "통화 녹음 김철수 팀장_261014_102033.m4a", status: "failed", meta: "파일 없음" },
  ],
  notify: [{ file: "통화 녹음 01012345678_261014_150820.m4a", status: "done" }],
};

export const Route = createFileRoute("/app-preview")({
  head: () => ({
    meta: [
      { title: "앱 화면 미리보기 — 해시스냅 통화 녹음 자동 업로드" },
      {
        name: "description",
        content:
          "법인폰에 설치되는 통화 녹음 자동 업로드 앱의 화면을 상태별로 미리 봅니다. 설치 직후, 설정 완료, 전송 내역, 실패·재시도, 알림 화면.",
      },
      {
        property: "og:title",
        content: "앱 화면 미리보기 — 해시스냅 통화 녹음 자동 업로드",
      },
      {
        property: "og:description",
        content:
          "법인폰에 설치되는 앱이 실제로 어떻게 보이는지 상태별로 확인하세요.",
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
  component: AppPreviewPage,
});

function AppPreviewPage() {
  const [tab, setTab] = useState<TabId>("first");
  const note = NOTES[tab];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-5xl px-5 py-8">
          <nav className="flex flex-wrap gap-2 text-sm">
            <Link
              to="/"
              className="rounded-full border border-border px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              설치 안내
            </Link>
            <span className="rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground">
              앱 화면 미리보기
            </span>
          </nav>
          <h1 className="mt-5 text-2xl font-bold leading-tight text-foreground sm:text-3xl">
            법인폰에 설치되면 이런 화면입니다
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            실제 앱과 같은 문구·같은 순서로 만든 미리보기입니다. 아래 탭을 눌러
            설치 직후부터 전송 성공·실패까지 각 상태에서 폰에 어떻게 보이는지
            확인하세요.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        <div
          role="tablist"
          aria-label="앱 화면 상태"
          className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-1.5"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <div className="flex justify-center lg:sticky lg:top-6">
            <PhoneFrame overlay={tab === "notify" ? <NotificationShade /> : null}>
              <AppScreen key={tab} tab={tab} />
            </PhoneFrame>
          </div>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg font-semibold text-card-foreground">{note.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              {note.lines.map((line) => (
                <li key={line} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <p className="mt-5 rounded-lg border border-border bg-secondary px-4 py-3 text-xs leading-relaxed text-secondary-foreground">
              미리보기 화면은 실제 앱(Compose 화면)의 구성을 그대로 옮긴 것입니다.
              실제 폰에서는 안드로이드 배경화면 색에 따라 버튼 색이 달라 보일 수
              있습니다.
            </p>

            <Link
              to="/"
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
              설치 안내로 돌아가기
            </Link>
          </section>
        </div>
      </main>
    </div>
  );
}

function PhoneFrame({
  children,
  overlay,
}: {
  children: React.ReactNode;
  overlay?: React.ReactNode;
}) {
  return (
    <div className="w-full max-w-[340px] rounded-[2.6rem] border border-border bg-md-device p-2.5 shadow-2xl">
      <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[2.1rem] bg-md-surface">
        <StatusBar />
        <div className="flex-1 overflow-hidden px-4">{children}</div>
        <NavBar />
        {overlay && <div className="absolute inset-0 z-[5] bg-md-device/70" />}
        {overlay}
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="relative z-30 flex items-center justify-between bg-md-surface px-5 pb-1 pt-3 text-[10px] font-semibold text-md-on-surface">
      <span>15:08</span>
      <span className="flex items-center gap-1.5">
        <Signal className="h-3 w-3" />
        <Wifi className="h-3 w-3" />
        <BatteryFull className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

function NavBar() {
  return (
    <div className="flex justify-center py-2">
      <div className="h-1 w-24 rounded-full bg-md-on-surface/30" />
    </div>
  );
}

function AppScreen({ tab }: { tab: TabId }) {
  const configured = tab !== "first";
  const editable = tab === "ready";
  const [url, setUrl] = useState(configured ? CRM_URL : "");
  const [tok, setTok] = useState(configured ? TOKEN : "");
  const [on, setOn] = useState(configured);

  const canSave = url.trim().length > 0 && tok.trim().length > 0;

  return (
    <div className="flex h-full flex-col gap-3.5 pt-1">
      <h2 className="text-[15px] font-semibold text-md-on-surface">
        통화 녹음 자동 업로드
      </h2>

      <Field
        label="CRM 주소 (예: https://crm.hashsnap.com)"
        value={url}
        onChange={setUrl}
        readOnly={!editable}
        placeholder="https://crm.hashsnap.com"
      />
      <Field
        label="법인폰 토큰"
        value={tok}
        onChange={setTok}
        readOnly={!editable}
        placeholder="CRM에서 발급한 토큰"
      />

      <div className="flex items-center gap-2">
        <span
          className={cn(
            "rounded-full px-4 py-2 text-[12px] font-medium",
            canSave ? "bg-md-primary text-md-on-primary" : "bg-md-on-surface/12 text-md-on-surface-variant",
          )}
        >
          저장하고 시작
        </span>
        <span className="rounded-full border border-md-outline px-4 py-2 text-[12px] font-medium text-md-primary">
          지금 확인
        </span>
      </div>

      <div className="flex items-center">
        <span className="flex-1 text-[12px] text-md-on-surface">자동 업로드</span>
        <Switch on={on} onToggle={() => setOn(!on)} />
      </div>

      <Divider />

      <p className="text-[12px] font-semibold text-md-on-surface">필수 권한</p>
      <PermissionLine label="모든 파일 접근 (녹음 폴더 읽기)" ok={configured} />
      <PermissionLine label="배터리 최적화 제외 (백그라운드 동작)" ok={configured} />
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-md-primary">
        <RefreshCw className="h-3 w-3" />
        권한 상태 새로고침
      </p>

      <Divider />

      <p className="text-[12px] font-semibold text-md-on-surface">최근 전송</p>
      <div className="flex-1 space-y-2.5 overflow-hidden">
        {ROWS[tab].length === 0 && (
          <p className="text-[11px] text-md-on-surface-variant">
            아직 전송 기록이 없습니다.
          </p>
        )}
        {ROWS[tab].map((row) => (
          <UploadRow key={row.file} row={row} />
        ))}
      </div>

    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  readOnly,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  readOnly: boolean;
  placeholder: string;
}) {
  return (
    <label className="relative block rounded-lg border border-md-outline px-3 pb-2 pt-2.5">
      <span className="absolute -top-1.5 left-2.5 bg-md-surface px-1 text-[9px] text-md-on-surface-variant">
        {label}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={readOnly}
        placeholder={placeholder}
        className={cn(
          "w-full bg-transparent text-[12px] text-md-on-surface outline-none placeholder:text-md-on-surface-variant/60",
          readOnly && "cursor-default",
        )}
      />
    </label>
  );
}

function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        "flex h-[24px] w-[46px] items-center rounded-full border-2 px-1 transition-colors",
        on ? "border-md-primary bg-md-primary" : "border-md-outline bg-md-surface-container-high",
      )}
    >
      <span
        className={cn(
          "rounded-full transition-transform",
          on ? "translate-x-[20px] h-4 w-4 bg-md-on-primary" : "translate-x-0 h-3 w-3 bg-md-outline",
        )}
      />
    </button>
  );
}

function Divider() {
  return <div className="h-px w-full bg-md-outline/30" />;
}

function PermissionLine({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {ok ? (
        <CircleCheck className="h-3.5 w-3.5 shrink-0 text-md-success" />
      ) : (
        <CircleAlert className="h-3.5 w-3.5 shrink-0 text-md-error" />
      )}
      <span className="flex-1 text-[11px] text-md-on-surface">{label}</span>
      {!ok && (
        <span className="rounded-full px-2 py-1 text-[10px] font-medium text-md-primary">
          허용하기
        </span>
      )}
    </div>
  );
}

function UploadRow({ row }: { row: Row }) {
  const status =
    row.status === "done"
      ? { icon: CircleCheck, text: "완료", color: "text-md-success" }
      : row.status === "uploading"
        ? { icon: Clock, text: "전송 중", color: "text-md-primary" }
        : row.status === "failed"
          ? {
              icon: CircleX,
              text: `실패 (3회)${row.meta ? ` ${row.meta}` : ""}`,
              color: "text-md-error",
            }
          : { icon: Clock, text: "대기", color: "text-md-on-surface-variant" };

  return (
    <div className="rounded-lg bg-md-surface-container px-3 py-2">
      <p className="truncate text-[11px] text-md-on-surface">{row.file}</p>
      <p className={cn("mt-0.5 flex items-center gap-1.5 text-[10px]", status.color)}>
        <status.icon className="h-3 w-3 shrink-0" />
        {status.text}
      </p>
    </div>
  );
}

function NotificationShade() {
  const items = [
    {
      title: "녹음 업로드 완료",
      body: "통화 녹음 01012345678_261014_150820.m4a",
      icon: CircleCheck,
      tint: "text-md-success",
    },
    {
      title: "녹음 업로드 실패 — 자동 재시도 예정",
      body: "통화 녹음 0234567890_261014_135011.m4a · 네트워크 오류",
      icon: CircleX,
      tint: "text-md-error",
    },
    {
      title: "통화 녹음 자동 업로드",
      body: "자동 업로드 켜짐 · 새 녹음 확인 중",
      icon: UploadCloud,
      tint: "text-md-on-surface-variant",
    },
  ];

  return (
    <div className="absolute inset-x-0 top-[30px] z-10 space-y-2 rounded-b-[1.6rem] bg-md-surface-container-high/95 p-3 backdrop-blur">
      <p className="px-1 text-[10px] font-semibold text-md-on-surface-variant">
        알림
      </p>
      {items.map((item) => (
        <div key={item.title} className="rounded-xl bg-md-surface p-3">
          <div className="flex items-center gap-1.5 text-[9px] text-md-on-surface-variant">
            <UploadCloud className="h-2.5 w-2.5" />
            <span>통화 녹음 자동 업로드</span>
            <span className="ml-auto">방금</span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-md-on-surface">
            <item.icon className={cn("h-3 w-3 shrink-0", item.tint)} />
            {item.title}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-md-on-surface-variant">
            {item.body}
          </p>
        </div>
      ))}
    </div>
  );
}
