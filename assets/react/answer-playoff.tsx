"use client";

import { Fragment, useMemo, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Gavel = (props: IconProps) => <Icon {...props}><path d="m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381" /><path d="m16 16 6-6" /><path d="m21.5 10.5-8-8" /><path d="m8 8 6-6" /><path d="m8.5 7.5 8 8" /></Icon>;
const Trophy = (props: IconProps) => <Icon {...props}><path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2" /><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2" /><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3" /><path d="M4 22h16" /><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z" /><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type Contender = {
  /** Stable id, also what a verdict's `winner` points at. */
  id: string;
  /** What makes this attempt different, e.g. "Sonnet · warm". */
  name: string;
  /** e.g. the model maker's logo. */
  icon?: ReactNode;
  /** A quiet line like "118 words · 2.1s". */
  meta?: string;
  /** What it produced. */
  output?: string;
};

export type JudgeVerdict = {
  winner: string;
  reason?: string;
  /** Scores for the upper and the lower contender. */
  scores?: [number, number];
};

export type AnswerPlayoffProps = {
  /** Every attempt in seed order; neighbours meet first. When the count is not 2, 4, 8 or 16, the last ones skip a round. */
  contenders: Contender[];
  /** Judge decisions by match key "round:match", e.g. "0:2". */
  verdicts?: Record<string, JudgeVerdict>;
  /** Match the judge works on right now – both names shimmer. */
  judging?: string;
  /** Who judges, e.g. "Claude Opus". */
  judge?: string;
  /** What the attempts are for – shown muted next to the title. */
  task?: string;
  /** Use the winner; without it the final has no button. */
  onPick?: (winner: Contender) => void;
  title?: string;
  labels?: Partial<AnswerPlayoffLabels>;
  className?: string;
};

/** A contender index, undefined while the match before is open, null when nobody can come. */
type Seed = number | null | undefined;

type Match = {
  key: string;
  seeds: [Seed, Seed];
  verdict?: JudgeVerdict;
  winner: Seed;
};

function jbBuild(contenders: Contender[], verdicts: Record<string, JudgeVerdict>): Match[][] {
  const out: Match[][] = [];
  let size = 1;
  while (size < contenders.length) size *= 2;
  let seeds: Seed[] = Array.from({ length: size }, (_, i) => (i < contenders.length ? i : null));
  while (seeds.length > 1) {
    const col: Match[] = [];
    for (let i = 0; i < seeds.length; i += 2) {
      const pair: [Seed, Seed] = [seeds[i], seeds[i + 1]];
      const key = `${out.length}:${i / 2}`;
      if (pair[0] === null || pair[1] === null) {
        col.push({ key, seeds: pair, winner: pair[0] === null ? pair[1] : pair[0] });
        continue;
      }
      const verdict = verdicts[key];
      const winner = pair.find((seed) => seed !== undefined && seed !== null && contenders[seed].id === verdict?.winner);
      col.push({ key, seeds: pair, verdict: winner === undefined ? undefined : verdict, winner });
    }
    out.push(col);
    seeds = col.map((m) => m.winner);
  }
  return out;
}

const JB_CSS = `
.ui-jb, .ui-jb * { box-sizing: border-box; }
:where(.ui-jb :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-jb {
  width: 100%;
  --ui-jb-surface: var(--jk-surface, #ffffff);
  --ui-jb-border: var(--jk-line-strong, #e4e4e7);
  --ui-jb-ink: var(--jk-ink, #18181b);
  --ui-jb-muted: var(--jk-sub, #71717a);
  --ui-jb-focus: var(--jk-focus, #2563eb);
  --ui-jb-green: var(--jk-green-text, #15803d);
  --ui-jb-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-jb-green-soft: var(--jk-p-f3fbf4, #f3fbf4);
  --ui-jb-primary: var(--jk-primary, #18181b);
  --ui-jb-on-primary: var(--jk-on-primary, #ffffff);
  --ui-jb-green-fill: var(--jk-green, #0abe3a);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-jb {
  --ui-jb-surface: var(--jk-surface, #18181b);
  --ui-jb-border: var(--jk-line-strong, #3f3f46);
  --ui-jb-ink: var(--jk-ink, #fafafa);
  --ui-jb-muted: var(--jk-sub, #a1a1aa);
  --ui-jb-focus: var(--jk-focus, #60a5fa);
  --ui-jb-green: var(--jk-green-text, #4ade80);
  --ui-jb-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-jb-green-soft: var(--jk-p-f3fbf4, #212722);
  --ui-jb-primary: var(--jk-primary, #fafafa);
  --ui-jb-on-primary: var(--jk-on-primary, #18181b);
  --ui-jb-green-fill: var(--jk-green, #0abe3a);
}
.ui-jb {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-jb-ink);
}

.ui-jb__bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  padding: 7px 12px; margin-bottom: 10px;
  border: 1px solid var(--ui-jb-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-jb-surface);
}
.ui-jb__gavel {
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); flex: 0 0 auto;
  background: color-mix(in srgb, var(--ui-jb-primary) 12%, transparent);
  color: var(--ui-jb-focus);
}
.ui-jb__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-jb__task {
  min-width: 0; font-size: var(--jk-text-small, 12.5px); color: var(--ui-jb-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-jb__judge {
  margin-left: auto; display: inline-flex; align-items: center; gap: 4px;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-jb-muted); flex: 0 0 auto;
}
.ui-jb__judgedot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--ui-jb-primary);
}

.ui-jb__cols {
  display: flex; gap: 8px; overflow-x: auto;
  padding-bottom: 4px;
}
.ui-jb__col {
  display: flex; flex-direction: column; gap: 8px; min-width: 200px; flex: 1 1 0;
}
.ui-jb__matches { display: flex; flex: 1; flex-direction: column; justify-content: space-around; gap: 8px; }
.ui-jb__cols:focus-visible { outline: 2px solid var(--ui-jb-focus); outline-offset: 2px; }
.ui-jb__colhead {
  font-size: var(--jk-text-caption, 11px); font-weight: 650; letter-spacing: 0.05em;
  text-transform: uppercase; color: var(--ui-jb-muted); text-align: center;
}

.ui-jb__match {
  border: 1px solid var(--ui-jb-border); border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-jb-surface); overflow: hidden;
}
.ui-jb__match--live { border-color: color-mix(in srgb, var(--ui-jb-primary) 55%, var(--ui-jb-border)); }
.ui-jb__row {
  display: flex; align-items: baseline; gap: 6px;
  padding: 5px 8px; font-size: var(--jk-text-small, 12.5px); position: relative;
}
.ui-jb__row + .ui-jb__row { border-top: 1px solid var(--ui-jb-border); }
.ui-jb__row--win { background: var(--ui-jb-green-soft); }
.ui-jb__icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 18px; height: 18px; border-radius: 5px; flex: 0 0 auto;
  background: color-mix(in srgb, var(--ui-jb-ink) 7%, transparent);
  align-self: center; font-size: var(--jk-text-caption, 11px); color: var(--ui-jb-muted);
}
.ui-jb__name { font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.ui-jb__name--shimmer {
  background: linear-gradient(90deg,
    var(--ui-jb-muted) 25%, var(--ui-jb-ink) 50%, var(--ui-jb-muted) 75%);
  background-size: 200% 100%;
  -webkit-background-clip: text; background-clip: text;
  -webkit-text-fill-color: transparent; color: transparent;
  animation: ui-jb-shimmer 1.4s linear infinite;
}
@keyframes ui-jb-shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) {
  .ui-jb__name--shimmer { animation: none; -webkit-text-fill-color: initial; color: var(--ui-jb-ink); }
}
.ui-jb__meta { font-size: var(--jk-text-caption, 11px); color: var(--ui-jb-muted); }
.ui-jb__score {
  margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 650;
  font-variant-numeric: tabular-nums; color: var(--ui-jb-muted); flex: 0 0 auto;
}
.ui-jb__row--win .ui-jb__score { color: var(--ui-jb-green); }
.ui-jb .ui-jb__out {
  display: block; width: 100%; margin: 0; padding: 4px 8px 5px 35px; border: 0; border-top: 1px dashed var(--ui-jb-border);
  background: none; color: var(--ui-jb-muted); font-family: inherit; font-size: var(--jk-text-caption, 11px); line-height: 1.45; text-align: start; cursor: pointer;
}
.ui-jb .ui-jb__out:focus-visible { outline: 2px solid var(--ui-jb-focus); outline-offset: -2px; }
.ui-jb__outtext { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ui-jb .ui-jb__out[aria-expanded="true"] .ui-jb__outtext { display: block; }
.ui-jb__bye { padding: 4px 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-jb-muted); border-top: 1px solid var(--ui-jb-border); }
.ui-jb__reason {
  display: flex; gap: 5px; align-items: baseline;
  padding: 4px 8px; font-size: var(--jk-text-caption, 11px); line-height: 1.45;
  border-top: 1px solid var(--ui-jb-border);
  background: color-mix(in srgb, var(--ui-jb-ink) 3%, transparent);
  color: var(--ui-jb-muted);
}

.ui-jb .ui-jb__use {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--ui-jb-green-fill) 45%, var(--ui-jb-border));
  border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  background: var(--ui-jb-green-tint);
  color: var(--ui-jb-green);
}
.ui-jb .ui-jb__use:hover { background: var(--ui-jb-green-tint); }
.ui-jb .ui-jb__use:focus-visible { outline: 2px solid var(--ui-jb-focus); outline-offset: 1px; }
.ui-jb__finalwrap { display: flex; justify-content: center; padding: 6px 8px; border-top: 1px solid var(--ui-jb-border); }
.ui-jb__trophy { color: var(--ui-jb-green); }
`;

/** Every text the component writes itself. */
export type AnswerPlayoffLabels = {
  round: (round: number, total: number) => string;
  open: string;
  bye: string;
  use: (name: string) => string;
};

const LABELS: AnswerPlayoffLabels = {
  round: (round, total) => ["Final", "Semifinal", "Quarterfinal"][total - 1 - round] ?? `Round ${round + 1}`,
  open: "To be decided",
  bye: "Goes straight to the next round",
  use: (name) => `Use ${name}`,
};

export function AnswerPlayoff({
  contenders,
  verdicts = {},
  judging,
  judge,
  task,
  onPick,
  title = "Judge",
  labels,
  className,
}: AnswerPlayoffProps) {
  const words = { ...LABELS, ...labels };
  const [open, setOpen] = useState<string | null>(null);
  const cols = useMemo(() => jbBuild(contenders, verdicts), [contenders, verdicts]);
  const last = cols[cols.length - 1]?.[0]?.winner;
  const champion = typeof last === "number" ? contenders[last] : undefined;
  const settled = cols.flat().filter((m) => m.verdict !== undefined).length;

  return (
    <div className={cn("ui-jb", className)}>
      <style href="ui-jb" precedence="default">{JB_CSS}</style>
      <div className="ui-jb__bar">
        <span className="ui-jb__gavel" aria-hidden="true">
          <Gavel size={13} />
        </span>
        <span className="ui-jb__title">{title}</span>
        {task !== undefined && task !== "" && <span className="ui-jb__task">{task}</span>}
        {judge !== undefined && (
          <span className="ui-jb__judge">
            <span className="ui-jb__judgedot" aria-hidden="true" />
            {judge} · {settled}/{Math.max(0, contenders.length - 1)}
          </span>
        )}
      </div>
      <div className="ui-jb__cols" role="group" aria-label={title} tabIndex={0}>
        {cols.map((col, r) => (
          <div className="ui-jb__col" key={r}>
            <div className="ui-jb__colhead">{words.round(r, cols.length)}</div>
            <div className="ui-jb__matches">
              {col.map((m) => {
                if (m.seeds[0] === null && m.seeds[1] === null) return null;
                const live = judging === m.key && m.verdict === undefined;
                return (
                  <div key={m.key} className={cn("ui-jb__match", live && "ui-jb__match--live")}>
                    {m.seeds.map((seed, side) => {
                      if (seed === null) return <div key={side} className="ui-jb__bye">{words.bye}</div>;
                      const c = seed === undefined ? undefined : contenders[seed];
                      const score = m.verdict?.scores?.[side];
                      const id = `${m.key}:${side}`;
                      return (
                        <Fragment key={side}>
                          <div className={cn("ui-jb__row", m.verdict !== undefined && seed === m.winner && "ui-jb__row--win")}>
                            <span className="ui-jb__icon" aria-hidden="true">
                              {c?.icon ?? (seed === undefined ? "?" : seed + 1)}
                            </span>
                            <span className={cn("ui-jb__name", live && "ui-jb__name--shimmer")}>{c?.name ?? words.open}</span>
                            {c?.meta !== undefined && <span className="ui-jb__meta">{c.meta}</span>}
                            {score !== undefined && <span className="ui-jb__score">{score.toFixed(1)}</span>}
                          </div>
                          {c?.output !== undefined && (
                            <button type="button" className="ui-jb__out" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
                              <span className="ui-jb__outtext">{c.output}</span>
                            </button>
                          )}
                        </Fragment>
                      );
                    })}
                    {m.verdict?.reason !== undefined && <div className="ui-jb__reason">{m.verdict.reason}</div>}
                    {r === cols.length - 1 && champion !== undefined && onPick !== undefined && (
                      <div className="ui-jb__finalwrap">
                        <button type="button" className="ui-jb__use" onClick={() => onPick(champion)}>
                          <Trophy size={11} className="ui-jb__trophy" />
                          {words.use(champion.name)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
