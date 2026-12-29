"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Brain = (props: IconProps) => <Icon {...props}><path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" /></Icon>;
const Code = (props: IconProps) => <Icon {...props}><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></Icon>;
const FlaskConical = (props: IconProps) => <Icon {...props}><path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2" /><path d="M6.453 15h11.094" /><path d="M8.5 2h7" /></Icon>;
const ListTodo = (props: IconProps) => <Icon {...props}><path d="M13 5h8" /><path d="M13 12h8" /><path d="M13 19h8" /><path d="m3 17 2 2 4-4" /><rect x="3" y="4" width="6" height="6" rx="1" /></Icon>;
const Search = (props: IconProps) => <Icon {...props}><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const ExternalLink = (props: IconProps) => <Icon {...props}><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface ReasonStep {
  id: string;
  /** Kind of the step — its color and icon come from the kinds map. */
  kind: string;
  /** What it did, shown in Steps. */
  label: string;
  /** Id of the model that did it — ties the step to its model row. */
  model?: string;
  /** How long it took. Leave out on a running step and it counts on its own. */
  ms?: number;
  running?: boolean;
}

export interface ReasonModel {
  id: string;
  name: string;
  logo?: ReactNode;
  /** How hard it thought — four small bars. */
  effort?: "low" | "medium" | "high" | "max";
  role?: string;
  provider?: string;
  tokens?: { input?: number; output?: number };
  /** Cost in dollars. */
  cost?: number;
  /** Why it was picked. */
  note?: string;
}

export interface ReasonSource {
  name: string;
  detail?: string;
  href?: string;
}

export interface ReasonKindMeta {
  label: string;
  color: string;
  icon?: ReactNode;
}

