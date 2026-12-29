"use client";

import { useMemo, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const AlertCircle = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></Icon>;
const CheckCircle2 = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const Gavel = (props: IconProps) => <Icon {...props}><path d="m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381" /><path d="m16 16 6-6" /><path d="m21.5 10.5-8-8" /><path d="m8 8 6-6" /><path d="m8.5 7.5 8 8" /></Icon>;
const PenLine = (props: IconProps) => <Icon {...props}><path d="M13 21h8" /><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /></Icon>;
const TrendingUp = (props: IconProps) => <Icon {...props}><path d="M16 7h6v6" /><path d="m22 7-8.5 8.5-5-5L2 17" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface ReviewAgent {
  id: string;
  name: string;
  /** Dot color — blue for the writer, purple for the critic by default. */
  color?: string;
}

export interface ReviewRound {
  id: string;
  /** What the writer did this round — shown on hover, read to screen readers. */
  draft: string;
  /** The critic's one line, once the round is done. */
  critique?: string;
  /** The critic's score, 0–100. */
  score?: number;
  /** writing while the writer works, reviewing while the critic reads; done shows the critique and score. */
  phase?: "writing" | "reviewing" | "done";
}

/** Every text the component writes itself. */
export type ReviewRoundsLabels = {
  title: string;
  passed: string;
  stopped: string;
  running: string;
  writing: string;
  reviewing: string;
  rounds: string;
  round: (n: number, name: string) => string;
  target: (score: number) => string;
  progress: (round: number, total: number, left: number) => string;
  done: (rounds: number) => string;
  spiral: (total: number, done: number) => string;
};

const LABELS: ReviewRoundsLabels = {
  title: "Self-review",
  passed: "Passed",
  stopped: "Stopped",
  running: "Running",
  writing: "writing",
  reviewing: "reviewing",
  rounds: "Rounds",
  round: (n, name) => `Round ${n} · ${name}`,
  target: (score) => `target ${score}`,
  progress: (round, total, left) => `Round ${round} of ${total}${left > 0 ? ` · ${left} left` : ""}`,
  done: (rounds) => `${rounds} done`,
  spiral: (total, done) => `Spiral of ${total} rounds, ${done} done`,
};

/** Polyline points of an Archimedean spiral winding in, one turn per round,
 * starting at the top and moving clockwise. */
function srlSpiral(turns: number) {
  const cx = 100;
  const cy = 100;
  const rMax = 92;
  const rMin = 52;
  const steps = Math.max(24, turns * 72);
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = rMax - (rMax - rMin) * t;
    const ang = -Math.PI / 2 + t * turns * 2 * Math.PI;
    pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    len += Math.hypot(dx, dy);
  }
  return {
    points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
    len: Math.ceil(len),
  };
}

