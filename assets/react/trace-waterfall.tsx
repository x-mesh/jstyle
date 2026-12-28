"use client";

import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const Icon = ({ d, size, className }: { d: string; size?: number; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ChevronDown = (p: { size?: number; className?: string }) => <Icon {...p} d="m6 9 6 6 6-6" />;
const ChevronRight = (p: { size?: number; className?: string }) => <Icon {...p} d="m9 6 6 6-6 6" />;

export type TraceSpan = {
  id: string;
  name: string;
  /** `start` and `end` are ms from the start of the trace, not epoch times. */
  kind: "agent" | "subagent" | "llm" | "tool";
  status: "running" | "done" | "failed";
  start: number;
  end?: number;
  detail?: string;
  icon?: ReactNode;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  cost?: number;
  input?: string;
  output?: string;
  error?: string;
  children?: TraceSpan[];
};

const TWH_KIND_COLOR: Record<TraceSpan["kind"], string> = {
  agent: "var(--ui-tw-agent)",
  subagent: "var(--ui-tw-subagent)",
  llm: "var(--ui-tw-llm)",
  tool: "var(--ui-tw-tool)",
};

const TWH_FAILED = "var(--ui-tw-failed)";

function twhColor(s: TraceSpan): string {
  return s.status === "failed" ? TWH_FAILED : TWH_KIND_COLOR[s.kind];
}

function twhMs(v: number) {
  if (v >= 60_000) return `${(v / 60_000).toFixed(1)}m`;
  if (v >= 10_000) return `${(v / 1000).toFixed(1)}s`;
  if (v >= 1000) return `${(v / 1000).toFixed(2)}s`;
  return `${Math.round(v)}ms`;
}

function twhCost(v: number) {
  return `$${v.toFixed(v < 0.1 ? 3 : 2)}`;
}

function twhEnd(s: TraceSpan, now: number) {
  return s.end ?? (s.status === "running" ? now : s.start);
}

function twhSumCost(s: TraceSpan): number {
  if (s.cost !== undefined) return s.cost;
  if (!s.children) return 0;
  return s.children.reduce((a, c) => a + twhSumCost(c), 0);
}

type TwhRow = { span: TraceSpan; depth: number; hasKids: boolean };

function twhFlatten(
  span: TraceSpan,
  depth: number,
  collapsed: Set<string>,
  out: TwhRow[],
) {
  const hasKids = (span.children?.length ?? 0) > 0;
  out.push({ span, depth, hasKids });
  if (hasKids && !collapsed.has(span.id)) {
    for (const c of span.children ?? []) twhFlatten(c, depth + 1, collapsed, out);
  }
}

function twhAxis(max: number, minRange: number): number[] {
  const span = Math.max(max, minRange);
  const steps = [1000, 2000, 5000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000, 3_600_000];
  const step = steps.find((s) => span / s <= 8) ?? Math.ceil(span / 8);
  const ticks: number[] = [];
  for (let t = 0; t <= span; t += step) ticks.push(t);
  return ticks;
}

const TWH_CSS = `
.ui-tw, .ui-tw * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tw {
  --ui-tw-surface: var(--jk-surface, #ffffff);
  --ui-tw-border: var(--jk-line-strong, #e4e4e7);
  --ui-tw-ink: var(--jk-ink, #18181b);
  --ui-tw-muted: var(--jk-sub, #62626b);
  --ui-tw-focus: var(--jk-focus, #3b82f6);
  --ui-tw-agent: var(--jk-slate, #64748b);
  --ui-tw-subagent: color-mix(in srgb, var(--ui-tw-agent) 65%, var(--ui-tw-surface));
  --ui-tw-llm: var(--jk-accent-purple, #8b5cf6);
  --ui-tw-tool: var(--jk-teal, #14b8a6);
  --ui-tw-failed: var(--jk-red-text, #dc2626);
  --ui-tw-label: 220px;
  container-type: inline-size;
  border: 1px solid var(--ui-tw-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tw-surface);
  color: var(--ui-tw-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tw {
  --ui-tw-surface: var(--jk-surface, #18181b);
  --ui-tw-border: var(--jk-line-strong, #3f3f46);
  --ui-tw-ink: var(--jk-ink, #fafafa);
  --ui-tw-muted: var(--jk-sub, #a1a1aa);
  --ui-tw-focus: var(--jk-focus, #60a5fa);
  --ui-tw-agent: var(--jk-slate, #94a3b8);
  --ui-tw-failed: var(--jk-red-text, #f87171);
}
.ui-tw__bar {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--ui-tw-border);
}
.ui-tw__title {
  font-size: 12.5px;
  font-weight: 650;
  flex-shrink: 0;
}
.ui-tw__root {
  font-size: 11px;
  color: var(--ui-tw-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-tw__axis {
  display: flex;
  position: relative;
  height: 16px;
  border-bottom: 1px solid var(--ui-tw-border);
  font-size: 9px;
  color: var(--ui-tw-muted);
}
.ui-tw__tick {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  white-space: nowrap;
}
.ui-tw__grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ui-tw__gline {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: color-mix(in srgb, var(--ui-tw-border) 55%, transparent);
}
.ui-tw__rows {
  position: relative;
  overflow-y: auto;
  max-height: 380px;
}
.ui-tw__row {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding-right: 10px;
  cursor: pointer;
  position: relative;
}
.ui-tw__row:hover {
  background: color-mix(in srgb, var(--ui-tw-muted) 6%, transparent);
}
.ui-tw__row:focus-visible,
.ui-tw .ui-tw__fold:focus-visible,
.ui-tw .ui-tw__dclose:focus-visible {
  outline: 2px solid var(--ui-tw-focus);
  outline-offset: -2px;
}
.ui-tw__row[data-open] {
  background: color-mix(in srgb, var(--ui-tw-focus) 8%, transparent);
}
.ui-tw__label {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  width: var(--ui-tw-label);
  padding-left: 8px;
  min-width: 0;
  border-right: 1px solid color-mix(in srgb, var(--ui-tw-border) 55%, transparent);
}
.ui-tw .ui-tw__fold {
  border: 0;
  background: transparent;
  color: var(--ui-tw-muted);
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  width: 14px;
  justify-content: center;
}
.ui-tw__sw {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
}
.ui-tw__sname {
  font-size: 11px;
  font-weight: 550;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-tw__sdet {
  font-size: 9.5px;
  color: var(--ui-tw-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-tw__track {
  position: relative;
  flex: 1;
  height: 100%;
  min-width: 0;
}
.ui-tw__bar2 {
  position: absolute;
  top: 8px;
  height: 10px;
  border-radius: 2px;
  min-width: 2px;
}
.ui-tw__tag {
  font-size: 8.5px;
  font-weight: 650;
  padding: 1px 5px;
  border-radius: var(--jk-radius-pill, 99px);
  background: color-mix(in srgb, var(--ui-tw-muted) 10%, transparent);
  color: var(--ui-tw-muted);
  flex-shrink: 0;
}
.ui-tw__cost {
  font-size: 9.5px;
  color: var(--ui-tw-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  width: 52px;
  text-align: right;
}
.ui-tw__detail {
  border-top: 1px solid var(--ui-tw-border);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ui-tw__dhead {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
}
.ui-tw .ui-tw__dclose {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: var(--ui-tw-muted);
  cursor: pointer;
  font-size: 12px;
  padding: 0 2px;
}
.ui-tw__dmeta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  font-size: 10px;
  color: var(--ui-tw-muted);
}
.ui-tw__dmeta b {
  color: var(--ui-tw-ink);
  font-weight: 600;
}
.ui-tw__dblock {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.ui-tw__dlabel {
  font-size: 9.5px;
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ui-tw-muted);
}
.ui-tw__dtext {
  margin: 0;
  border: 1px solid var(--ui-tw-border);
  border-radius: var(--jk-radius-xs, 7px);
  background: color-mix(in srgb, var(--ui-tw-ink) 3%, transparent);
  padding: 7px 9px;
  font-family: ui-monospace, monospace;
  font-size: 10px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 120px;
  overflow-y: auto;
}
@container (max-width: 520px) {
  .ui-tw > * { --ui-tw-label: 130px; }
  .ui-tw__tick:nth-child(even) { display: none; }
}
`;

export type TraceLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  title: string;
  running: string;
  slowest: string;
  close: string;
  toggle: (name: string) => string;
  kind: string;
  status: string;
  start: string;
  duration: string;
  tokensIn: string;
  tokensOut: string;
  cost: string;
  input: string;
  output: string;
  error: string;
  kinds: Record<TraceSpan["kind"], string>;
  statuses: Record<TraceSpan["status"], string>;
};

const LABELS: TraceLabels = {
  time: twhMs,
  title: "Trace",
  running: "running",
  slowest: "Slowest",
  close: "Close details",
  toggle: (name) => `Children of ${name}`,
  kind: "kind",
  status: "status",
  start: "start",
  duration: "duration",
  tokensIn: "tokens in",
  tokensOut: "tokens out",
  cost: "cost",
  input: "Input",
  output: "Output",
  error: "Error",
  kinds: { agent: "agent", subagent: "subagent", llm: "llm", tool: "tool" },
  statuses: { running: "running", done: "done", failed: "failed" },
};

export type TraceWaterfallProps = {
  root: TraceSpan;
  /** Ms since the start of the trace. Set it to control the clock yourself. */
  now?: number;
  /** Epoch ms when the trace began. Running spans then grow every second. */
  startedAt?: number;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null, span?: TraceSpan) => void;
  markSlowest?: boolean;
  minRange?: number;
  formatCost?: (amount: number) => string;
  title?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<TraceLabels>;
  className?: string;
};

