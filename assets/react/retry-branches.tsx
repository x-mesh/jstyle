"use client";

import { useEffect, useMemo, useState, type CSSProperties, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const CircleCheck = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const CircleX = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RewindTask {
  id: string;
  label: string;
  /** Seconds on the run's clock. */
  start: number;
  end: number;
  failed?: boolean;
  tool?: string;
  tokens?: number;
}

export interface RewindCheckpoint {
  id: string;
  /** Seconds on the run's clock. */
  at: number;
  label: string;
}

export interface RewindResult {
  ok: boolean;
  label: string;
}

export interface RewindBranch {
  id: string;
  name: string;
  /** Id of the branch this one rewound from. */
  parent?: string;
  /** Id of the checkpoint this retry resumes from. */
  checkpoint?: string;
  tasks: RewindTask[];
  checkpoints?: RewindCheckpoint[];
  result?: RewindResult;
  /** A CSS colour for this branch. */
  tone?: string;
}

export interface RetryBranchesProps {
  /** The run's name, in the bar. */
  title?: string;
  branches: RewindBranch[];
  /** The agent that runs it — its pixel mark is drawn from it. */
  agentId?: string;
  /** The context window in tokens. */
  contextLimit?: number;
  /** How much faster than real time it plays. */
  speed?: number;
  /** Loop the run, the rewinds and the retries; off or reduced motion shows the end. */
  autoPlay?: boolean;
  labels?: Partial<RetryBranchesLabels>;
  className?: string;
}

function rwbHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rwbPixelRows(seed: string): boolean[] {
  let h = rwbHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

const RWB_CSS = `
.ui-rwb, .ui-rwb * { box-sizing: border-box; }
:where(.ui-rwb :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rwb {
  width: 100%;
  --ui-rwb-surface: var(--jk-surface, #ffffff);
  --ui-rwb-border: var(--jk-line-strong, #e4e4e7);
  --ui-rwb-ink: var(--jk-ink, #18181b);
  --ui-rwb-muted: var(--jk-sub, #71717a);
  --ui-rwb-focus: var(--jk-focus, #2563eb);
  --ui-rwb-green: var(--jk-green-text, #15803d);
  --ui-rwb-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-rwb-amber: var(--jk-warm-text, #b45309);
  --ui-rwb-amber-fill: var(--jk-yellow, #f9b000);
  --ui-rwb-red: var(--jk-red-text, #c81e1e);
  --ui-rwb-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-rwb-primary: var(--jk-primary, #18181b);
  --ui-rwb-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rwb-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rwb {
  --ui-rwb-surface: var(--jk-surface, #18181b);
  --ui-rwb-border: var(--jk-line-strong, #3f3f46);
  --ui-rwb-ink: var(--jk-ink, #fafafa);
  --ui-rwb-muted: var(--jk-sub, #a1a1aa);
  --ui-rwb-focus: var(--jk-focus, #60a5fa);
  --ui-rwb-green: var(--jk-green-text, #4ade80);
  --ui-rwb-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-rwb-amber: var(--jk-warm-text, #fbbf24);
  --ui-rwb-amber-fill: var(--jk-yellow, #f9b000);
  --ui-rwb-red: var(--jk-red-text, #f87171);
  --ui-rwb-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-rwb-primary: var(--jk-primary, #fafafa);
  --ui-rwb-on-primary: var(--jk-on-primary, #18181b);
  --ui-rwb-red-fill: var(--jk-red, #f44712);
}
.ui-rwb {
  --ui-rwb-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  --ui-rwb-hover: color-mix(in srgb, var(--ui-rwb-muted) 8%, transparent);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rwb-ink); font-size: var(--jk-text-small, 12.5px);
  border: 1px solid var(--ui-rwb-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rwb-surface); overflow: hidden;
}
.ui-rwb__bar {
  display: flex; align-items: center; gap: 7px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-rwb-border);
}
.ui-rwb__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rwb__mark { display: grid; grid-template-columns: repeat(5, 3px); gap: 1.5px; flex: none; }
.ui-rwb__mark i { width: 3px; height: 3px; border-radius: 0.5px; background: var(--ui-rwb-muted); opacity: 0.25; }
.ui-rwb__mark .i--on { opacity: 1; background: var(--ui-rwb-primary); }
.ui-rwb__clock { font-family: var(--ui-rwb-mono); font-size: var(--jk-text-caption, 11px); color: var(--ui-rwb-muted); font-variant-numeric: tabular-nums; }
.ui-rwb__graph { position: relative; padding: 26px 12px 4px; overflow-x: auto; }
.ui-rwb__lane, .ui-rwb__axis { min-width: 560px; }
.ui-rwb__lane { position: relative; display: flex; align-items: center; height: 26px; }
.ui-rwb__lane + .ui-rwb__lane { margin-top: 14px; }
.ui-rwb__lanehead {
  flex: none; width: 108px; padding-right: 10px; display: flex; align-items: center; gap: 4px;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-rwb-muted); overflow: hidden;
}
.ui-rwb__lanename { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.ui-rwb__lane--live .ui-rwb__lanename { color: var(--ui-rwb-ink); }
.ui-rwb__forkdot { flex: none; width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid var(--ui-rwb-tone); }
.ui-rwb__track { position: relative; flex: 1; min-width: 0; height: 100%; }
.ui-rwb__end { flex: none; width: 104px; padding-left: 8px; display: flex; }
.ui-rwb__fork { position: absolute; bottom: 15px; border: 1.5px solid var(--ui-rwb-tone); border-width: 0 0 1.5px 1.5px; border-bottom-left-radius: var(--jk-radius-xs, 6px); pointer-events: none; opacity: 0.7; }
.ui-rwb__fork--future { opacity: 0.25; }
.ui-rwb__task {
  position: absolute; top: 4px; height: 22px; border-radius: var(--jk-radius-xs, 6px); padding: 0 6px;
  display: flex; align-items: center; gap: 4px; overflow: hidden; white-space: nowrap;
  box-sizing: border-box; min-width: 3px;
  background: color-mix(in srgb, var(--ui-rwb-tone) 16%, var(--ui-rwb-surface));
  border: 1px solid color-mix(in srgb, var(--ui-rwb-tone) 34%, transparent);
  font-size: var(--jk-text-caption, 11px); cursor: default;
}
.ui-rwb__task--failed {
  background: var(--ui-rwb-red-tint);
  border-color: color-mix(in srgb, var(--ui-rwb-red-fill) 40%, transparent);
}
.ui-rwb__task--dropped {
  background: transparent; border-style: dashed; border-color: var(--ui-rwb-border);
  color: var(--ui-rwb-muted);
}
.ui-rwb__task--done { opacity: 0.92; }
.ui-rwb__task--future { opacity: 0.4; }
.ui-rwb__tasklabel { overflow: hidden; text-overflow: ellipsis; }
.ui-rwb__tasktool { font-family: var(--ui-rwb-mono); font-size: var(--jk-text-caption, 11px); color: var(--ui-rwb-muted); flex: none; }
.ui-rwb__cp {
  position: absolute; top: -2px; width: 9px; height: 9px; transform: translateX(-4.5px) rotate(45deg);
  border: 1.5px solid var(--ui-rwb-amber-fill); background: var(--ui-rwb-surface); border-radius: 1.5px; z-index: 2;
}
.ui-rwb__cplabel {
  position: absolute; top: -20px; transform: translateX(-50%); font-size: var(--jk-text-caption, 11px);
  color: var(--ui-rwb-amber); white-space: nowrap; z-index: 2;
}
.ui-rwb__result {
  height: 22px; display: inline-flex; align-items: center; gap: 4px; min-width: 0; overflow: hidden;
  padding: 0 7px; border-radius: var(--jk-radius-xs, 6px); font-size: var(--jk-text-caption, 11px); font-weight: 650; white-space: nowrap;
}
.ui-rwb__result--ok { color: var(--ui-rwb-green); background: var(--ui-rwb-green-tint); }
.ui-rwb__result--fail { color: var(--ui-rwb-red); background: var(--ui-rwb-red-tint); }
.ui-rwb__axis { position: relative; height: 16px; box-sizing: border-box; padding: 4px 104px 0 108px; font-family: var(--ui-rwb-mono); font-size: var(--jk-text-caption, 11px); color: var(--ui-rwb-muted); }
.ui-rwb__ticks { position: relative; }
.ui-rwb__axis span { position: absolute; white-space: nowrap; transform: translateX(-50%); }
.ui-rwb__ctx { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-top: 1px solid var(--ui-rwb-border); }
.ui-rwb__ctxbar { flex: 1; height: 5px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-rwb-hover); overflow: hidden; }
.ui-rwb__ctxfill { display: block; height: 100%; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-rwb-primary); transition: width 0.3s ease; }
.ui-rwb__ctxfill--hot { background: var(--ui-rwb-amber-fill); }
.ui-rwb__ctxnum { font-family: var(--ui-rwb-mono); font-size: var(--jk-text-caption, 11px); color: var(--ui-rwb-muted); font-variant-numeric: tabular-nums; }
.ui-rwb__foot { display: flex; align-items: center; gap: 5px; padding: 5px 12px; border-top: 1px solid var(--ui-rwb-border); }
.ui-rwb .ui-rwb__play {
  display: inline-flex; align-items: center; gap: 4px; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-rwb-border); background: none; cursor: pointer;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-rwb-ink);
}
.ui-rwb .ui-rwb__play:hover { background: var(--ui-rwb-hover); }
.ui-rwb .ui-rwb__play:focus-visible { outline: 2px solid var(--ui-rwb-focus); outline-offset: 1px; }
.ui-rwb__speed { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rwb-muted); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .ui-rwb__ctxfill { transition: none; } }
`;

function rwbFmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Every text the component writes itself. */
export type RetryBranchesLabels = {
  title: string;
  time: (seconds: number) => string;
  tokens: (tokens: string) => string;
  context: string;
  play: string;
  pause: string;
};

const LABELS: RetryBranchesLabels = {
  title: "Run",
  time: (seconds) => rwbFmt(seconds),
  tokens: (tokens) => `${tokens} tokens`,
  context: "Context used",
  play: "Play",
  pause: "Pause",
};

function rwbCtx(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

export function RetryBranches({
  title,
  branches,
  agentId,
  contextLimit = 200_000,
  speed = 5,
  autoPlay = true,
  labels,
  className,
}: RetryBranchesProps) {
  const words = { ...LABELS, ...labels };
  const [reduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const maxEnd = useMemo(
    () => branches.reduce((m, b) => Math.max(m, ...b.tasks.map((tk) => tk.end)), 0),
    [branches],
  );
  const [t, setT] = useState(reduced || !autoPlay ? maxEnd : 0);
  const [playing, setPlaying] = useState(autoPlay && !reduced);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prev = performance.now();
    let holdUntil = 0;
    const step = (now: number) => {
      const delta = (now - prev) / 1000;
      prev = now;
      if (holdUntil > 0) {
        if (now >= holdUntil) {
          holdUntil = 0;
          setT(0);
        }
      } else {
        setT((cur) => {
          const next = cur + delta * speed;
          if (next >= maxEnd) {
            holdUntil = now + 1200;
            return maxEnd;
          }
          return next;
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, maxEnd]);

  const startOf = (b: RewindBranch) => Math.min(...b.tasks.map((tk) => tk.start));
  const cutOf = (b: RewindBranch) =>
    branches.find((x) => x.id === b.parent)?.checkpoints?.find((c) => c.id === b.checkpoint)?.at;

  const dropped = useMemo(() => {
    const set = new Set<string>();
    for (const b of branches) {
      if (!b.parent || !b.checkpoint || !b.tasks.some((tk) => tk.start <= t)) continue;
      const parent = branches.find((x) => x.id === b.parent);
      if (!parent) continue;
      const cp = parent.checkpoints?.find((c) => c.id === b.checkpoint);
      if (!cp) continue;
      for (const tk of parent.tasks) {
        if (tk.end > cp.at) set.add(`${parent.id}/${tk.id}`);
      }
    }
    return set;
  }, [branches, t]);

  const live = branches.reduce<RewindBranch | undefined>(
    (best, b) => (b.tasks.length > 0 && startOf(b) <= t && (!best || startOf(b) >= startOf(best)) ? b : best),
    undefined,
  );
  const liveId = (live ?? branches[0])?.id;

  let ctxUsed = 0;
  const seen = new Set<string>();
  for (let b = live, until = t; b && !seen.has(b.id); ) {
    seen.add(b.id);
    for (const tk of b.tasks) if (tk.end <= until) ctxUsed += tk.tokens ?? 0;
    until = Math.min(until, cutOf(b) ?? Infinity);
    b = branches.find((x) => x.id === b?.parent);
  }

  const pct = (n: number) => `${maxEnd > 0 ? (n / maxEnd) * 100 : 0}%`;
  const ctxPct = contextLimit > 0 ? Math.min((ctxUsed / contextLimit) * 100, 100) : 0;
  const toggle = () => {
    if (!playing && t >= maxEnd) setT(0);
    setPlaying((p) => !p);
  };

  return (
    <div className={cn("ui-rwb", className)}>
      <style href="ui-rwb" precedence="default">{RWB_CSS}</style>
      <div className="ui-rwb__bar">
        <span className="ui-rwb__mark" title={agentId}>
          {rwbPixelRows(agentId ?? "").map((on, i) => (
            <i key={i} className={cn(on && "i--on")} />
          ))}
        </span>
        <span className="ui-rwb__title">{title ?? words.title}</span>
        <span className="ui-rwb__clock">
          {words.time(Math.min(t, maxEnd))} / {words.time(maxEnd)}
        </span>
      </div>
      <div className="ui-rwb__graph">
        {branches.map((b, row) => {
          const lastEnd = b.tasks.length
            ? Math.max(...b.tasks.map((tk) => tk.end))
            : 0;
          const parentRow = branches.findIndex((x) => x.id === b.parent);
          const cut = cutOf(b);
          return (
            <div
              key={b.id}
              className={cn("ui-rwb__lane", b.id === liveId && "ui-rwb__lane--live")}
              style={{ "--ui-rwb-tone": b.tone ?? "var(--ui-rwb-focus)" } as CSSProperties}
            >
              <div className="ui-rwb__lanehead">
                {b.parent && <span className="ui-rwb__forkdot" />}
                <span className="ui-rwb__lanename">{b.name}</span>
              </div>
              <div className="ui-rwb__track">
                {cut !== undefined && parentRow >= 0 && parentRow < row && b.tasks.length > 0 && (
                  <span
                    className={cn("ui-rwb__fork", startOf(b) > t && "ui-rwb__fork--future")}
                    style={{ left: pct(cut), width: `max(3px, ${pct(startOf(b) - cut)})`, height: (row - parentRow) * 44 }}
                    aria-hidden
                  />
                )}
                {b.tasks.map((tk) => {
                  const isDropped = dropped.has(`${b.id}/${tk.id}`);
                  const done = tk.end <= t;
                  const future = tk.start > t;
                  return (
                    <span
                      key={tk.id}
                      className={cn(
                        "ui-rwb__task",
                        tk.failed && "ui-rwb__task--failed",
                        isDropped && "ui-rwb__task--dropped",
                        !isDropped && done && "ui-rwb__task--done",
                        !isDropped && future && "ui-rwb__task--future",
                      )}
                      style={{ left: pct(tk.start), width: pct(tk.end - tk.start) }}
                      title={`${tk.label}${tk.tool ? ` · ${tk.tool}` : ""}${
                        tk.tokens ? ` · ${words.tokens(rwbCtx(tk.tokens))}` : ""
                      }`}
                    >
                      <span className="ui-rwb__tasklabel">{tk.label}</span>
                      {tk.tool && <span className="ui-rwb__tasktool">{tk.tool}</span>}
                    </span>
                  );
                })}
                {b.checkpoints?.map((cp) => (
                  <span key={cp.id}>
                    <span
                      className="ui-rwb__cp"
                      style={{ left: pct(cp.at) }}
                      title={cp.label}
                    />
                    <span className="ui-rwb__cplabel" style={{ left: pct(cp.at) }}>
                      {cp.label}
                    </span>
                  </span>
                ))}
              </div>
              <div className="ui-rwb__end">
                {b.result && lastEnd <= t && (
                  <span
                    className={cn("ui-rwb__result", b.result.ok ? "ui-rwb__result--ok" : "ui-rwb__result--fail")}
                    title={b.result.label}
                  >
                    {b.result.ok ? <CircleCheck size={11} /> : <CircleX size={11} />}
                    {b.result.label}
                  </span>
                )}
              </div>
            </div>
          );
        })}
        <div className="ui-rwb__axis"><div className="ui-rwb__ticks">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <span key={f} style={{ left: `${f * 100}%` }}>{words.time(Math.round(maxEnd * f))}</span>
          ))}
        </div></div>
      </div>
      <div className="ui-rwb__ctx" title={words.context}>
        <span className="ui-rwb__ctxbar">
          <span
            className={cn(
              "ui-rwb__ctxfill",
              ctxPct > 85 && "ui-rwb__ctxfill--hot",
            )}
            style={{ width: `${ctxPct}%` }}
          />
        </span>
        <span className="ui-rwb__ctxnum">
          {rwbCtx(ctxUsed)} / {rwbCtx(contextLimit)}
        </span>
      </div>
      <div className="ui-rwb__foot">
        <button
          type="button"
          className="ui-rwb__play"
          onClick={toggle}
        >
          {playing ? <Pause size={11} /> : <Play size={11} />}
          {playing ? words.pause : words.play}
        </button>
        <span className="ui-rwb__speed">{speed}×</span>
      </div>
    </div>
  );
}