const SRL_CSS = `
.ui-srl, .ui-srl * { box-sizing: border-box; }
:where(.ui-srl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-srl {
  width: 100%;
  --ui-srl-surface: var(--jk-surface, #ffffff);
  --ui-srl-border: var(--jk-line-strong, #e4e4e7);
  --ui-srl-ink: var(--jk-ink, #18181b);
  --ui-srl-muted: var(--jk-sub, #71717a);
  --ui-srl-blue: var(--jk-blue, #2563eb);
  --ui-srl-green: var(--jk-green-text, #15803d);
  --ui-srl-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-srl-amber: var(--jk-warm-text, #b45309);
  --ui-srl-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-srl-amber-fill: var(--jk-yellow, #f9b000);
  --ui-srl-green-fill: var(--jk-green, #0abe3a);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-srl {
  --ui-srl-surface: var(--jk-surface, #18181b);
  --ui-srl-border: var(--jk-line-strong, #3f3f46);
  --ui-srl-ink: var(--jk-ink, #fafafa);
  --ui-srl-muted: var(--jk-sub, #a1a1aa);
  --ui-srl-blue: var(--jk-blue, #60a5fa);
  --ui-srl-green: var(--jk-green-text, #4ade80);
  --ui-srl-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-srl-amber: var(--jk-warm-text, #fbbf24);
  --ui-srl-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-srl-amber-fill: var(--jk-yellow, #f9b000);
  --ui-srl-green-fill: var(--jk-green, #0abe3a);
}
.ui-srl {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  background: var(--ui-srl-surface);
  border: 1px solid var(--ui-srl-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
  color: var(--ui-srl-ink);
}
.ui-srl__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px 7px;
  border-bottom: 1px solid var(--ui-srl-border);
}
.ui-srl__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  letter-spacing: -0.01em;
}
.ui-srl__task {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-srl-muted);
  background: color-mix(in srgb, var(--ui-srl-ink) 6%, transparent);
  border-radius: var(--jk-radius-pill, 999px);
  padding: 3px 8px;
}
.ui-srl__status {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 3px 8px;
  border: 1px solid var(--ui-srl-border);
  color: var(--ui-srl-muted);
}
.ui-srl__status--passed {
  color: var(--ui-srl-green);
  border-color: color-mix(in srgb, var(--ui-srl-green-fill) 40%, transparent);
  background: var(--ui-srl-green-tint);
}
.ui-srl__status--stopped {
  color: var(--ui-srl-amber);
  border-color: color-mix(in srgb, var(--ui-srl-amber-fill) 40%, transparent);
  background: var(--ui-srl-amber-tint);
}
.ui-srl__body {
  display: grid;
  grid-template-columns: 200px 1fr;
}
.ui-srl__spiralwrap {
  position: relative;
  display: grid;
  align-content: center;
  padding: 12px 12px;
  border-right: 1px solid var(--ui-srl-border);
}
.ui-srl__spiral {
  display: block;
  width: 100%;
  height: auto;
}
.ui-srl__spiraltrack {
  fill: none;
  stroke: var(--ui-srl-border);
  stroke-width: 3;
  stroke-linecap: round;
}
.ui-srl__spiralfill {
  fill: none;
  stroke-width: 4;
  stroke-linecap: round;
  transition: stroke-dashoffset 600ms ease;
}
.ui-srl__score {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  pointer-events: none;
}
.ui-srl__scorenum {
  font-size: 22px;
  font-weight: 750;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.ui-srl__scoredelta {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.ui-srl__scoregoal {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-srl-muted);
  font-variant-numeric: tabular-nums;
}
.ui-srl__rounds {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 7px 10px;
  min-width: 0;
}
.ui-srl__round {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 5px 7px;
  border-radius: var(--jk-radius-s, 8px);
}
.ui-srl__round:hover {
  background: color-mix(in srgb, var(--ui-srl-ink) 4%, transparent);
}
.ui-srl__av {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: white;
}
.ui-srl__roundbody {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ui-srl__roundtop {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--jk-text-small, 12.5px);
}
.ui-srl__roundname {
  font-weight: 650;
}
.ui-srl__roundphase {
  color: var(--ui-srl-muted);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-srl__roundcrit {
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-srl-muted);
}
.ui-srl__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.ui-srl__roundscore {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 2px 7px;
  border: 1px solid var(--ui-srl-border);
}
.ui-srl__roundscore--pass {
  color: var(--ui-srl-green);
  border-color: color-mix(in srgb, var(--ui-srl-green-fill) 40%, transparent);
}
.ui-srl__delta {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  color: var(--ui-srl-green);
}
.ui-srl__delta--down { color: var(--ui-srl-amber); }
.ui-srl__dots::after {
  content: "";
  display: inline-block;
  width: 1em;
  text-align: left;
  animation: srl-dots 1.2s steps(4, end) infinite;
}
@keyframes srl-dots {
  0% { content: ""; }
  25% { content: "."; }
  50% { content: ".."; }
  75% { content: "..."; }
}
.ui-srl__pulse {
  animation: srl-pulse 1.4s ease-in-out infinite;
}
@keyframes srl-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
.ui-srl__skel {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 7px;
  border-radius: var(--jk-radius-s, 8px);
}
.ui-srl__skelbar {
  flex: 1;
  height: 10px;
  border-radius: var(--jk-radius-pill, 999px);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ui-srl-ink) 7%, transparent),
    color-mix(in srgb, var(--ui-srl-ink) 13%, transparent),
    color-mix(in srgb, var(--ui-srl-ink) 7%, transparent)
  );
  background-size: 200% 100%;
  animation: srl-shimmer 1.6s linear infinite;
}
.ui-srl__skeldot {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--ui-srl-ink) 7%, transparent);
}
@keyframes srl-shimmer {
  to { background-position: -200% 0; }
}
.ui-srl__foot {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-top: 1px solid var(--ui-srl-border);
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-srl-muted);
  font-variant-numeric: tabular-nums;
}
@media (max-width: 640px) {
  .ui-srl__body { grid-template-columns: minmax(0, 1fr); }
  .ui-srl__spiralwrap { border-right: 0; border-bottom: 1px solid var(--ui-srl-border); }
  .ui-srl__spiral { max-width: 168px; margin: 0 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-srl__spiralfill,
  .ui-srl__dots::after,
  .ui-srl__pulse,
  .ui-srl__skelbar {
    animation: none;
    transition: none;
  }
}
`;

