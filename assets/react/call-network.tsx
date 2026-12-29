"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Search = (props: IconProps) => <Icon {...props}><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type NetworkAttempt = {
  start: number;
  duration: number;
  code?: number;
  error?: string;
};

export type NetworkCall = {
  id: string;
  name: string;
  detail?: string;
  kind: "llm" | "tool";
  status: "queued" | "running" | "done" | "failed";
  agent: string;
  start: number;
  end?: number;
  phases?: { queued?: number; waiting?: number };
  tokensIn?: number;
  tokensOut?: number;
  bytes?: number;
  code?: number;
  icon?: ReactNode;
  request?: unknown;
  response?: unknown;
  error?: string;
  retries?: NetworkAttempt[];
};

export type NetworkAgent = {
  id: string;
  name: string;
  color?: string;
};

const TCN_PALETTE = [
  "#3b82f6",
  "#ec4899",
  "#a855f7",
  "#06b6d4",
  "#f97316",
  "#22c55e",
];

const TCN_STATUS_COLOR: Record<string, string> = {
  queued: "var(--ui-tcn-muted)",
  running: "var(--ui-tcn-blue)",
  done: "var(--ui-tcn-green)",
  failed: "var(--ui-tcn-red)",
};

const TCN_STATUS_NAME = { queued: "Queued", running: "Running", done: "Done", failed: "Failed" };

const TCN_KIND_NAME = { llm: "Model", tool: "Tool" };

/** Every text the component writes itself. */
export type CallNetworkLabels = {
  title: string;
  all: string;
  kinds: Record<NetworkCall["kind"], string>;
  statuses: Record<NetworkCall["status"], string>;
  filter: string;
  empty: string;
  call: string;
  timeline: string;
  tokens: string;
  size: string;
  status: string;
  took: string;
  agent: string;
  kind: string;
  start: string;
  queued: string;
  waiting: string;
  tokensIn: string;
  tokensOut: string;
  attempt: (n: number) => string;
  request: string;
  response: string;
  error: string;
  more: string;
  less: string;
  time: (ms: number) => string;
};

const LABELS: CallNetworkLabels = {
  title: "Tool calls",
  all: "All",
  kinds: TCN_KIND_NAME,
  statuses: TCN_STATUS_NAME,
  filter: "Filter…",
  empty: "No calls match.",
  call: "Call",
  timeline: "Timeline",
  tokens: "Tokens",
  size: "Size",
  status: "Status",
  took: "Took",
  agent: "Agent",
  kind: "Kind",
  start: "Start",
  queued: "Queued for",
  waiting: "Waited",
  tokensIn: "Tokens in",
  tokensOut: "Tokens out",
  attempt: (n) => `Attempt ${n}`,
  request: "Request",
  response: "Response",
  error: "Error",
  more: "Show all",
  less: "Collapse",
  time: tcnMs,
};

const TCN_KIND_COLOR: Record<string, string> = {
  llm: "#6366f1",
  tool: "#14b8a6",
};

function tcnAgentColor(agents: NetworkAgent[], id: string): string {
  const a = agents.find((x) => x.id === id);
  if (a?.color) return a.color;
  const i = agents.findIndex((x) => x.id === id);
  return TCN_PALETTE[(i < 0 ? 0 : i) % TCN_PALETTE.length];
}

function tcnMs(v: number) {
  if (v >= 10_000) return `${(v / 1000).toFixed(1)}s`;
  if (v >= 1000) return `${(v / 1000).toFixed(2)}s`;
  return `${Math.round(v)}ms`;
}

function tcnBytes(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}MB`;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}KB`;
  return `${v}B`;
}

function tcnJson(v: unknown): string {
  if (typeof v === "string") {
    try {
      return JSON.stringify(JSON.parse(v), null, 2);
    } catch {
      return v;
    }
  }
  return JSON.stringify(v, null, 2);
}

function tcnHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function tcnPixelRows(seed: string, n: number): boolean[] {
  let h = tcnHash(seed);
  const out: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    out.push((h & 3) !== 0);
  }
  return out;
}