export function TraceWaterfall({
  root,
  now: nowProp,
  startedAt,
  collapsed: collapsedProp,
  defaultCollapsed = [],
  onCollapsedChange,
  openId: openProp,
  defaultOpenId = null,
  onOpenChange,
  markSlowest = true,
  minRange = 10_000,
  formatCost = twhCost,
  title,
  labels,
  className,
}: TraceWaterfallProps) {
  const text = { ...LABELS, ...labels };
  const [colState, setColState] = useState<Set<string>>(
    () => new Set(defaultCollapsed),
  );
  const [openState, setOpenState] = useState<string | null>(defaultOpenId);
  const [, setTick] = useState(0);
  const collapsed = collapsedProp !== undefined ? new Set(collapsedProp) : colState;
  const open = openProp !== undefined ? openProp : openState;

  const { anyRunning, lastKnown } = useMemo(() => {
    let anyRunning = false;
    let lastKnown = 0;
    const stack = [root];
    while (stack.length) {
      const s = stack.pop()!;
      if (s.status === "running") anyRunning = true;
      lastKnown = Math.max(lastKnown, s.end ?? s.start);
      for (const c of s.children ?? []) stack.push(c);
    }
    return { anyRunning, lastKnown };
  }, [root]);

  useEffect(() => {
    if (!anyRunning || startedAt === undefined) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [anyRunning, startedAt]);

  const now =
    nowProp ??
    (startedAt !== undefined && anyRunning ? Math.max(Date.now() - startedAt, lastKnown) : lastKnown);

  const axisMax = useMemo(() => {
    let m = 1;
    const stack = [root];
    while (stack.length) {
      const s = stack.pop()!;
      m = Math.max(m, twhEnd(s, now));
      for (const c of s.children ?? []) stack.push(c);
    }
    return m;
  }, [root, now]);

  const ticks = useMemo(
    () => twhAxis(axisMax, minRange),
    [axisMax, minRange],
  );
  const axisSpan = Math.max(ticks[ticks.length - 1] ?? 0, axisMax);
  const pct = (t: number) => (t / axisSpan) * 100;

  const rows = useMemo(() => {
    const out: TwhRow[] = [];
    twhFlatten(root, 0, collapsed, out);
    return out;
  }, [root, collapsed]);

  const slowestId = useMemo(() => {
    if (!markSlowest) return null;
    let best: { id: string; dur: number } | null = null;
    const stack = [root];
    while (stack.length) {
      const s = stack.pop()!;
      if ((s.kind === "llm" || s.kind === "tool") && s.end !== undefined) {
        const dur = s.end - s.start;
        if (!best || dur > best.dur) best = { id: s.id, dur };
      }
      for (const c of s.children ?? []) stack.push(c);
    }
    return best?.id ?? null;
  }, [root, markSlowest]);

  const findSpan = (id: string): TraceSpan | undefined => {
    const stack = [root];
    while (stack.length) {
      const s = stack.pop()!;
      if (s.id === id) return s;
      for (const c of s.children ?? []) stack.push(c);
    }
    return undefined;
  };

  const toggleFold = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    const next = new Set(collapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    if (collapsedProp === undefined) setColState(next);
    onCollapsedChange?.([...next]);
  };

  const toggleOpen = (id: string) => {
    const next = open === id ? null : id;
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next, next ? findSpan(next) : undefined);
  };

  const openSpan = open !== null ? findSpan(open) : undefined;

  return (
    <div className={cn("ui-tw", className)}>
      <style href="ui-tw" precedence="default">
        {TWH_CSS}
      </style>
      <div className="ui-tw__bar">
        <span className="ui-tw__title">{title ?? text.title}</span>
        <span className="ui-tw__root">
          {root.input ?? root.name}
          {root.status === "running" ? ` · ${text.running}` : ""}
        </span>
      </div>
      <div style={{ display: "flex" }}>
        <div
          className="ui-tw__label"
          style={{ height: 16, borderRight: "1px solid var(--ui-tw-border)" }}
        />
        <div className="ui-tw__axis" style={{ flex: 1, marginLeft: 6, marginRight: 68 }}>
          {ticks.map((t) => (
            <span key={t} className="ui-tw__tick" style={{ left: `${pct(t)}%` }}>
              {t === 0 ? "0" : text.time(t)}
            </span>
          ))}
        </div>
      </div>
      <div className="ui-tw__rows">
        <div className="ui-tw__grid">
          {ticks.map((t) => (
            <span key={t} className="ui-tw__gline" style={{ left: `calc(var(--ui-tw-label) + 6px + (100% - var(--ui-tw-label) - 74px) * ${pct(t) / 100})` }} />
          ))}
        </div>
        {rows.map(({ span, depth, hasKids }) => {
          const isOpen = open === span.id;
          const e = twhEnd(span, now);
          const color = twhColor(span);
          const cost = twhSumCost(span);
          return (
            <div
              key={span.id}
              className="ui-tw__row"
              data-open={isOpen ? "" : undefined}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => toggleOpen(span.id)}
              onKeyDown={(ev) => {
                if (ev.target !== ev.currentTarget) return;
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  toggleOpen(span.id);
                }
              }}
            >
              <span className="ui-tw__label" style={{ paddingLeft: 8 + depth * 14 }}>
                {hasKids ? (
                  <button
                    type="button"
                    className="ui-tw__fold"
                    aria-label={text.toggle(span.name)}
                    aria-expanded={!collapsed.has(span.id)}
                    onClick={(ev) => toggleFold(span.id, ev)}
                  >
                    {collapsed.has(span.id) ? (
                      <ChevronRight size={11} />
                    ) : (
                      <ChevronDown size={11} />
                    )}
                  </button>
                ) : (
                  <span style={{ width: 14, flexShrink: 0 }} />
                )}
                {span.icon ?? <span className="ui-tw__sw" style={{ background: color }} />}
                <span className="ui-tw__sname">{span.name}</span>
                {span.detail ? (
                  <span className="ui-tw__sdet">{span.detail}</span>
                ) : null}
                {span.id === slowestId ? (
                  <span className="ui-tw__tag">{text.slowest}</span>
                ) : null}
              </span>
              <span className="ui-tw__track">
                <span
                  className="ui-tw__bar2"
                  style={{
                    left: `${pct(span.start)}%`,
                    width: `${Math.max(pct(e) - pct(span.start), 0.4)}%`,
                    background: color,
                    opacity: span.status === "running" ? 0.65 : 0.9,
                  }}
                />
              </span>
              <span className="ui-tw__cost">{cost > 0 ? formatCost(cost) : ""}</span>
            </div>
          );
        })}
      </div>
      {openSpan ? (
        <div className="ui-tw__detail">
          <div className="ui-tw__dhead">
            <span className="ui-tw__sw" style={{ background: twhColor(openSpan) }} />
            {openSpan.name}
            {openSpan.model ? (
              <span className="ui-tw__sdet">{openSpan.model}</span>
            ) : null}
            <button
              type="button"
              className="ui-tw__dclose"
              aria-label={text.close}
              onClick={() => toggleOpen(openSpan.id)}
            >
              ✕
            </button>
          </div>
          <div className="ui-tw__dmeta">
            <span>
              {text.kind} <b>{text.kinds[openSpan.kind]}</b>
            </span>
            <span>
              {text.status} <b>{text.statuses[openSpan.status]}</b>
            </span>
            <span>
              {text.start} <b>{text.time(openSpan.start)}</b>
            </span>
            <span>
              {text.duration} <b>{text.time(twhEnd(openSpan, now) - openSpan.start)}</b>
            </span>
            {openSpan.tokensIn !== undefined ? (
              <span>
                {text.tokensIn} <b>{openSpan.tokensIn.toLocaleString()}</b>
              </span>
            ) : null}
            {openSpan.tokensOut !== undefined ? (
              <span>
                {text.tokensOut} <b>{openSpan.tokensOut.toLocaleString()}</b>
              </span>
            ) : null}
            {openSpan.cost !== undefined ? (
              <span>
                {text.cost} <b>{formatCost(openSpan.cost)}</b>
              </span>
            ) : null}
          </div>
          {openSpan.input ? (
            <div className="ui-tw__dblock">
              <span className="ui-tw__dlabel">{text.input}</span>
              <pre className="ui-tw__dtext">{openSpan.input}</pre>
            </div>
          ) : null}
          {openSpan.output ? (
            <div className="ui-tw__dblock">
              <span className="ui-tw__dlabel">{text.output}</span>
              <pre className="ui-tw__dtext">{openSpan.output}</pre>
            </div>
          ) : null}
          {openSpan.error ? (
            <div className="ui-tw__dblock">
              <span className="ui-tw__dlabel">{text.error}</span>
              <pre className="ui-tw__dtext" style={{ color: TWH_FAILED }}>
                {openSpan.error}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}