export function ReviewRounds({
  rounds,
  writer = { id: "writer", name: "Writer" },
  critic = { id: "critic", name: "Critic" },
  threshold = 85,
  maxRounds = 5,
  task,
  labels,
  className,
}: {
  /** Rounds, oldest first — pass them again whenever a round starts, moves
   * on or gets its score. */
  rounds: ReviewRound[];
  /** Who writes — blue unless you give a color. */
  writer?: ReviewAgent;
  /** Who reviews — purple unless you give a color. */
  critic?: ReviewAgent;
  /** The score a round needs to pass. */
  threshold?: number;
  /** How many rounds the loop may take — one turn of the spiral each, 1 to 12. */
  maxRounds?: number;
  /** What the loop works on, next to the title. */
  task?: string;
  labels?: Partial<ReviewRoundsLabels>;
  className?: string;
}) {
  const words = { ...LABELS, ...labels };
  const turns = Math.min(12, Math.max(1, maxRounds));
  const spiral = useMemo(() => srlSpiral(turns), [turns]);
  const writerColor = writer.color ?? "#2563eb";
  const criticColor = critic.color ?? "#7c3aed";

  const doneRounds = rounds.filter((r) => (r.phase ?? "done") === "done");
  const lastDone = doneRounds[doneRounds.length - 1];
  const prevDone = doneRounds[doneRounds.length - 2];
  const passed = doneRounds.some((r) => (r.score ?? 0) >= threshold);
  const stopped = !passed && doneRounds.length >= turns;
  const remaining = passed ? 0 : Math.max(0, turns - rounds.length);
  const frac = Math.min(1, doneRounds.length / turns);
  const delta =
    lastDone?.score != null && prevDone?.score != null
      ? lastDone.score - prevDone.score
      : null;

  return (
    <div className={cn("ui-srl", className)}>
      <style href="ui-srl" precedence="default">{SRL_CSS}</style>
      <div className="ui-srl__head">
        <span className="ui-srl__title">{words.title}</span>
        {task ? <span className="ui-srl__task" title={task}>{task}</span> : null}
        <span
          className={cn(
            "ui-srl__status",
            passed && "ui-srl__status--passed",
            stopped && "ui-srl__status--stopped",
          )}
        >
          {passed ? <CheckCircle2 size={13} /> : null}
          {stopped ? <AlertCircle size={13} /> : null}
          {passed ? words.passed : stopped ? words.stopped : words.running}
        </span>
      </div>
      <div className="ui-srl__body">
        <div className="ui-srl__spiralwrap">
          <svg
            className="ui-srl__spiral"
            viewBox="0 0 200 200"
            role="img"
            aria-label={words.spiral(turns, doneRounds.length)}
          >
            <polyline className="ui-srl__spiraltrack" points={spiral.points} />
            <polyline
              className="ui-srl__spiralfill"
              points={spiral.points}
              stroke={passed
                ? "var(--ui-srl-green)"
                : "var(--ui-srl-blue)"}
              strokeDasharray={spiral.len}
              strokeDashoffset={spiral.len * (1 - frac)}
            />
          </svg>
          <div className="ui-srl__score">
            <span className="ui-srl__scorenum">
              {lastDone?.score != null ? lastDone.score : "–"}
            </span>
            {delta != null && delta !== 0 ? (
              <span
                className="ui-srl__scoredelta"
                style={{
                  color: delta > 0 ? "var(--ui-srl-green)" : "var(--ui-srl-amber)",
                }}
              >
                <TrendingUp
                  size={11}
                  style={{
                    transform: delta < 0 ? "scaleY(-1)" : undefined,
                  }}
                />
                {delta > 0 ? `+${delta}` : delta}
              </span>
            ) : null}
            <span className="ui-srl__scoregoal">{words.target(threshold)}</span>
          </div>
        </div>
        <div className="ui-srl__rounds" role="list" aria-label={words.rounds}>
          {rounds.map((r, i) => {
            const phase = r.phase ?? "done";
            const active = phase === "writing" ? writer : phase === "reviewing" ? critic : writer;
            const isCritic = phase === "reviewing";
            const pass = (r.score ?? 0) >= threshold;
            const prev = i > 0 ? rounds[i - 1] : undefined;
            const rowDelta =
              r.score != null && prev?.score != null
                ? r.score - prev.score
                : null;
            return (
              <div
                key={r.id}
                className="ui-srl__round"
                role="listitem"
                title={r.draft}
              >
                <span
                  className={cn("ui-srl__av", phase !== "done" && "ui-srl__pulse")}
                  style={{ background: isCritic ? criticColor : writerColor }}
                >
                  {isCritic ? <Gavel size={13} /> : <PenLine size={13} />}
                </span>
                <span className="ui-srl__roundbody">
                  <span className="ui-srl__roundtop">
                    <span className="ui-srl__roundname">
                      {words.round(i + 1, active.name)}
                    </span>
                    {phase !== "done" ? (
                      <span className="ui-srl__roundphase ui-srl__dots">
                        {phase === "writing" ? words.writing : words.reviewing}
                      </span>
                    ) : null}
                  </span>
                  <span className={phase === "done" ? "ui-srl__sr" : "ui-srl__roundcrit"}>{r.draft}</span>
                  {phase === "done" && r.critique ? (
                    <span className="ui-srl__roundcrit">{r.critique}</span>
                  ) : null}
                </span>
                {r.score != null ? (
                  <span
                    className={cn(
                      "ui-srl__roundscore",
                      pass && "ui-srl__roundscore--pass",
                    )}
                  >
                    {r.score}
                    {rowDelta != null && rowDelta !== 0 ? (
                      <span className={cn("ui-srl__delta", rowDelta < 0 && "ui-srl__delta--down")}>{rowDelta > 0 ? `+${rowDelta}` : rowDelta}</span>
                    ) : null}
                  </span>
                ) : null}
              </div>
            );
          })}
          {Array.from({ length: remaining }, (_, i) => (
            <div key={`skel-${i}`} className="ui-srl__skel" aria-hidden="true">
              <span className="ui-srl__skeldot" />
              <span className="ui-srl__skelbar" style={{ maxWidth: `${120 - i * 12}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="ui-srl__foot">
        {words.progress(Math.min(rounds.length, turns), turns, remaining)}
        <span style={{ marginLeft: "auto" }}>
          {words.done(doneRounds.length)} · {words.target(threshold)}
        </span>
      </div>
    </div>
  );
}