const TCN_CSS = `
.ui-tcn, .ui-tcn * { box-sizing: border-box; }
:where(.ui-tcn :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tcn {
  width: 100%;
  --ui-tcn-surface: var(--jk-surface, #ffffff);
  --ui-tcn-border: var(--jk-line-strong, #e4e4e7);
  --ui-tcn-ink: var(--jk-ink, #18181b);
  --ui-tcn-muted: var(--jk-sub, #71717a);
  --ui-tcn-focus: var(--jk-focus, #2563eb);
  --ui-tcn-blue: var(--jk-blue, #2563eb);
  --ui-tcn-green: var(--jk-green-text, #15803d);
  --ui-tcn-red: var(--jk-red-text, #c81e1e);
  --ui-tcn-primary: var(--jk-primary, #18181b);
  --ui-tcn-on-primary: var(--jk-on-primary, #ffffff);
  --ui-tcn-tint: var(--jk-primary-tint, #e6f8e8);
  --ui-tcn-pt: var(--jk-primary-text, #0a7d17);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tcn {
  --ui-tcn-surface: var(--jk-surface, #18181b);
  --ui-tcn-border: var(--jk-line-strong, #3f3f46);
  --ui-tcn-ink: var(--jk-ink, #fafafa);
  --ui-tcn-muted: var(--jk-sub, #a1a1aa);
  --ui-tcn-focus: var(--jk-focus, #60a5fa);
  --ui-tcn-blue: var(--jk-blue, #60a5fa);
  --ui-tcn-green: var(--jk-green-text, #4ade80);
  --ui-tcn-red: var(--jk-red-text, #f87171);
  --ui-tcn-primary: var(--jk-primary, #fafafa);
  --ui-tcn-on-primary: var(--jk-on-primary, #18181b);
  --ui-tcn-tint: var(--jk-primary-tint, #233025);
  --ui-tcn-pt: var(--jk-primary-text, #64c563);
}
.ui-tcn {
  border: 1px solid var(--ui-tcn-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tcn-surface);
  color: var(--ui-tcn-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
}
.ui-tcn__bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  padding: 7px 10px;
  border-bottom: 1px solid var(--ui-tcn-border);
}
.ui-tcn__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  margin-right: auto;
}
.ui-tcn__sep { width: 1px; height: 16px; background: var(--ui-tcn-border); }
.ui-tcn__search:focus-within, .ui-tcn .ui-tcn__chip:focus-visible, .ui-tcn .ui-tcn__hbtn:focus-visible { outline: 2px solid var(--ui-tcn-focus); outline-offset: 1px; }
.ui-tcn__row:focus-visible { outline: 2px solid var(--ui-tcn-focus); outline-offset: -2px; }
.ui-tcn__scroll { overflow-x: auto; }
.ui-tcn__table { min-width: 620px; }
.ui-tcn__search {
  display: flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--ui-tcn-border);
  border-radius: var(--jk-radius-xs, 6px);
  padding: 3px 7px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-ink);
  background: transparent;
  min-width: 130px;
}
.ui-tcn .ui-tcn__search input:focus-visible { outline: none; }
.ui-tcn__search svg {
  color: var(--ui-tcn-muted);
  flex-shrink: 0;
}
.ui-tcn__search input {
  border: 0;
  background: transparent;
  outline: none;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-ink);
  width: 100%;
  font-family: inherit;
}
.ui-tcn .ui-tcn__chip {
  border: 1px solid var(--ui-tcn-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: transparent;
  color: var(--ui-tcn-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 550;
  padding: 3px 8px;
  cursor: pointer; min-height: 24px;
}
.ui-tcn .ui-tcn__chip[data-sel] {
  border-color: transparent;
  color: var(--ui-tcn-pt);
  background: var(--ui-tcn-tint); font-weight: 650;
}
.ui-tcn__head {
  display: grid;
  grid-template-columns: 18px minmax(0, 1.4fr) minmax(0, 1fr) 84px 56px 72px 64px;
  gap: 6px;
  padding: 4px 10px;
  border-bottom: 1px solid var(--ui-tcn-border);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-tcn-muted);
}
.ui-tcn .ui-tcn__hbtn {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 0 0;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 3px;
}
.ui-tcn .ui-tcn__hbtn[data-dir] {
  color: var(--ui-tcn-ink);
}
.ui-tcn__hend { display: flex; justify-content: flex-end; }
.ui-tcn__rows {
  overflow-y: auto;
}
.ui-tcn__row {
  display: grid;
  grid-template-columns: 18px minmax(0, 1.4fr) minmax(0, 1fr) 84px 56px 72px 64px;
  gap: 6px;
  align-items: center;
  padding: 4px 10px;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-tcn-border) 55%, transparent);
  font-size: var(--jk-text-caption, 11px);
  cursor: pointer;
}
.ui-tcn__row:hover {
  background: color-mix(in srgb, var(--ui-tcn-muted) 6%, transparent);
}
.ui-tcn__row[data-open] {
  background: color-mix(in srgb, var(--ui-tcn-muted) 9%, transparent);
}
.ui-tcn__px {
  display: grid;
  grid-template-columns: repeat(3, 4px);
  grid-auto-rows: 4px;
  gap: 1px;
}
.ui-tcn__px span {
  border-radius: 1px;
}
.ui-tcn__name {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.ui-tcn__icon {
  display: inline-flex;
  width: 14px;
  height: 14px;
  align-items: center;
  justify-content: center;
  font-size: var(--jk-text-caption, 11px);
  flex-shrink: 0;
}
.ui-tcn__label {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.ui-tcn__lname {
  font-weight: 550;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-tcn__ldetail {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-tcn__status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  white-space: nowrap;
}
.ui-tcn__sdot {
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  flex-shrink: 0;
}
.ui-tcn__num {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-muted);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.ui-tcn__wf {
  position: relative;
  height: 12px;
}
.ui-tcn__wfbar {
  position: absolute;
  top: 2px;
  height: 8px;
  border-radius: 2px;
  min-width: 2px;
  overflow: hidden;
  display: flex;
}
.ui-tcn__wfp {
  height: 100%;
}
.ui-tcn__empty {
  padding: 24px 24px;
  text-align: center;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-muted);
}
.ui-tcn__detail {
  border-bottom: 1px solid color-mix(in srgb, var(--ui-tcn-border) 55%, transparent);
  background: color-mix(in srgb, var(--ui-tcn-muted) 4%, transparent);
  padding: 6px 10px 8px 38px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ui-tcn__dcols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.ui-tcn__dblock {
  min-width: 0;
}
.ui-tcn__dlabel {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  color: var(--ui-tcn-muted);
  margin-bottom: 3px;
}
.ui-tcn__dlabel--next { margin-top: 8px; }
.ui-tcn__code {
  border: 1px solid var(--ui-tcn-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--ui-tcn-ink) 3%, transparent);
  padding: 5px 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  line-height: 1.5;
  white-space: pre;
  overflow-x: auto;
  max-height: 180px;
  overflow-y: auto;
  margin: 0;
}
.ui-tcn .ui-tcn__more {
  border: 1px solid var(--ui-tcn-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tcn-surface);
  color: var(--ui-tcn-muted);
  font-size: var(--jk-text-small, 12.5px);
  min-height: 24px; padding: 0 8px;
  cursor: pointer;
  margin-top: 3px;
}
.ui-tcn .ui-tcn__more:hover {
  color: var(--ui-tcn-ink);
}
.ui-tcn__retries {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.ui-tcn__retry {
  border: 1px solid var(--ui-tcn-border);
  border-radius: var(--jk-radius-xs, 6px);
  padding: 3px 7px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-muted);
}
.ui-tcn__retry b {
  color: var(--ui-tcn-ink);
  font-weight: 600;
}
.ui-tcn__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tcn-muted);
}
.ui-tcn__meta b {
  color: var(--ui-tcn-ink);
  font-weight: 600;
}
`;