export interface ReasoningRecapProps {
  steps: ReasonStep[];
  models?: ReasonModel[];
  sources?: ReasonSource[];
  /** Count when there were more sources than you pass. */
  sourceCount?: number;
  /** Still reasoning — the header says "Reasoning" and the mark twinkles. */
  running?: boolean;
  /** How long it will likely take in ms — the grey track shows what's left. */
  estimate?: number;
  /** Names, colors and icons for kinds of your own. */
  kinds?: Record<string, ReasonKindMeta>;
  /** The agent behind it — its id picks its pixel mark. */
  agent?: { id: string; color?: string };
  defaultOpen?: boolean;
  labels?: Partial<ReasoningRecapLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type ReasoningRecapLabels = {
  running: string;
  done: string;
  soFar: (time: string) => string;
  sources: (n: number) => string;
  moreSources: (n: number) => string;
  bar: (time: string) => string;
  steps: string;
  kinds: Record<string, string>;
  effort: Record<NonNullable<ReasonModel["effort"]>, string>;
  effortLabel: string;
  provider: string;
  tokens: string;
  tokensIn: (count: string) => string;
  tokensOut: (count: string) => string;
  cost: string;
  time: (ms: number) => string;
};

const LABELS: ReasoningRecapLabels = {
  running: "Reasoning",
  done: "Reasoned",
  soFar: (time) => `${time} so far`,
  sources: (n) => `${n} source${n === 1 ? "" : "s"}`,
  moreSources: (n) => `and ${n} more`,
  bar: (time) => `Time per step, ${time} in total`,
  steps: "Steps",
  kinds: { search: "Search", analyze: "Analyze", code: "Code", test: "Test", plan: "Plan", tool: "Tool" },
  effort: { low: "low", medium: "medium", high: "high", max: "max" },
  effortLabel: "Effort",
  provider: "Provider",
  tokens: "Tokens",
  tokensIn: (count) => `${count} in`,
  tokensOut: (count) => `${count} out`,
  cost: "Cost",
  time: rsFmtMs,
};

const RS_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#ec4899", "#14b8a6"];
const RS_EFFORT: Record<string, number> = { low: 1, medium: 2, high: 3, max: 4 };

function rsHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rsPixelRows(seed: string): boolean[] {
  let h = rsHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

const RS_KIND_ICONS: Record<string, ReactNode> = {
  search: <Search size={11} aria-hidden="true" />,
  analyze: <Brain size={11} aria-hidden="true" />,
  code: <Code size={11} aria-hidden="true" />,
  test: <FlaskConical size={11} aria-hidden="true" />,
  plan: <ListTodo size={11} aria-hidden="true" />,
  tool: <Wrench size={11} aria-hidden="true" />,
};

const RS_DEFAULT_KINDS: Record<string, ReasonKindMeta> = {
  search: { label: "Search", color: "#3b82f6" },
  analyze: { label: "Analyze", color: "#8b5cf6" },
  code: { label: "Code", color: "#10b981" },
  test: { label: "Test", color: "#f97316" },
  plan: { label: "Plan", color: "#ec4899" },
  tool: { label: "Tool", color: "#14b8a6" },
};

function rsFmtMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = Math.round(ms / 100) / 10;
  if (s < 60) return `${s % 1 === 0 ? s.toFixed(0) : s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${Math.floor(s % 60)}s`;
}

function rsFmtTok(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return String(n);
}

const RS_CSS = `
.ui-rs, .ui-rs * { box-sizing: border-box; }
:where(.ui-rs :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rs {
  width: 100%;
  --ui-rs-surface: var(--jk-surface, #ffffff);
  --ui-rs-border: var(--jk-line-strong, #e4e4e7);
  --ui-rs-ink: var(--jk-ink, #18181b);
  --ui-rs-muted: var(--jk-sub, #71717a);
  --ui-rs-focus: var(--jk-focus, #2563eb);
  --ui-rs-primary: var(--jk-primary, #18181b);
  --ui-rs-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rs-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-rs-blue: var(--jk-blue, #1a6cbd);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rs {
  --ui-rs-surface: var(--jk-surface, #18181b);
  --ui-rs-border: var(--jk-line-strong, #3f3f46);
  --ui-rs-ink: var(--jk-ink, #fafafa);
  --ui-rs-muted: var(--jk-sub, #a1a1aa);
  --ui-rs-focus: var(--jk-focus, #60a5fa);
  --ui-rs-primary: var(--jk-primary, #fafafa);
  --ui-rs-on-primary: var(--jk-on-primary, #18181b);
  --ui-rs-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-rs-blue: var(--jk-blue, #5eabff);
}
.ui-rs {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rs-ink); font-size: var(--jk-text-small, 12.5px); max-width: 560px;
}
.ui-rs__card {
  border: 1px solid var(--ui-rs-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rs-surface); overflow: hidden;
}
.ui-rs__head { display: flex; align-items: center; gap: 7px; padding: 7px 12px 6px; }
.ui-rs__mark { display: grid; grid-template-columns: repeat(5, 3px); gap: 1px; flex: none; }
.ui-rs__px { width: 3px; height: 3px; border-radius: 0.5px; }
.ui-rs__mark--live .ui-rs__px { animation: ui-rs-twinkle 1.6s ease-in-out infinite; }
@keyframes ui-rs-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-rs__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rs__sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); font-variant-numeric: tabular-nums; }
.ui-rs__srcs { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; }
.ui-rs__stack { display: inline-flex; }
.ui-rs__logo {
  width: 18px; height: 18px; border-radius: var(--jk-radius-pill, 999px); display: inline-flex; align-items: center;
  justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: white;
  border: 1.5px solid var(--ui-rs-surface); background: var(--ui-rs-blue);
}
.ui-rs__logo + .ui-rs__logo { margin-left: -4px; }
.ui-rs .ui-rs__srccount {
  display: inline-flex; align-items: center; gap: 3px; cursor: pointer; border: 0; background: none;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-rs-muted); padding: 0 0;
}
.ui-rs .ui-rs__srccount:hover { color: var(--ui-rs-ink); }
.ui-rs .ui-rs__srccount:focus-visible { outline: 2px solid var(--ui-rs-focus); outline-offset: 1px; border-radius: 4px; }
.ui-rs__bar { display: flex; gap: 1.5px; height: 7px; margin: 0 14px; border-radius: 4px; overflow: hidden; }
.ui-rs__seg { border-radius: 1.5px; min-width: 2px; }
.ui-rs__seg--live { animation: ui-rs-pulse 1.4s ease-in-out infinite; }
@keyframes ui-rs-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
.ui-rs__track { flex: 1; background: color-mix(in srgb, var(--ui-rs-muted) 18%, transparent); border-radius: 1.5px; }
.ui-rs__legend { display: flex; flex-wrap: wrap; gap: 4px 8px; padding: 5px 12px 7px; }
.ui-rs__leg { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); font-variant-numeric: tabular-nums; }
.ui-rs__legdot { width: 7px; height: 7px; border-radius: 2px; }
.ui-rs__section { border-top: 1px solid var(--ui-rs-border); }
.ui-rs .ui-rs__sechead {
  display: flex; align-items: center; gap: 5px; width: 100%; cursor: pointer;
  border: 0; background: none; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 700;
  color: var(--ui-rs-ink); padding: 6px 12px; text-align: left;
}
.ui-rs .ui-rs__sechead:hover { background: color-mix(in srgb, var(--ui-rs-muted) 5%, transparent); }
.ui-rs .ui-rs__sechead:focus-visible { outline: 2px solid var(--ui-rs-focus); outline-offset: -2px; }
.ui-rs__chev { margin-left: auto; color: var(--ui-rs-muted); transition: transform 0.15s ease; }
.ui-rs__chev--open { transform: rotate(180deg); }
.ui-rs__models { display: flex; flex-direction: column; }
.ui-rs .ui-rs__model {
  display: flex; align-items: center; gap: 7px; padding: 6px 12px; cursor: pointer;
  border: 0; background: none; font: inherit; text-align: left; width: 100%; color: var(--ui-rs-ink);
}
.ui-rs .ui-rs__model:hover { background: color-mix(in srgb, var(--ui-rs-muted) 5%, transparent); }
.ui-rs .ui-rs__model:focus-visible { outline: 2px solid var(--ui-rs-focus); outline-offset: -2px; }
.ui-rs .ui-rs__model--open { background: color-mix(in srgb, var(--ui-rs-primary) 5%, transparent); }
.ui-rs__mlogo {
  width: 22px; height: 22px; border-radius: var(--jk-radius-xs, 6px); flex: none; display: inline-flex; align-items: center;
  justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-rs-blue); background: var(--ui-rs-blue-tint);
}
.ui-rs__mname { font-weight: 650; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rs__mrole { font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); flex: none; }
.ui-rs__meter { display: inline-flex; gap: 2px; align-items: flex-end; margin-left: auto; flex: none; }
.ui-rs__mbar { width: 4px; border-radius: 1px; background: color-mix(in srgb, var(--ui-rs-muted) 25%, transparent); }
.ui-rs__mtime { font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); font-variant-numeric: tabular-nums; flex: none; min-width: 38px; text-align: right; }
.ui-rs__detail {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px 10px;
  padding: 7px 12px 8px 45px; border-top: 1px dashed var(--ui-rs-border);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted);
}
.ui-rs__detail b { color: var(--ui-rs-ink); font-weight: 650; font-variant-numeric: tabular-nums; }
.ui-rs__note { grid-column: 1 / -1; }
.ui-rs__steps { display: flex; flex-direction: column; padding: 2px 12px 7px; }
.ui-rs__step { display: flex; align-items: center; gap: 6px; padding: 4px 0; }
.ui-rs__stepicon {
  width: 20px; height: 20px; border-radius: var(--jk-radius-xs, 6px); flex: none; display: inline-flex;
  align-items: center; justify-content: center; color: white;
}
.ui-rs__steplabel { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rs__stepmodel { font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); flex: none; }
.ui-rs__stepms { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-rs__src { display: flex; align-items: center; gap: 6px; padding: 4px 12px; border-top: 1px dashed var(--ui-rs-border); }
.ui-rs .ui-rs__srcname { font-weight: 650; color: var(--ui-rs-ink); text-decoration: none; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rs .ui-rs__srcname:hover { text-decoration: underline; }
.ui-rs__srcdetail { font-size: var(--jk-text-caption, 11px); color: var(--ui-rs-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rs__srcext { margin-left: auto; color: var(--ui-rs-muted); flex: none; }
@media (prefers-reduced-motion: reduce) {
  .ui-rs__mark--live .ui-rs__px, .ui-rs__seg--live { animation: none; }
}
`;

export function ReasoningRecap({
  steps, models = [], sources = [], sourceCount, running, estimate,
  kinds, agent, defaultOpen, labels, className,
}: ReasoningRecapProps) {
  const words = { ...LABELS, ...labels };
  const seen = useRef(new Map<string, { from: number; ms: number }>());
  const [, setTick] = useState(0);
  const [stepsOpen, setStepsOpen] = useState(defaultOpen ?? false);
  const [srcOpen, setSrcOpen] = useState(false);
  const [selModel, setSelModel] = useState<string | null>(null);

  const isLive = running ?? steps.some((s) => s.running);

  useEffect(() => {
    if (!isLive) return;
    const iv = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(iv);
  }, [isLive]);

  const kindMeta = useMemo(() => {
    const own = labels?.kinds ?? {};
    const named = Object.entries(RS_DEFAULT_KINDS).map(([id, meta]) => [id, { ...meta, label: own[id] ?? meta.label }]);
    return { ...Object.fromEntries(named), ...kinds } as Record<string, ReasonKindMeta>;
  }, [kinds, labels?.kinds]);
  const kindOf = (k: string): ReasonKindMeta =>
    kindMeta[k] ?? { label: words.kinds[k] ?? k, color: RS_PALETTE[rsHash(k) % RS_PALETTE.length] };

  // Each running step counts from when it was first seen running, and keeps that time once it ends without its own.
  const msOf = (s: ReasonStep): number => {
    if (s.ms != null) return s.ms;
    const known = seen.current.get(s.id);
    if (!s.running) return known?.ms ?? 0;
    const clock = known ?? { from: Date.now(), ms: 0 };
    clock.ms = Date.now() - clock.from;
    seen.current.set(s.id, clock);
    return clock.ms;
  };
  const msList = steps.map(msOf);
  const total = msList.reduce((a, b) => a + b, 0);

  const modelMs = useMemo(() => {
    const map = new Map<string, number>();
    steps.forEach((s, i) => {
      if (s.model) map.set(s.model, (map.get(s.model) ?? 0) + msList[i]);
    });
    return map;
  }, [steps, msList]);

  const effortColor = (m: ReasonModel): string => {
    const byKind = new Map<string, number>();
    steps.forEach((s, i) => {
      if (s.model === m.id) byKind.set(s.kind, (byKind.get(s.kind) ?? 0) + msList[i]);
    });
    let best = "";
    let bestMs = -1;
    for (const [k, v] of byKind) {
      if (v > bestMs) { best = k; bestMs = v; }
    }
    return best ? kindOf(best).color : "var(--ui-rs-focus)";
  };

  const srcTotal = sourceCount != null ? Math.max(sourceCount, sources.length) : sources.length;
  const srcStack = sources.slice(0, 4);

  const segs: { key: string; frac: number; color: string; live: boolean }[] = [];
  steps.forEach((s, i) => {
    segs.push({
      key: s.id,
      frac: total > 0 ? msList[i] / Math.max(total, estimate ?? 0) : 0,
      color: kindOf(s.kind).color,
      live: Boolean(s.running),
    });
  });
  const trackFrac = estimate != null && estimate > total
    ? (estimate - total) / estimate
    : 0;

  const agentColor = agent?.color ?? "#3b82f6";
  const agentRows = agent ? rsPixelRows(agent.id) : [];

  return (
    <div className={cn("ui-rs", className)}>
      <style href="ui-rs" precedence="default">{RS_CSS}</style>
      <div className="ui-rs__card">
        <div className="ui-rs__head">
          {agent && (
            <span className={cn("ui-rs__mark", isLive && "ui-rs__mark--live")} aria-hidden="true">
              {agentRows.map((on, i) => (
                <span key={i} className="ui-rs__px"
                  style={{ background: on ? agentColor : "transparent", animationDelay: `${(i % 5) * 0.12}s` }} />
              ))}
            </span>
          )}
          <span className="ui-rs__title">{isLive ? words.running : words.done}</span>
          <span className="ui-rs__sub">
            {isLive ? words.soFar(words.time(total)) : words.time(total)}
          </span>
          {srcTotal > 0 && (
            <span className="ui-rs__srcs">
              <span className="ui-rs__stack" aria-hidden="true">
                {srcStack.map((s, i) => (
                  <span key={s.name} className="ui-rs__logo"
                    style={{ background: RS_PALETTE[i % RS_PALETTE.length] }}>
                    {s.name.slice(0, 1).toUpperCase()}
                  </span>
                ))}
              </span>
              <button type="button" className="ui-rs__srccount"
                aria-expanded={srcOpen}
                onClick={() => setSrcOpen((o) => !o)}>
                {words.sources(srcTotal)}
                <ChevronDown size={11} className={cn("ui-rs__chev", srcOpen && "ui-rs__chev--open")}
                  aria-hidden="true" />
              </button>
            </span>
          )}
        </div>
        <div className="ui-rs__bar" role="img"
          aria-label={words.bar(words.time(total))}>
          {segs.map((s) => (
            <span key={s.key}
              className={cn("ui-rs__seg", s.live && "ui-rs__seg--live")}
              style={{ width: `${s.frac * 100}%`, background: s.color }} />
          ))}
          {trackFrac > 0 && <span className="ui-rs__track" style={{ width: `${trackFrac * 100}%` }} />}
        </div>
        <div className="ui-rs__legend">
          {[...new Set([...Object.keys(kindMeta), ...steps.map((s) => s.kind)])].map((k) => {
            const meta = kindOf(k);
            const ms = steps.reduce((a, s, i) => a + (s.kind === k ? msList[i] : 0), 0);
            if (ms <= 0) return null;
            return (
              <span key={k} className="ui-rs__leg">
                <span className="ui-rs__legdot" style={{ background: meta.color }} aria-hidden="true" />
                {meta.label} {words.time(ms)}
              </span>
            );
          })}
        </div>
        {models.length > 0 && (
          <div className="ui-rs__section">
            <div className="ui-rs__models">
              {models.map((m) => {
                const ms = modelMs.get(m.id) ?? 0;
                const open = selModel === m.id;
                const level = RS_EFFORT[m.effort ?? "medium"] ?? 2;
                const eColor = effortColor(m);
                return (
                  <div key={m.id}>
                    <button type="button"
                      className={cn("ui-rs__model", open && "ui-rs__model--open")}
                      aria-expanded={open}
                      onClick={() => setSelModel(open ? null : m.id)}>
                      <span className="ui-rs__mlogo" aria-hidden="true">
                        {m.logo ?? m.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="ui-rs__mname">{m.name}</span>
                      {m.role && <span className="ui-rs__mrole">{m.role}</span>}
                      {m.effort && <span className="ui-rs__meter" role="img"
                        aria-label={`${words.effortLabel}: ${words.effort[m.effort]}`}>
                        {[1, 2, 3, 4].map((n) => (
                          <span key={n} className="ui-rs__mbar"
                            style={{
                              height: 4 + n * 2.5,
                              background: n <= level ? eColor : undefined,
                            }} />
                        ))}
                      </span>}
                      <span className="ui-rs__mtime" style={m.effort ? undefined : { marginLeft: "auto" }}>{words.time(ms)}</span>
                    </button>
                    {open && (
                      <div className="ui-rs__detail">
                        {m.provider && <span>{words.provider} <b>{m.provider}</b></span>}
                        {m.tokens && (
                          <span>{words.tokens} <b>
                            {m.tokens.input != null ? words.tokensIn(rsFmtTok(m.tokens.input)) : ""}
                            {m.tokens.input != null && m.tokens.output != null ? " · " : ""}
                            {m.tokens.output != null ? words.tokensOut(rsFmtTok(m.tokens.output)) : ""}
                          </b></span>
                        )}
                        {m.cost != null && <span>{words.cost} <b>${m.cost.toFixed(2)}</b></span>}
                        {m.effort && <span>{words.effortLabel} <b>{words.effort[m.effort]}</b></span>}
                        {m.note && <span className="ui-rs__note">{m.note}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {srcOpen && srcTotal > 0 && (
          <div className="ui-rs__section">
            {sources.map((s, i) => (
              <div key={s.name} className="ui-rs__src">
                <span className="ui-rs__logo" aria-hidden="true"
                  style={{ background: RS_PALETTE[i % RS_PALETTE.length] }}>
                  {s.name.slice(0, 1).toUpperCase()}
                </span>
                {s.href ? (
                  <a className="ui-rs__srcname" href={s.href} target="_blank" rel="noreferrer">
                    {s.name}
                  </a>
                ) : (
                  <span className="ui-rs__srcname">{s.name}</span>
                )}
                {s.detail && <span className="ui-rs__srcdetail">{s.detail}</span>}
                {s.href && <ExternalLink size={11} className="ui-rs__srcext" aria-hidden="true" />}
              </div>
            ))}
            {sourceCount != null && sourceCount > sources.length && (
              <div className="ui-rs__src">
                <span className="ui-rs__srcdetail">
                  {words.moreSources(sourceCount - sources.length)}
                </span>
              </div>
            )}
          </div>
        )}
        <div className="ui-rs__section">
          <button type="button" className="ui-rs__sechead"
            aria-expanded={stepsOpen}
            onClick={() => setStepsOpen((o) => !o)}>
            {words.steps} <span className="ui-rs__sub">{steps.length}</span>
            <ChevronDown size={13} className={cn("ui-rs__chev", stepsOpen && "ui-rs__chev--open")}
              aria-hidden="true" />
          </button>
          {stepsOpen && (
            <div className="ui-rs__steps">
              {steps.map((s, i) => {
                const meta = kindOf(s.kind);
                return (
                  <div key={s.id} className="ui-rs__step">
                    <span className="ui-rs__stepicon" style={{ background: meta.color }} aria-hidden="true">
                      {meta.icon ?? RS_KIND_ICONS[s.kind]}
                    </span>
                    <span className="ui-rs__steplabel">{s.label}</span>
                    {s.model && (
                      <span className="ui-rs__stepmodel">
                        {models.find((m) => m.id === s.model)?.name ?? s.model}
                      </span>
                    )}
                    <span className="ui-rs__stepms">
                      {words.time(msList[i])}{s.running ? "…" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
