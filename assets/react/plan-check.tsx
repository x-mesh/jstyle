"use client";

import { type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface PlanStep {
  id: string;
  title: string;
  /** How long it was planned to take, in ms. */
  plan: number;
  /** Ids of the steps that have to finish first. */
  deps?: string[];
  /** When it really started, in ms from the start of the run. */
  start?: number;
  /** When it really finished, in ms from the start of the run. Leave out while it runs. */
  end?: number;
  /** Small icon next to the title. */
  icon?: ReactNode;
}

export interface PlanCheckProps {
  /** Steps — list a step after the steps it waits for. */
  steps: PlanStep[];
  /** Where the run is, in ms from its start. */
  now: number;
  /** What the run is for — shown next to the heading. */
  task?: string;
  /** Extra class on the root. */
  labels?: Partial<PlanCheckLabels>;
  className?: string;
}

function pvFormat(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const PV_CSS = `
.ui-pv, .ui-pv * { box-sizing: border-box; }
:where(.ui-pv :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pv {
  width: 100%;
  --ui-pv-surface: var(--jk-surface, #ffffff);
  --ui-pv-border: var(--jk-line-strong, #e4e4e7);
  --ui-pv-ink: var(--jk-ink, #18181b);
  --ui-pv-muted: var(--jk-sub, #71717a);
  --ui-pv-focus: var(--jk-focus, #2563eb);
  --ui-pv-amber: var(--jk-warm-text, #b45309);
  --ui-pv-amber-fill: var(--jk-yellow, #f9b000);
  --ui-pv-primary: var(--jk-primary, #18181b);
  --ui-pv-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pv {
  --ui-pv-surface: var(--jk-surface, #18181b);
  --ui-pv-border: var(--jk-line-strong, #3f3f46);
  --ui-pv-ink: var(--jk-ink, #fafafa);
  --ui-pv-muted: var(--jk-sub, #a1a1aa);
  --ui-pv-focus: var(--jk-focus, #60a5fa);
  --ui-pv-amber: var(--jk-warm-text, #fbbf24);
  --ui-pv-amber-fill: var(--jk-yellow, #f9b000);
  --ui-pv-primary: var(--jk-primary, #fafafa);
  --ui-pv-on-primary: var(--jk-on-primary, #18181b);
}
.ui-pv {
  --ui-pv-label: 150px; --ui-pv-end: 40px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-pv-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-pv__root {
  border: 1px solid var(--ui-pv-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-pv-surface); padding: 10px 12px 7px;
}
.ui-pv__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; margin-bottom: 12px; min-width: 0; }
.ui-pv__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; flex: none; }
.ui-pv__task { font-size: var(--jk-text-caption, 11px); color: var(--ui-pv-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pv__sum { margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-pv-muted); font-variant-numeric: tabular-nums; }
.ui-pv__body { display: flex; flex-direction: column; gap: 5px; }
.ui-pv__row { display: flex; align-items: center; gap: 8px; min-height: 24px; }
.ui-pv__label { width: var(--ui-pv-label); flex: none; display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); font-weight: 600; min-width: 0; }
.ui-pv__licon { display: inline-flex; color: var(--ui-pv-muted); flex: none; }
.ui-pv__ltitle { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pv__track { position: relative; flex: 1; height: 22px; margin-right: var(--ui-pv-end); }
.ui-pv__ghost {
  position: absolute; top: 5px; height: 12px; box-sizing: border-box;
  border: 1.5px dashed var(--ui-pv-border); border-radius: 4px;
}
.ui-pv__bar { position: absolute; top: 5px; height: 12px; border-radius: 4px; min-width: 3px; background: var(--ui-pv-primary); }
.ui-pv__bar--over { background: var(--ui-pv-amber-fill); }
.ui-pv__bar--run {
  background: linear-gradient(100deg, var(--ui-pv-primary) 65%, color-mix(in srgb, var(--ui-pv-primary) 45%, var(--ui-pv-surface)));
  background-size: 220% 100%; animation: pv-shimmer 1.2s linear infinite;
}
@keyframes pv-shimmer { to { background-position: -220% 0; } }
@media (max-width: 520px) { .ui-pv { --ui-pv-label: 104px; } }
@media (prefers-reduced-motion: reduce) { .ui-pv__bar--run { animation: none; } }
.ui-pv__num { position: absolute; z-index: 1; top: 0; padding: 0 4px; line-height: 19px; font-size: var(--jk-text-caption, 11px); background: var(--ui-pv-surface); color: var(--ui-pv-muted); white-space: nowrap; }
.ui-pv__finalline { position: absolute; top: -1px; bottom: 20px; border-left: 1.5px dashed color-mix(in srgb, var(--ui-pv-amber) 65%, transparent); }
.ui-pv__axis { position: relative; height: 20px; margin: 0 var(--ui-pv-end) 0 calc(var(--ui-pv-label) + 10px); border-top: 1px solid var(--ui-pv-border); }
.ui-pv__tick { position: absolute; top: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-pv-muted); transform: translateX(-50%); white-space: nowrap; }
.ui-pv__tick::before { content: ""; position: absolute; top: -5px; left: 50%; height: 4px; border-left: 1px solid var(--ui-pv-border); }
`;

/** Every text the component writes itself. */
export type PlanCheckLabels = {
  title: string;
  time: (ms: number) => string;
  expected: (time: string, planned: string) => string;
  finished: (time: string, planned: string) => string;
};

const LABELS: PlanCheckLabels = {
  title: "Plan vs actual",
  time: pvFormat,
  expected: (time, planned) => `Expected ${time} · planned ${planned}`,
  finished: (time, planned) => `Finished ${time} · planned ${planned}`,
};

const PV_TICKS = [1_000, 2_000, 5_000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000, 3_600_000, 7_200_000, 21_600_000, 43_200_000, 86_400_000];

export function PlanCheck({
  steps, now, task, labels, className,
}: PlanCheckProps) {
  const words = { ...LABELS, ...labels };
  const planStart = new Map<string, number>();
  const planEnd = new Map<string, number>();
  for (const s of steps) {
    let start = 0;
    for (const d of s.deps ?? []) start = Math.max(start, planEnd.get(d) ?? 0);
    planStart.set(s.id, start);
    planEnd.set(s.id, start + s.plan);
  }
  const actualStart = (s: PlanStep): number => {
    if (s.start != null) return s.start;
    let start = 0;
    for (const d of s.deps ?? []) start = Math.max(start, steps.find((x) => x.id === d)?.end ?? 0);
    return start;
  };
  const actualEnd = (s: PlanStep): number | undefined =>
    s.end ?? (s.start != null ? now : undefined);

  const expectedEnd = new Map<string, number>();
  for (const s of steps) {
    let from = now;
    for (const d of s.deps ?? []) from = Math.max(from, expectedEnd.get(d) ?? 0);
    expectedEnd.set(s.id, s.end ?? (s.start != null ? Math.max(now, s.start + s.plan) : from + s.plan));
  }
  const expected = Math.max(0, ...expectedEnd.values());
  const planned = Math.max(0, ...planEnd.values());
  const finished = steps.every((s) => s.end != null);

  let total = expected;
  for (const s of steps) {
    total = Math.max(total, planEnd.get(s.id) ?? 0, actualEnd(s) ?? 0);
  }
  total = total * 1.06 || 1;
  const pct = (ms: number) => `${(ms / total) * 100}%`;

  const step = PV_TICKS.find((t) => total / t <= 6) ?? Math.ceil(total / 6 / 86_400_000) * 86_400_000;
  const ticks: number[] = [];
  for (let t = 0; t <= total; t += step) ticks.push(t);

  return (
    <div className={cn("ui-pv", className)}>
      <style href="ui-pv" precedence="default">{PV_CSS}</style>
      <div className="ui-pv__root">
        <div className="ui-pv__head">
          <span className="ui-pv__title">{words.title}</span>
          {task && <span className="ui-pv__task">{task}</span>}
          <span className="ui-pv__sum">
            {(finished ? words.finished : words.expected)(words.time(expected), words.time(planned))}
          </span>
        </div>
        <div className="ui-pv__body" style={{ position: "relative" }}>
          {!finished && (
            <div className="ui-pv__finalline" style={{ left: `calc(var(--ui-pv-label) + 10px + (100% - var(--ui-pv-label) - 10px - var(--ui-pv-end)) * ${expected / total})` }} />
          )}
          {steps.map((s) => {
            const aStart = actualStart(s);
            const aEnd = actualEnd(s);
            const running = s.start != null && s.end == null;
            const waiting = s.start == null && s.end == null;
            const ghostEnd = planEnd.get(s.id) ?? 0;
            const barEnd = aEnd ?? now;
            const numAt = (planStart.get(s.id) ?? 0) <= barEnd ? Math.max(barEnd, ghostEnd) : barEnd;
            const over = aEnd != null && aEnd > ghostEnd;
            return (
              <div key={s.id} className="ui-pv__row">
                <div className="ui-pv__label">
                  {s.icon && <span className="ui-pv__licon">{s.icon}</span>}
                  <span className="ui-pv__ltitle">{s.title}</span>
                </div>
                <div className="ui-pv__track">
                  <div className="ui-pv__ghost"
                    style={{ left: pct(planStart.get(s.id) ?? 0), width: pct(s.plan) }} />
                  {!waiting && (
                    <div className={cn(
                      "ui-pv__bar",
                      over && "ui-pv__bar--over",
                      running && "ui-pv__bar--run",
                    )}
                      style={{ left: pct(aStart), width: pct((aEnd ?? now) - aStart) }} />
                  )}
                  {!waiting && (
                    <span className="ui-pv__num"
                      style={{ left: `calc(${pct(numAt)} + 2px)` }}>
                      {words.time(aEnd ?? now)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          <div className="ui-pv__axis">
            {ticks.map((t) => (
              <span key={t} className="ui-pv__tick" style={{ left: pct(t) }}>{words.time(t)}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
