"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Files = (props: IconProps) => <Icon {...props}><path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" /><path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" /><path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /></Icon>;
const GitBranch = (props: IconProps) => <Icon {...props}><path d="M15 6a9 9 0 0 0-9 9V3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /></Icon>;
const GitCommitHorizontal = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="3" /><line x1="3" x2="9" y1="12" y2="12" /><line x1="15" x2="21" y1="12" y2="12" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type CheckpointStatus = "running" | "done" | "failed" | "stopped";

export type Checkpoint = {
  id: string;
  title: string;
  /** A small mark before the title, e.g. the tool's logo. */
  icon?: ReactNode;
  /** Id of the checkpoint it follows. */
  parent?: string;
  status?: CheckpointStatus;
  /** When it was taken, in ms. */
  at?: number;
  files?: number;
  cost?: number;
};

/** Every text the component writes itself. */
export type SavePointsLabels = {
  title: string;
  count: (n: number) => string;
  attempts: (n: number) => string;
  attempt: (n: number) => string;
  running: string;
  failed: string;
  stopped: string;
  head: string;
  files: (n: number) => string;
  rewind: (title: string) => string;
  replay: string;
};

const LABELS: SavePointsLabels = {
  title: "Checkpoints",
  count: (n) => `${n} ${n === 1 ? "checkpoint" : "checkpoints"}`,
  attempts: (n) => `${n} attempts`,
  attempt: (n) => `Attempt ${n}`,
  running: "Running",
  failed: "Failed",
  stopped: "Stopped",
  head: "Current",
  files: (n) => `${n} ${n === 1 ? "file" : "files"}`,
  rewind: (title) => `Rewind to ${title}`,
  replay: "Replay",
};

function defaultFormatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function defaultFormatCost(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

const ROW = 26;
const LANE = 14;
/** Room the line leaves around a dot */
const GAP = 6;
const BEND = 20;
const laneX = (lane: number) => 5 + lane * LANE;
const rowY = (row: number) => row * ROW + ROW / 2;

/** One try: a chain of checkpoints in its own lane, from the row it leaves to its last row */
type Attempt = { number: number; lane: number; from: number; to: number };

type Placed = { cp: Checkpoint; row: number; attempt: Attempt; parent?: Placed };

function place(checkpoints: Checkpoint[]): Placed[] {
  const placed = new Map<string, Placed>();
  const continued = new Set<string>();
  const attempts: { attempt: Attempt; parent?: Attempt }[] = [];
  checkpoints.forEach((cp, row) => {
    const parent = cp.parent === undefined ? undefined : placed.get(cp.parent);
    let attempt: Attempt;
    if (parent && !continued.has(parent.cp.id)) {
      attempt = parent.attempt;
      attempt.to = row;
      continued.add(parent.cp.id);
    } else {
      attempt = { number: attempts.length + 1, lane: 0, from: parent?.row ?? row, to: row };
      attempts.push({ attempt, parent: parent?.attempt });
    }
    placed.set(cp.id, { cp, row, attempt, parent });
  });
  attempts.forEach(({ attempt, parent }, i) => {
    let lane = parent ? parent.lane + 1 : 0;
    while (attempts.slice(0, i).some(({ attempt: other }) => other.lane === lane && other.to > attempt.from && other.from < attempt.to)) lane += 1;
    attempt.lane = lane;
  });
  return [...placed.values()];
}

function linePath({ row, attempt, parent }: Placed): string | null {
  if (!parent) return null;
  const x = laneX(attempt.lane);
  const from = laneX(parent.attempt.lane);
  const top = rowY(parent.row) + GAP;
  const end = rowY(row) - GAP;
  if (x === from) return `M${x} ${top}V${end}`;
  const bend = Math.min(BEND, end - top);
  return `M${from} ${top}C${from} ${top + bend * 0.6} ${x} ${top + bend * 0.3} ${x} ${top + bend}V${end}`;
}

export type SavePointsProps = {
  /** Checkpoints in the order they were taken. */
  checkpoints: Checkpoint[];
  /** Id of the checkpoint the agent stands on; the last one by default. */
  head?: string;
  /** Rewind was pressed on this checkpoint. */
  onRewind?: (checkpoint: Checkpoint) => void;
  /** What the run is for, next to the title. */
  task?: string;
  /**
   * Plays the checkpoints in one by one, this many ms apart, while the card is on screen.
   * Reduced motion shows everything at once.
   */
  replay?: number;
  /** Formats `at`. @default 0:42 */
  formatTime?: (ms: number) => string;
  /** Formats `cost` and the total in the bar on top. @default $0.42 */
  formatCost?: (amount: number) => string;
  labels?: Partial<SavePointsLabels>;
  className?: string;
};

export function SavePoints({
  checkpoints,
  head,
  onRewind,
  task,
  replay = 0,
  formatTime = defaultFormatTime,
  formatCost = defaultFormatCost,
  labels,
  className,
}: SavePointsProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const [played, setPlayed] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const replays = replay > 0;
  const total = checkpoints.length;
  const shown = replays ? Math.min(played, total) : total;

  useEffect(() => {
    if (!replays || !root.current) return;
    const observer = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "-15% 0px" });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [replays]);

  useEffect(() => {
    if (!replays || !onScreen || shown >= total) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPlayed(still ? total : shown + 1), still ? 0 : shown === 0 ? 200 : replay);
    return () => clearTimeout(timer);
  }, [replays, replay, onScreen, shown, total]);

  const nodes = useMemo(() => place(checkpoints), [checkpoints]);
  const visible = nodes.slice(0, shown);
  const lanes = Math.max(1, ...nodes.map((n) => n.attempt.lane + 1));
  const attempts = new Set(visible.map((n) => n.attempt)).size;
  const cost = visible.reduce((sum, n) => sum + (n.cp.cost ?? 0), 0);

  const last = visible.at(-1);
  const current = (shown === total && head !== undefined && visible.find((n) => n.cp.id === head)) || last;
  const path = new Set<Placed>();
  for (let node = current; node; node = node.parent) path.add(node);

  return (
    <div
      ref={root}
      className={cn("ui-ckp", className)}
      style={{ "--ui-ckp-gutter": `${laneX(lanes - 1) + 16}px`, "--ui-ckp-draw": `${replays ? Math.min(420, replay * 0.6) : 420}ms` } as CSSProperties}
    >
      <style href="ui-ckp" precedence="default">{css}</style>
      <div className="ui-ckp__head">
        <GitBranch className="ui-ckp__mark" size={14} aria-hidden="true" />
        <span className="ui-ckp__heading">{words.title}</span>
        {task ? <span className="ui-ckp__task">{task}</span> : null}
        <span className="ui-ckp__total">
          {[words.count(shown), attempts > 1 ? words.attempts(attempts) : null, formatCost(cost)].filter(Boolean).join(" · ")}
        </span>
        {replays ? (
          <button type="button" className="ui-ckp__replay" aria-label={words.replay} onClick={() => setPlayed(0)}>
            <RotateCcw size={13} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="ui-ckp__runs" style={{ minHeight: nodes.length * ROW }}>
        <svg className="ui-ckp__rail" width={laneX(lanes - 1) + 5} height={nodes.length * ROW} aria-hidden="true">
          {visible.map((node) => {
            const d = linePath(node);
            return d ? <path key={node.cp.id} className="ui-ckp__line" data-path={path.has(node) || undefined} d={d} pathLength={1} /> : null;
          })}
        </svg>
        <ol className="ui-ckp__list">
          {visible.map((node) => {
            const { cp, attempt } = node;
            const status = cp.status ?? "done";
            const isHead = node === current;
            const retry = attempt.number > 1 && node.parent?.attempt !== attempt;
            return (
              <li
                key={cp.id}
                className="ui-ckp__row"
                data-lane={attempt.lane}
                data-path={path.has(node) || undefined}
                data-status={status}
                data-rewind={onRewind ? "true" : undefined}
                aria-current={isHead ? "step" : undefined}
              >
                <span className="ui-ckp__dot" style={{ left: laneX(attempt.lane) }} aria-hidden="true" />
                <span className="ui-ckp__icon" aria-hidden="true">{cp.icon ?? <GitCommitHorizontal />}</span>
                <span className="ui-ckp__title" title={cp.title}>{cp.title}</span>
                {status !== "done" ? <span className="ui-ckp__tag" data-tone={status}>{words[status]}</span> : null}
                {retry ? <span className="ui-ckp__tag">{words.attempt(attempt.number)}</span> : null}
                {isHead && node !== last ? <span className="ui-ckp__tag" data-tone="head">{words.head}</span> : null}
                <span className="ui-ckp__meta">
                  {cp.files !== undefined ? (
                    <span className="ui-ckp__files" aria-label={words.files(cp.files)}>
                      <Files size={11} aria-hidden="true" />
                      {cp.files}
                    </span>
                  ) : null}
                  {cp.cost !== undefined ? <span className="ui-ckp__cost">{formatCost(cp.cost)}</span> : null}
                </span>
                {cp.at !== undefined ? <span className="ui-ckp__time">{formatTime(cp.at)}</span> : null}
                {onRewind ? (
                  <button type="button" className="ui-ckp__rewind" onClick={() => onRewind(cp)} aria-label={words.rewind(cp.title)} title={words.rewind(cp.title)}>
                    <RotateCcw size={13} aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const css = `
.ui-ckp {
  --ui-ckp-bg: var(--jk-surface, #fff);
  --ui-ckp-ink: var(--jk-ink, #1a1a1a);
  --ui-ckp-muted: var(--jk-sub, #6b6b6b);
  --ui-ckp-border: var(--jk-line, #e8e8e8);
  --ui-ckp-accent: var(--jk-blue, #0b6bd3);
  --ui-ckp-rail: #018cf8;
  --ui-ckp-danger: var(--jk-red-text, #c4320a);
  --ui-ckp-fill: color-mix(in srgb, var(--ui-ckp-ink) 6%, var(--ui-ckp-bg));
  --ui-ckp-off: color-mix(in srgb, var(--ui-ckp-ink) 18%, var(--ui-ckp-bg));
  container-type: inline-size; box-sizing: border-box; width: 100%; overflow: hidden;
  border: 1px solid var(--ui-ckp-border); border-radius: var(--jk-radius-l, 14px);
  background: var(--ui-ckp-bg); box-shadow: 0 1px 2px rgb(0 0 0 / 0.04);
  color: var(--ui-ckp-ink); font-family: var(--jk-font, "Inter", ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 20px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ckp {
  --ui-ckp-bg: var(--jk-surface, #1b1b1e);
  --ui-ckp-ink: var(--jk-ink, #ededed);
  --ui-ckp-muted: var(--jk-sub, #a6a6a6);
  --ui-ckp-border: var(--jk-line, #323236);
  --ui-ckp-accent: var(--jk-blue, #5ab0ff);
  --ui-ckp-rail: #3ba7ff;
  --ui-ckp-danger: var(--jk-red-text, #ff8a70);
}
.ui-ckp__head { display: flex; align-items: center; gap: 8px; padding: 9px 12px 6px; }
.ui-ckp__mark { flex: none; color: var(--ui-ckp-muted); }
.ui-ckp__heading { flex: none; font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-ckp__task { min-width: 0; overflow: hidden; color: var(--ui-ckp-muted); text-overflow: ellipsis; white-space: nowrap; }
.ui-ckp__total { flex: none; margin-left: auto; color: var(--ui-ckp-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ckp .ui-ckp__replay, .ui-ckp .ui-ckp__rewind {
  flex: none; display: grid; place-items: center; width: 24px; height: 24px; padding: 0;
  border: 0; border-radius: var(--jk-radius-s, 8px); background: none; color: var(--ui-ckp-muted); cursor: pointer;
}
.ui-ckp .ui-ckp__replay { margin: -2px -5px -2px -4px; }
.ui-ckp .ui-ckp__replay:hover, .ui-ckp .ui-ckp__rewind:hover { background: var(--ui-ckp-fill); color: var(--ui-ckp-ink); }
.ui-ckp .ui-ckp__replay:focus-visible, .ui-ckp .ui-ckp__rewind:focus-visible { outline: 2px solid var(--jk-focus, var(--ui-ckp-accent)); outline-offset: 1px; }
.ui-ckp__runs { position: relative; margin: 0 12px 8px; }
.ui-ckp__rail { position: absolute; inset: 0 auto auto 0; overflow: visible; }
.ui-ckp__line {
  fill: none; stroke: var(--ui-ckp-off); stroke-width: 1.5; stroke-dasharray: 1; transition: stroke 300ms;
  animation: ui-ckp-trace var(--ui-ckp-draw) ease-out both;
}
.ui-ckp__line[data-path] { stroke: var(--ui-ckp-rail); }
.ui-ckp .ui-ckp__list { margin: 0; padding: 0; list-style: none; }
.ui-ckp__row { position: relative; display: flex; align-items: center; gap: 7px; height: 26px; padding-left: var(--ui-ckp-gutter); }
.ui-ckp__dot {
  position: absolute; top: 50%; box-sizing: border-box; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border: 1.5px solid var(--ui-ckp-off);
  border-radius: 50%; background: var(--ui-ckp-bg); transition: background-color 300ms, border-color 300ms;
  animation: ui-ckp-pop 260ms calc(var(--ui-ckp-draw) * 0.8) both;
}
[data-path] > .ui-ckp__dot { border-color: var(--ui-ckp-rail); background: var(--ui-ckp-rail); }
[data-path][data-status="failed"] > .ui-ckp__dot { border-color: var(--ui-ckp-danger); background: var(--ui-ckp-danger); }
[aria-current] > .ui-ckp__dot { width: 8px; height: 8px; margin: -4px 0 0 -4px; }
[aria-current]:not([data-status="failed"]) > .ui-ckp__dot { border-color: var(--ui-ckp-rail); background: var(--ui-ckp-rail); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-ckp-rail) 20%, var(--ui-ckp-bg)); }
[data-path][data-status="running"] > .ui-ckp__dot { animation: ui-ckp-pop 260ms calc(var(--ui-ckp-draw) * 0.8) both, ui-ckp-pulse 1.4s ease-in-out infinite; }
.ui-ckp__icon, .ui-ckp__title, .ui-ckp__tag, .ui-ckp__time { transition: opacity 300ms; animation: ui-ckp-enter 320ms calc(var(--ui-ckp-draw) * 0.5) backwards; }
.ui-ckp__icon {
  flex: none; display: grid; place-items: center; width: 20px; height: 20px; border: 1px solid var(--ui-ckp-border); border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-ckp-bg); box-shadow: 0 1px 1px rgb(0 0 0 / 0.05); color: var(--ui-ckp-ink); box-sizing: border-box;
}
.ui-ckp__icon svg { width: 12px; height: 12px; }
.ui-ckp__title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ckp__tag { flex: none; padding: 0 6px; border-radius: var(--jk-radius-xs, 5px); background: var(--ui-ckp-fill); color: var(--ui-ckp-muted); font-size: var(--jk-text-caption, 11px); font-weight: 500; line-height: 19px; }
.ui-ckp__tag[data-tone="failed"] { background: color-mix(in srgb, var(--ui-ckp-danger) 10%, var(--ui-ckp-bg)); color: var(--ui-ckp-danger); }
.ui-ckp__tag:is([data-tone="running"], [data-tone="head"]) { background: color-mix(in srgb, var(--ui-ckp-accent) 10%, var(--ui-ckp-bg)); color: var(--ui-ckp-accent); }
.ui-ckp__row:not([data-path]) > :is(.ui-ckp__icon, .ui-ckp__title, .ui-ckp__tag, .ui-ckp__time) { opacity: 0.55; }
.ui-ckp__row:not([data-path]):is(:hover, :focus-within) > :is(.ui-ckp__icon, .ui-ckp__title, .ui-ckp__tag, .ui-ckp__time) { opacity: 1; }
.ui-ckp__meta { flex: none; display: flex; gap: 8px; margin-left: auto; color: var(--ui-ckp-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; opacity: 0; transition: opacity 150ms; }
.ui-ckp__row:is(:hover, :focus-within) .ui-ckp__meta { opacity: 1; }
.ui-ckp__files { display: inline-flex; align-items: center; gap: 3px; }
.ui-ckp__time { flex: none; min-width: 30px; color: var(--ui-ckp-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; text-align: right; }
.ui-ckp .ui-ckp__rewind { margin-right: -5px; }
@container (max-width: 480px) { .ui-ckp__meta { display: none; } .ui-ckp__time { margin-left: auto; } }
@media (hover: hover) {
  .ui-ckp .ui-ckp__rewind { position: absolute; right: 0; opacity: 0; }
  .ui-ckp__row:is(:hover, :focus-within) .ui-ckp__rewind { opacity: 1; }
  .ui-ckp__row[data-rewind]:is(:hover, :focus-within) > .ui-ckp__time { opacity: 0; }
}
@media (hover: none) { .ui-ckp__meta { opacity: 1; } }
@keyframes ui-ckp-trace { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ui-ckp-pop { from { transform: scale(0); } }
@keyframes ui-ckp-enter { from { opacity: 0; } }
@keyframes ui-ckp-pulse { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) {
  .ui-ckp .ui-ckp__line, .ui-ckp .ui-ckp__row > * { animation: none !important; transition: none; }
  .ui-ckp .ui-ckp__replay { display: none; }
}
`;