export type CallNetworkProps = {
  calls: NetworkCall[];
  agents: NetworkAgent[];
  /** Ms from the start of the run. */
  now?: number;
  /** When the run started (epoch ms), for a clock of its own. */
  startedAt?: number;
  live?: boolean;
  kind?: "llm" | "tool";
  status?: NetworkCall["status"];
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null, call?: NetworkCall) => void;
  rows?: number;
  title?: string;
  labels?: Partial<CallNetworkLabels>;
  className?: string;
};

export function CallNetwork({
  calls,
  agents,
  now: nowProp,
  startedAt,
  live: liveProp,
  kind: kindFilter,
  status: statusFilter,
  openId: openProp,
  defaultOpenId = null,
  onOpenChange,
  rows = 12,
  title,
  labels,
  className,
}: CallNetworkProps) {
  const words = { ...LABELS, ...labels };
  const [openState, setOpenState] = useState<string | null>(defaultOpenId);
  const [q, setQ] = useState("");
  const [kindSel, setKindSel] = useState<"llm" | "tool" | null>(kindFilter ?? null);
  const [statusSel, setStatusSel] = useState<NetworkCall["status"] | null>(
    statusFilter ?? null,
  );
  const [sort, setSort] = useState<{ key: "start" | "ms" | "bytes"; dir: 1 | -1 }>({
    key: "start",
    dir: 1,
  });
  const [, setTick] = useState(0);
  const open = openProp !== undefined ? openProp : openState;

  const anyRunning = calls.some(
    (c) => c.status === "running" || c.status === "queued",
  );
  const live = liveProp ?? anyRunning;

  useEffect(() => {
    if (!live || startedAt === undefined || nowProp !== undefined) return;
    const timer = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, [live, startedAt, nowProp]);

  const now =
    nowProp ??
    (startedAt !== undefined
      ? Date.now() - startedAt
      : calls.reduce((last, c) => Math.max(last, c.start, c.end ?? 0), 0));

  const endOf = (c: NetworkCall) =>
    Math.max(c.start, c.end ?? (c.status === "running" ? now : c.start));
  const runMax = useMemo(() => {
    let m = 1;
    for (const c of calls) m = Math.max(m, endOf(c));
    return m;
  }, [calls, now]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = calls.filter((c) => {
      if (kindSel && c.kind !== kindSel) return false;
      if (statusSel && c.status !== statusSel) return false;
      if (needle) {
        const hay = `${c.name} ${c.detail ?? ""} ${agents.find((a) => a.id === c.agent)?.name ?? c.agent}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const ms = (c: NetworkCall) => endOf(c) - c.start;
    out.sort((a, b) => {
      const va =
        sort.key === "start"
          ? a.start
          : sort.key === "ms"
            ? ms(a)
            : (a.bytes ?? 0);
      const vb =
        sort.key === "start"
          ? b.start
          : sort.key === "ms"
            ? ms(b)
            : (b.bytes ?? 0);
      return (va - vb) * sort.dir;
    });
    return out;
  }, [calls, q, kindSel, statusSel, sort, now]);

  const toggleOpen = (id: string, call?: NetworkCall) => {
    const next = open === id ? null : id;
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next, next ? call : undefined);
  };

  const setSortKey = (key: "start" | "ms" | "bytes") => {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 },
    );
  };

  const hbtn = (key: "start" | "ms" | "bytes", label: string) => (
    <button
      type="button"
      className="ui-tcn__hbtn"
      data-dir={sort.key === key ? String(sort.dir) : undefined}
      onClick={() => setSortKey(key)}
    >
      {label}
      {sort.key === key ? (sort.dir === 1 ? "↑" : "↓") : ""}
    </button>
  );

  const unfiltered = kindSel === null && statusSel === null && q.trim() === "";

  return (
    <div className={cn("ui-tcn", className)}>
      <style href="ui-tcn" precedence="default">
        {TCN_CSS}
      </style>
      <div className="ui-tcn__bar">
        <span className="ui-tcn__title">{title ?? words.title}</span>
        <button
          type="button"
          className="ui-tcn__chip"
          data-sel={unfiltered ? "" : undefined}
          aria-pressed={unfiltered}
          onClick={() => {
            setKindSel(null);
            setStatusSel(null);
            setQ("");
          }}
        >
          {words.all}
        </button>
        <button
          type="button"
          className="ui-tcn__chip"
          data-sel={kindSel === "llm" ? "" : undefined}
          aria-pressed={kindSel === "llm"}
          onClick={() => setKindSel(kindSel === "llm" ? null : "llm")}
        >
          {words.kinds.llm}
        </button>
        <button
          type="button"
          className="ui-tcn__chip"
          data-sel={kindSel === "tool" ? "" : undefined}
          aria-pressed={kindSel === "tool"}
          onClick={() => setKindSel(kindSel === "tool" ? null : "tool")}
        >
          {words.kinds.tool}
        </button>
        <span className="ui-tcn__sep" aria-hidden />
        {(["queued", "running", "done", "failed"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className="ui-tcn__chip"
            aria-pressed={statusSel === s}
            data-sel={statusSel === s ? "" : undefined}
            onClick={() => setStatusSel(statusSel === s ? null : s)}
          >
            {words.statuses[s]}
          </button>
        ))}
        <label className="ui-tcn__search">
          <Search size={11} />
          <input
            value={q}
            placeholder={words.filter}
            aria-label={words.filter}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>
      <div className="ui-tcn__scroll">
      <div className="ui-tcn__table">
      <div className="ui-tcn__head">
        <span />
        <span>{words.call}</span>
        <span>{hbtn("start", words.timeline)}</span>
        <span style={{ textAlign: "right" }}>{words.tokens}</span>
        <span className="ui-tcn__hend">{hbtn("bytes", words.size)}</span>
        <span>{words.status}</span>
        <span className="ui-tcn__hend">{hbtn("ms", words.took)}</span>
      </div>
      <div className="ui-tcn__rows" style={{ maxHeight: rows * 30 + 4 }}>
        {visible.length === 0 ? (
          <div className="ui-tcn__empty">{words.empty}</div>
        ) : (
          visible.map((c) => {
            const isOpen = open === c.id;
            const px = tcnPixelRows(c.agent, 3);
            const color = tcnAgentColor(agents, c.agent);
            const barColor =
              c.status === "failed"
                ? TCN_STATUS_COLOR.failed
                : TCN_KIND_COLOR[c.kind];
            const st = endOf(c) - c.start;
            const left = (c.start / runMax) * 100;
            const width = Math.min(100 - left, Math.max((st / runMax) * 100, 0.5));
            const qd = c.phases?.queued ?? 0;
            const wd = c.phases?.waiting ?? 0;
            return (
              <div key={c.id}>
                <div
                  className="ui-tcn__row"
                  data-open={isOpen ? "" : undefined}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  onClick={() => toggleOpen(c.id, c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleOpen(c.id, c);
                    }
                  }}
                >
                  <span className="ui-tcn__px">
                    {px.map((on, i) => (
                      <span
                        key={i}
                        style={{
                          background: on
                            ? `color-mix(in srgb, ${color} 70%, transparent)`
                            : "transparent",
                        }}
                      />
                    ))}
                  </span>
                  <span className="ui-tcn__name">
                    <span className="ui-tcn__icon">
                      {c.icon ??
                        (c.kind === "llm" ? (
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 2,
                              background: color,
                            }}
                          />
                        ) : (
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 99,
                              border: `2px solid ${color}`,
                            }}
                          />
                        ))}
                    </span>
                    <span className="ui-tcn__label">
                      <span className="ui-tcn__lname">{c.name}</span>
                      {c.detail ? (
                        <span className="ui-tcn__ldetail">{c.detail}</span>
                      ) : null}
                    </span>
                  </span>
                  <span className="ui-tcn__wf">
                    <span
                      className="ui-tcn__wfbar"
                      style={{ left: `${left}%`, width: `${width}%` }}
                    >
                      {qd > 0 ? (
                        <span
                          className="ui-tcn__wfp"
                          style={{
                            width: `${(qd / Math.max(st, 1)) * 100}%`,
                            background: TCN_STATUS_COLOR.queued,
                            opacity: 0.55,
                          }}
                        />
                      ) : null}
                      {wd > 0 ? (
                        <span
                          className="ui-tcn__wfp"
                          style={{
                            width: `${(wd / Math.max(st, 1)) * 100}%`,
                            background: TCN_STATUS_COLOR.running,
                            opacity: 0.55,
                          }}
                        />
                      ) : null}
                      <span
                        className="ui-tcn__wfp"
                        style={{
                          flex: 1,
                          background: barColor,
                          opacity: c.status === "queued" ? 0.45 : 0.9,
                        }}
                      />
                    </span>
                  </span>
                  <span className="ui-tcn__num">
                    {c.tokensIn !== undefined || c.tokensOut !== undefined
                      ? `${(c.tokensIn ?? 0).toLocaleString()}→${(c.tokensOut ?? 0).toLocaleString()}`
                      : "–"}
                  </span>
                  <span className="ui-tcn__num">
                    {c.bytes !== undefined ? tcnBytes(c.bytes) : "–"}
                  </span>
                  <span
                    className="ui-tcn__status"
                    style={{ color: TCN_STATUS_COLOR[c.status] }}
                  >
                    <span
                      className="ui-tcn__sdot"
                      style={{ background: TCN_STATUS_COLOR[c.status] }}
                    />
                    {c.status === "done" && c.code !== undefined
                      ? c.code
                      : words.statuses[c.status]}
                  </span>
                  <span
                    className="ui-tcn__num"
                    style={{ textAlign: "right" }}
                  >
                    {c.status === "queued" ? "–" : words.time(st)}
                  </span>
                </div>
                {isOpen ? (
                  <div className="ui-tcn__detail">
                    <div className="ui-tcn__meta">
                      <span>
                        {words.agent} <b>{agents.find((a) => a.id === c.agent)?.name ?? c.agent}</b>
                      </span>
                      <span>
                        {words.kind} <b>{words.kinds[c.kind]}</b>
                      </span>
                      <span>
                        {words.status}{" "}
                        <b>
                          {words.statuses[c.status]}
                          {c.code !== undefined ? ` · ${c.code}` : ""}
                        </b>
                      </span>
                      <span>
                        {words.start} <b>{words.time(c.start)}</b>
                      </span>
                      <span>
                        {words.took} <b>{words.time(st)}</b>
                      </span>
                      {c.phases?.queued !== undefined ? (
                        <span>
                          {words.queued} <b>{words.time(c.phases.queued)}</b>
                        </span>
                      ) : null}
                      {c.phases?.waiting !== undefined ? (
                        <span>
                          {words.waiting} <b>{words.time(c.phases.waiting)}</b>
                        </span>
                      ) : null}
                      {c.tokensIn !== undefined ? (
                        <span>
                          {words.tokensIn} <b>{c.tokensIn.toLocaleString()}</b>
                        </span>
                      ) : null}
                      {c.tokensOut !== undefined ? (
                        <span>
                          {words.tokensOut} <b>{c.tokensOut.toLocaleString()}</b>
                        </span>
                      ) : null}
                      {c.bytes !== undefined ? (
                        <span>
                          {words.size} <b>{tcnBytes(c.bytes)}</b>
                        </span>
                      ) : null}
                    </div>
                    {c.retries && c.retries.length > 0 ? (
                      <div className="ui-tcn__retries">
                        {c.retries.map((r, i) => (
                          <span key={i} className="ui-tcn__retry">
                            {words.attempt(i + 1)} · <b>{words.time(r.duration)}</b>
                            {r.code !== undefined ? ` · ${r.code}` : ""}
                            {r.error ? ` · ${r.error}` : ""}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <div className="ui-tcn__dcols">
                      <div className="ui-tcn__dblock">
                        <div className="ui-tcn__dlabel">{words.request}</div>
                        <TcnJson value={c.request} words={words} />
                      </div>
                      <div className="ui-tcn__dblock">
                        <div className="ui-tcn__dlabel">{c.error ? words.error : words.response}</div>
                        <TcnJson value={c.error ?? c.response} words={words} />
                        {c.error && c.response !== undefined ? (
                          <>
                            <div className="ui-tcn__dlabel ui-tcn__dlabel--next">{words.response}</div>
                            <TcnJson value={c.response} words={words} />
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
      </div>
      </div>
    </div>
  );
}

function TcnJson({ value, words }: { value: unknown; words: CallNetworkLabels }) {
  const [all, setAll] = useState(false);
  if (value === undefined) {
    return <pre className="ui-tcn__code">–</pre>;
  }
  const text = tcnJson(value);
  const long = text.length > 400;
  return (
    <>
      <pre className="ui-tcn__code">{long && !all ? `${text.slice(0, 400)}…` : text}</pre>
      {long ? (
        <button type="button" className="ui-tcn__more" onClick={() => setAll(!all)}>
          {all ? words.less : words.more}
        </button>
      ) : null}
    </>
  );
}
