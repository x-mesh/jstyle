"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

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

function twhMs(v: number) {
  if (v >= 60_000) return `${(v / 60_000).toFixed(1)}m`;
  if (v >= 10_000) return `${Math.floor(v / 1000)}s`;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}s`;
  return `${Math.round(v)}ms`;
}

function twhCost(v: number) {
  return `$${v.toFixed(v < 0.1 ? 3 : 2)}`;
}

function twhCount(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  return v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v);
}

/** Every text the component writes itself. */
export type TraceLabels = {
  /** Formats every length of time. */
  time: (ms: number) => string;
  title: string;
  live: string;
  span: string;
  duration: string;
  cost: string;
  tokens: string;
  llmCalls: string;
  toolCalls: string;
  errors: string;
  slowest: string;
  close: string;
  toggle: (name: string) => string;
  kind: string;
  status: string;
  start: string;
  tokensIn: string;
  tokensOut: string;
  input: string;
  output: string;
  error: string;
  kinds: Record<TraceSpan["kind"], string>;
  statuses: Record<TraceSpan["status"], string>;
};

const LABELS: TraceLabels = {
  time: twhMs,
  title: "Trace",
  live: "Live",
  span: "Span",
  duration: "duration",
  cost: "cost",
  tokens: "tokens",
  llmCalls: "LLM calls",
  toolCalls: "tool calls",
  errors: "errors",
  slowest: "Slowest",
  close: "Close details",
  toggle: (name) => `Children of ${name}`,
  kind: "kind",
  status: "status",
  start: "start",
  tokensIn: "tokens in",
  tokensOut: "tokens out",
  input: "Input",
  output: "Output",
  error: "Error",
  kinds: { agent: "agent", subagent: "subagent", llm: "llm", tool: "tool" },
  statuses: { running: "running", done: "done", failed: "failed" },
};

const twhEnd = (s: TraceSpan, now: number) => s.end ?? (s.status === "running" ? Math.max(now, s.start) : s.start);

const twhAll = (s: TraceSpan): TraceSpan[] => [s, ...(s.children ?? []).flatMap(twhAll)];

/** A span's own figure, or what its children add up to when it has none. */
function twhSum(s: TraceSpan, of: (s: TraceSpan) => number | undefined): number {
  return of(s) ?? (s.children ?? []).reduce((sum, child) => sum + twhSum(child, of), 0);
}
const costOf = (s: TraceSpan) => twhSum(s, (one) => one.cost);
const tokensOf = (s: TraceSpan) =>
  twhSum(s, (one) => (one.tokensIn === undefined && one.tokensOut === undefined ? undefined : (one.tokensIn ?? 0) + (one.tokensOut ?? 0)));

type Row = { span: TraceSpan; depth: number };

const twhRows = (span: TraceSpan, collapsed: Set<string>, depth = 0): Row[] => [
  { span, depth },
  ...(collapsed.has(span.id) ? [] : (span.children ?? []).flatMap((child) => twhRows(child, collapsed, depth + 1))),
];

const STEPS = [1000, 2000, 5000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000, 3_600_000];

function twhTicks(span: number, most: number) {
  const step = STEPS.find((one) => span / one <= most) ?? Math.ceil(span / most);
  return Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
}

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const SPARK = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.5 3c.9 5 2.5 6.6 7.5 7.5-5 .9-6.6 2.5-7.5 7.5-.9-5-2.5-6.6-7.5-7.5 5-.9 6.6-2.5 7.5-7.5zM19 16c.4 1.9 1.1 2.6 3 3-1.9.4-2.6 1.1-3 3-.4-1.9-1.1-2.6-3-3 1.9-.4 2.6-1.1 3-3z" /></svg>;
const AGENT = icon("M12 4v3M6.5 7h11a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-7A2.5 2.5 0 0 1 6.5 7M9 12v2M15 12v2");
const KIND_ICON: Record<TraceSpan["kind"], ReactNode> = {
  agent: AGENT,
  subagent: AGENT,
  llm: SPARK,
  tool: icon("M14.5 6.5a4 4 0 0 1 5-1l-2.7 2.7 1.5 1.5L21 7a4 4 0 0 1-5.5 5L8 19.5a2 2 0 0 1-3-3L12.5 9a4 4 0 0 1 2-2.5"),
};
const FOLD = icon("m6 9 6 6 6-6");
const CLOSE = icon("M6 6l12 12M18 6 6 18");

/** Fades in the characters that changed, so a running figure ticks instead of jumping. */
function Ticking({ text }: { text: string }) {
  return <span className="ui-tw__ticking">{[...text].map((char, i) => <span key={`${i}${char}`}>{char}</span>)}</span>;
}

export type TraceWaterfallProps = {
  root: TraceSpan;
  /** Ms since the start of the trace. Set it to control the clock yourself. */
  now?: number;
  /** Epoch ms when the trace began. Running spans then grow by themselves. */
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
  const words = { ...LABELS, ...labels };
  const axis = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(340);
  const [colState, setColState] = useState<string[]>(defaultCollapsed);
  const [openState, setOpenState] = useState<string | null>(defaultOpenId);
  const [, setTick] = useState(0);
  const collapsed = new Set(collapsedProp ?? colState);
  const open = openProp !== undefined ? openProp : openState;

  const spans = twhAll(root);
  const running = spans.some((s) => s.status === "running");
  const lastKnown = Math.max(0, ...spans.map((s) => s.end ?? s.start));
  const ticking = running && startedAt !== undefined && nowProp === undefined;

  useEffect(() => {
    if (!ticking) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setInterval(() => setTick((t) => t + 1), calm ? 1000 : 100);
    return () => window.clearInterval(id);
  }, [ticking]);

  useLayoutEffect(() => {
    const el = axis.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth || 340);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const now = nowProp ?? (startedAt !== undefined && running ? Math.max(Date.now() - startedAt, lastKnown) : lastKnown);
  const last = Math.max(1, ...spans.map((s) => twhEnd(s, now)));
  const tight = room < 240;
  const textWidth = tight ? 46 : 100;
  const range = Math.max(minRange, last / Math.max(0.5, 1 - textWidth / room));
  const pct = (t: number) => (t / range) * 100;
  const px = (t: number) => (t / range) * room;
  const ticks = twhTicks(range, Math.min(10, Math.max(2, Math.floor(room / 90))));
  const slowest = markSlowest
    ? spans.reduce<TraceSpan | null>((best, s) => ((s.kind === "llm" || s.kind === "tool") && s.end !== undefined && (!best || s.end - s.start > best.end! - best.start) ? s : best), null)
    : null;

  const toggleFold = (id: string, event: MouseEvent) => {
    event.stopPropagation();
    const next = new Set(collapsed);
    if (!next.delete(id)) next.add(id);
    if (collapsedProp === undefined) setColState([...next]);
    onCollapsedChange?.([...next]);
  };
  const toggleOpen = (id: string) => {
    const next = open === id ? null : id;
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next, spans.find((s) => s.id === next));
  };

  /** Beside the bar's end, unless the clock line would cut through the words. */
  const placeOf = (span: TraceSpan) => {
    const [from, to] = [px(span.start), px(twhEnd(span, now))];
    if (!running || span.status === "running" || to + textWidth < px(now)) return "after";
    if (to - from > textWidth) return "inside";
    return from > textWidth ? "before" : "after";
  };

  const cost = costOf(root);
  const tokens = tokensOf(root);
  const count = (test: (s: TraceSpan) => boolean) => String(spans.filter(test).length);
  const stats: [string, string][] = [
    [words.duration, words.time(last)],
    [words.cost, formatCost(cost)],
    [words.tokens, twhCount(tokens)],
    [words.llmCalls, count((s) => s.kind === "llm")],
    [words.toolCalls, count((s) => s.kind === "tool")],
    [words.errors, count((s) => s.status === "failed")],
  ];
  const openSpan = spans.find((s) => s.id === open);

  return (
    <div className={cn("ui-tw", className)}>
      <style href="ui-tw" precedence="default">{css}</style>
      <div className="ui-tw__head">
        <span className="ui-tw__spark">{SPARK}</span>
        <span className="ui-tw__title">{title ?? words.title}</span>
        <span className="ui-tw__sub" title={root.input ?? root.name}>{root.input ?? root.name}</span>
        <span className="ui-tw__badge" data-status={running ? "running" : root.status}>{running ? words.live : words.statuses[root.status]}</span>
      </div>
      <dl className="ui-tw__stats">
        {stats.map(([name, value]) => (
          <div key={name}>
            <dt title={name}>{name}</dt>
            <dd><Ticking text={value} /></dd>
          </div>
        ))}
      </dl>
      <div className="ui-tw__scroll">
        <div className="ui-tw__body">
          <div className="ui-tw__axis">
            <span className="ui-tw__label ui-tw__caption">{words.span}</span>
            <div className="ui-tw__track" ref={axis}>
              {ticks.map((t) =>
                px(t) > room - 24 || (running && px(now) > px(t) - 4 && px(now) < px(t) + 36) ? null : (
                  <span key={t} className="ui-tw__tick" style={{ left: `${pct(t)}%` }}>{t === 0 ? "0" : words.time(t).replace(/\.0+(?=\D|$)/, "")}</span>
                ),
              )}
              {running ? <span className="ui-tw__head-dot" style={{ left: `${pct(now)}%` }} /> : null}
            </div>
          </div>
          <div className="ui-tw__over" aria-hidden="true">
            {ticks.map((t) => (t === 0 ? null : <span key={t} className="ui-tw__line" style={{ left: `${pct(t)}%` }} />))}
          </div>
          {twhRows(root, collapsed).map(({ span, depth }) => {
            const spanCost = costOf(span);
            const place = placeOf(span);
            const [from, to] = [pct(span.start), pct(twhEnd(span, now))];
            const figure = words.time(twhEnd(span, now) - span.start);
            const tag = span.id === slowest?.id ? <span className="ui-tw__tag">{words.slowest}</span> : null;
            const tagFirst = tag && place !== "before" && px(span.start) > (tight ? 38 : 64);
            const tagLast = tag && !tagFirst && (!running || px(twhEnd(span, now)) + textWidth + 48 < px(now));
            const parent = (span.children?.length ?? 0) > 0;
            return (
              <div
                key={span.id}
                className="ui-tw__row"
                data-open={open === span.id || undefined}
                data-kind={span.status === "failed" ? "failed" : span.kind}
                data-running={span.status === "running" || undefined}
                role="button"
                tabIndex={0}
                aria-expanded={open === span.id}
                onClick={() => toggleOpen(span.id)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
                  event.preventDefault();
                  toggleOpen(span.id);
                }}
              >
                <span className="ui-tw__label" style={{ "--depth": depth } as CSSProperties}>
                  {Array.from({ length: depth }, (_, i) => <i key={i} className="ui-tw__guide" style={{ "--at": i } as CSSProperties} />)}
                  {parent ? (
                    <button type="button" className="ui-tw__fold" aria-label={words.toggle(span.name)} aria-expanded={!collapsed.has(span.id)} onClick={(event) => toggleFold(span.id, event)}>{FOLD}</button>
                  ) : <span className="ui-tw__fold" />}
                  <span className="ui-tw__icon" aria-hidden="true">{span.icon ?? KIND_ICON[span.kind]}</span>
                  <span className="ui-tw__name" title={span.name}>{span.name}</span>
                  {(span.detail ?? span.model) ? <span className="ui-tw__note">{span.detail ?? span.model}</span> : null}
                  {tagFirst || tagLast ? null : tag}
                  {span.status === "running" && !parent ? <span className="ui-tw__spin" role="img" aria-label={words.statuses.running} /> : null}
                </span>
                <span className="ui-tw__track">
                  <span className="ui-tw__bar" style={{ left: `${from}%`, width: `${to - from}%`, "--wait": `${Math.round(from * 7)}ms` } as CSSProperties} />
                  {tagFirst ? <span className="ui-tw__text" style={{ right: `calc(${100 - from}% + 6px)` }}>{tag}</span> : null}
                  <span
                    className="ui-tw__text"
                    data-place={place}
                    style={place === "after" ? { left: `calc(max(${to}%, ${from}% + 3px) + 7px)` } : place === "inside" ? { right: `calc(${100 - to}% + 7px)` } : { right: `calc(${100 - from}% + 7px)` }}
                  >
                    <span>
                      <Ticking text={figure} />
                      {spanCost > 0 && !tight ? <> · <Ticking text={formatCost(spanCost)} /></> : null}
                    </span>
                    {tagLast ? tag : null}
                  </span>
                </span>
              </div>
            );
          })}
          {running ? (
            <div className="ui-tw__over ui-tw__over--now" aria-hidden="true">
              <span className="ui-tw__now" style={{ left: `${pct(now)}%` }} />
            </div>
          ) : null}
        </div>
      </div>
      {openSpan ? (
        <div className="ui-tw__detail" data-kind={openSpan.status === "failed" ? "failed" : openSpan.kind}>
          <div className="ui-tw__dhead">
            <span className="ui-tw__icon" aria-hidden="true">{openSpan.icon ?? KIND_ICON[openSpan.kind]}</span>
            <span className="ui-tw__name">{openSpan.name}</span>
            {openSpan.model ? <span className="ui-tw__note">{openSpan.model}</span> : null}
            <button type="button" className="ui-tw__close" aria-label={words.close} onClick={() => toggleOpen(openSpan.id)}>{CLOSE}</button>
          </div>
          <div className="ui-tw__dmeta">
            {(
              [
                [words.kind, words.kinds[openSpan.kind]],
                [words.status, words.statuses[openSpan.status]],
                [words.start, words.time(openSpan.start)],
                [words.duration, words.time(twhEnd(openSpan, now) - openSpan.start)],
                [words.tokensIn, openSpan.tokensIn?.toLocaleString()],
                [words.tokensOut, openSpan.tokensOut?.toLocaleString()],
                [words.cost, openSpan.cost === undefined ? undefined : formatCost(openSpan.cost)],
              ] as const
            ).map(([name, value]) => (value === undefined ? null : <span key={name}>{name} <b>{value}</b></span>))}
          </div>
          {(["input", "output", "error"] as const).map((part) =>
            openSpan[part] ? (
              <div key={part} className="ui-tw__dblock">
                <span className="ui-tw__caption">{words[part]}</span>
                <pre className="ui-tw__dtext" data-error={part === "error" || undefined}>{openSpan[part]}</pre>
              </div>
            ) : null,
          )}
        </div>
      ) : null}
    </div>
  );
}

const css = `
.ui-tw {
  --ui-tw-surface: var(--jk-surface, #fff);
  --ui-tw-border: var(--jk-line, #e9e9eb);
  --ui-tw-ink: var(--jk-ink, #18181b);
  --ui-tw-muted: var(--jk-sub, #74747c);
  --ui-tw-blue: var(--jk-blue, #0b74e5);
  --ui-tw-agent: var(--jk-slate, #71717a);
  --ui-tw-llm: var(--jk-accent-purple, #a855f7);
  --ui-tw-tool: var(--jk-teal, #0ea5d8);
  --ui-tw-failed: var(--jk-red-text, #dc2626);
  --ui-tw-amber: var(--jk-warm-text, #b45309);
  --ui-tw-green: var(--jk-green-text, #15803d);
  --ui-tw-label: 43%;
  container-type: inline-size; width: 100%; overflow: hidden; border: 1px solid var(--ui-tw-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-tw-surface);
  color: var(--ui-tw-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: 13px; line-height: 18px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tw {
  --ui-tw-surface: var(--jk-surface, #1b1b1e);
  --ui-tw-border: var(--jk-line, #323236);
  --ui-tw-ink: var(--jk-ink, #fafafa);
  --ui-tw-muted: var(--jk-sub, #a1a1aa);
  --ui-tw-blue: var(--jk-blue, #60a5fa);
  --ui-tw-agent: var(--jk-slate, #a1a1aa);
  --ui-tw-llm: var(--jk-accent-purple, #c084fc);
  --ui-tw-tool: var(--jk-teal, #38bdf8);
  --ui-tw-failed: var(--jk-red-text, #f87171);
  --ui-tw-amber: var(--jk-warm-text, #fbbf24);
  --ui-tw-green: var(--jk-green-text, #4ade80);
}
.ui-tw *, .ui-tw *::before, .ui-tw *::after { box-sizing: border-box; }
.ui-tw__head { display: flex; align-items: center; gap: 8px; padding: 12px 14px 12px 18px; border-bottom: 1px solid var(--ui-tw-border); }
.ui-tw__spark { flex: none; display: grid; width: 15px; height: 15px; color: var(--ui-tw-blue); }
.ui-tw__title { flex: none; font-size: 14px; font-weight: 550; }
.ui-tw__sub { flex: 1; min-width: 0; overflow: hidden; color: var(--ui-tw-muted); font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
.ui-tw__badge { --tone: var(--ui-tw-green); flex: none; display: inline-flex; align-items: center; gap: 6px; padding: 1px 8px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--tone) 11%, var(--ui-tw-surface)); color: var(--tone); }
.ui-tw__badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ui-tw__badge[data-status="running"] { --tone: var(--ui-tw-blue); }
.ui-tw__badge[data-status="running"]::before { animation: ui-tw-pulse 1.4s ease-in-out infinite; }
.ui-tw__badge[data-status="failed"] { --tone: var(--ui-tw-failed); }
.ui-tw .ui-tw__stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); row-gap: 10px; margin: 0; padding: 12px 6px; border-bottom: 1px solid var(--ui-tw-border); }
.ui-tw__stats > div { min-width: 0; padding: 0 8px 0 14px; border-left: 1px solid var(--ui-tw-border); }
.ui-tw__stats > div:first-child { border-left-color: transparent; }
.ui-tw .ui-tw__stats dt, .ui-tw__caption { margin: 0; overflow: hidden; color: var(--ui-tw-muted); font-size: 11px; font-weight: 400; line-height: 16px; letter-spacing: 0.04em; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
.ui-tw .ui-tw__stats dd { margin: 3px 0 0; font-size: 16px; font-weight: 550; line-height: 22px; font-variant-numeric: tabular-nums; }
.ui-tw__ticking > span { animation: ui-tw-tick 420ms ease-out backwards; }
.ui-tw__scroll { max-height: 560px; overflow-y: auto; }
.ui-tw__body { position: relative; padding-bottom: 14px; }
.ui-tw__axis { position: sticky; top: 0; z-index: 2; display: flex; height: 30px; margin-bottom: 4px; border-bottom: 1px solid var(--ui-tw-border); background: var(--ui-tw-surface); }
.ui-tw__label { position: relative; flex: none; display: flex; align-items: center; gap: 6px; width: var(--ui-tw-label); min-width: 0; padding: 0 12px 0 calc(8px + var(--depth, 0) * 14px); }
.ui-tw__axis .ui-tw__label { padding-left: 16px; }
.ui-tw__track { position: relative; flex: 1; min-width: 0; height: 100%; }
.ui-tw__tick { position: absolute; top: 6px; padding-left: 6px; color: var(--ui-tw-muted); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-tw__over { position: absolute; inset: 0 0 0 var(--ui-tw-label); border-left: 1px solid var(--ui-tw-border); pointer-events: none; }
.ui-tw__over--now { z-index: 3; border-left-color: transparent; }
.ui-tw__line { position: absolute; top: 0; bottom: 0; width: 1px; background: color-mix(in srgb, var(--ui-tw-border) 60%, transparent); }
.ui-tw__now { position: absolute; top: 0; bottom: 0; width: 1px; margin-left: -0.5px; background: color-mix(in srgb, var(--ui-tw-blue) 65%, transparent); }
.ui-tw__now::before { content: ""; position: absolute; top: 30px; right: 0; bottom: 0; width: 36px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--ui-tw-blue) 9%, transparent)); }
.ui-tw__head-dot { position: absolute; z-index: 4; bottom: -6px; width: 11px; height: 11px; margin-left: -5.5px; border: 3px solid var(--ui-tw-surface); border-radius: 50%; background: var(--ui-tw-blue); }
.ui-tw__head-dot::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 1px var(--ui-tw-blue); animation: ui-tw-ring 1.6s ease-out infinite; }
.ui-tw__row { --tone: var(--ui-tw-agent); position: relative; display: flex; height: 30px; cursor: pointer; outline: none; animation: ui-tw-fade 360ms ease-out backwards; }
[data-kind="llm"] { --tone: var(--ui-tw-llm); }
[data-kind="tool"] { --tone: var(--ui-tw-tool); }
.ui-tw [data-kind="failed"] { --tone: var(--ui-tw-failed); }
.ui-tw__row:hover, .ui-tw__row[data-open] { background: color-mix(in srgb, var(--ui-tw-ink) 4%, transparent); }
.ui-tw__row:focus-visible { outline: 2px solid var(--ui-tw-blue); outline-offset: -2px; }
.ui-tw__guide { position: absolute; top: 0; bottom: 0; left: calc(17px + var(--at) * 14px); width: 1px; background: var(--ui-tw-border); }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tw .ui-tw__fold { position: relative; flex: none; display: grid; place-items: center; width: 18px; height: 18px; margin: 0 -2px 0 0; padding: 0; border: 0; border-radius: var(--jk-radius-xs, 5px); background: none; color: var(--ui-tw-muted); cursor: pointer; }
.ui-tw .ui-tw__fold:hover { color: var(--ui-tw-ink); }
.ui-tw .ui-tw__fold:focus-visible, .ui-tw .ui-tw__close:focus-visible { outline: 2px solid var(--ui-tw-blue); outline-offset: -1px; }
.ui-tw__fold svg { width: 12px; height: 12px; transition: transform 160ms; }
.ui-tw .ui-tw__fold[aria-expanded="false"] svg { transform: rotate(-90deg); }
.ui-tw__icon { flex: none; display: grid; place-items: center; width: 21px; height: 21px; overflow: hidden; border: 1px solid var(--ui-tw-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-tw-surface); color: var(--tone, var(--ui-tw-agent)); font-size: 12px; }
.ui-tw__icon svg { width: 13px; height: 13px; }
.ui-tw__name { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-kind="agent"] .ui-tw__name, [data-kind="subagent"] .ui-tw__name { font-weight: 550; }
.ui-tw__note { flex: 0 1000 auto; min-width: 0; overflow: hidden; color: var(--ui-tw-muted); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.ui-tw__spin { flex: none; width: 11px; height: 11px; margin-left: auto; border: 1.5px solid color-mix(in srgb, var(--ui-tw-blue) 24%, transparent); border-top-color: var(--ui-tw-blue); border-radius: 50%; animation: ui-tw-spin 800ms linear infinite; }
.ui-tw__bar {
  position: absolute; top: 8px; height: 14px; min-width: 3px; overflow: hidden; border: 1px solid color-mix(in srgb, var(--tone) 34%, var(--ui-tw-surface)); border-radius: var(--jk-radius-xs, 4px);
  background: color-mix(in srgb, var(--tone) 10%, var(--ui-tw-surface)); animation: ui-tw-wipe 520ms cubic-bezier(0.3, 0.7, 0.3, 1) var(--wait) backwards;
}
[data-running] .ui-tw__bar { background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 6%, var(--ui-tw-surface)), color-mix(in srgb, var(--tone) 14%, var(--ui-tw-surface)) max(0px, 100% - 40px), color-mix(in srgb, var(--tone) 36%, var(--ui-tw-surface))); }
[data-running] .ui-tw__bar::after { content: ""; position: absolute; top: 0; bottom: 0; left: -90px; width: 90px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--tone) 32%, transparent) 75%, transparent); animation: ui-tw-flow 1.7s linear infinite; }
.ui-tw__text { position: absolute; top: 6px; display: inline-flex; align-items: center; gap: 6px; color: color-mix(in srgb, var(--ui-tw-ink) 68%, var(--ui-tw-surface)); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-tw__text[data-place="inside"] { color: color-mix(in srgb, var(--tone) 60%, var(--ui-tw-ink)); }
[data-kind="failed"] .ui-tw__text { color: var(--ui-tw-failed); }
.ui-tw__tag { flex: none; padding: 0 5px; border-radius: var(--jk-radius-xs, 4px); background: color-mix(in srgb, var(--ui-tw-amber) 14%, var(--ui-tw-surface)); color: var(--ui-tw-amber); font-size: 10px; font-weight: 550; line-height: 16px; letter-spacing: 0.03em; text-transform: uppercase; }
.ui-tw__detail { display: grid; gap: 9px; padding: 12px 16px 14px; border-top: 1px solid var(--ui-tw-border); animation: ui-tw-fade 240ms ease-out backwards; }
.ui-tw__dhead { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ui-tw__dhead .ui-tw__name { font-weight: 550; }
.ui-tw .ui-tw__close { flex: none; display: grid; place-items: center; width: 24px; height: 24px; margin: 0 0 0 auto; padding: 0; border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; color: var(--ui-tw-muted); cursor: pointer; }
.ui-tw .ui-tw__close:hover { background: color-mix(in srgb, var(--ui-tw-ink) 6%, transparent); color: var(--ui-tw-ink); }
.ui-tw__close svg { width: 14px; height: 14px; }
.ui-tw__dmeta { display: flex; flex-wrap: wrap; gap: 4px 16px; color: var(--ui-tw-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.ui-tw__dmeta b { color: var(--ui-tw-ink); font-weight: 550; }
.ui-tw__dblock { display: grid; gap: 4px; min-width: 0; }
.ui-tw .ui-tw__dtext { max-height: 120px; margin: 0; padding: 8px 10px; overflow-y: auto; border: 1px solid var(--ui-tw-border); border-radius: var(--jk-radius-s, 8px); background: color-mix(in srgb, var(--ui-tw-ink) 3%, transparent); color: inherit; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 12px; line-height: 18px; white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-tw .ui-tw__dtext[data-error] { color: var(--ui-tw-failed); }
@container (max-width: 520px) {
  .ui-tw .ui-tw__stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ui-tw__stats > div:nth-child(4) { border-left-color: transparent; }
  .ui-tw__scroll { --ui-tw-label: 52%; }
  .ui-tw__row .ui-tw__note { display: none; }
  .ui-tw__label { gap: 4px; padding-right: 6px; }
}
@keyframes ui-tw-flow { to { left: 100%; } }
@keyframes ui-tw-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes ui-tw-tick { from { opacity: 0.45; } }
@keyframes ui-tw-fade { from { opacity: 0; } }
@keyframes ui-tw-spin { to { transform: rotate(360deg); } }
@keyframes ui-tw-pulse { 50% { opacity: 0.3; } }
@keyframes ui-tw-ring { from { opacity: 0.9; transform: scale(1); } to { opacity: 0; transform: scale(3); } }
@media (prefers-reduced-motion: reduce) {
  .ui-tw, .ui-tw *, .ui-tw *::before, .ui-tw *::after { animation: none !important; transition: none !important; }
}
`;
