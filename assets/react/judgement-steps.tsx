"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface PipeSource {
  name: string;
  logo?: ReactNode;
}

export interface PipeStep {
  id: string;
  label: string;
  /** `extract`, `check`, `infer` and `route` have their own icon. */
  kind?: string;
  ask?: string;
}

export interface PipeResult {
  value: string;
  score?: number;
  /** The value handed to the next step, shown on the line between them. */
  wire?: string;
  missing?: boolean;
  /** Replaces the step's own question for this run. */
  ask?: string;
  /** How long the step took, in milliseconds. */
  ms: number;
  cost: number;
}

export interface PipeAction {
  label: string;
  status?: string;
  via?: string;
  logo?: ReactNode;
  person?: boolean;
}

export interface PipeRun {
  id: string;
  title: string;
  text?: string;
  source?: PipeSource;
  /** What the first step is given, shown on the line that leads to it. */
  wire?: string;
  results: Record<string, PipeResult>;
  action: PipeAction;
}

export interface JudgementStepsProps {
  steps: PipeStep[];
  runs: PipeRun[];
  autoPlay?: boolean;
  labels?: Partial<JudgementStepsLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type JudgementStepsLabels = {
  input: string;
  kinds: Record<string, string>;
  asks: string;
  answer: string;
  result: string;
  steps: string;
  missing: string;
  skipped: string;
  running: string;
  done: string;
  pause: string;
  play: string;
  replay: string;
  previous: string;
  next: string;
  time: (ms: number) => string;
  total: (time: string) => string;
  via: (name: string) => string;
};

const LABELS: JudgementStepsLabels = {
  input: "Input",
  kinds: { extract: "Extraction", check: "Fact check", infer: "Inference", route: "Decision" },
  asks: "Asks",
  answer: "Answer",
  result: "Result",
  steps: "Steps",
  missing: "missing",
  skipped: "Skipped",
  running: "Running",
  done: "Done",
  pause: "Pause",
  play: "Play",
  replay: "Play again",
  previous: "Previous run",
  next: "Next run",
  time: (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms < 10 && !Number.isInteger(ms) ? ms.toFixed(2) : Math.round(ms)}ms`),
  total: (time) => `${time} total`,
  via: (name) => `via ${name}`,
};

const STEP_MS = 1400;
const ACTION_MS = 3200;
const REST_MS = 2400;
const GAP = 72;
const WIRE_Y = 72;

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const KIND_ICON: Record<string, ReactNode> = {
  extract: icon("M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15.6 15.6 20.5 20.5M10.5 7.8v5.4M7.8 10.5h5.4"),
  check: icon("M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M8.5 12.2l2.5 2.5 4.7-5"),
  infer: icon("M7.5 6.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M7.5 17.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20.5 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M7.3 7.3C10 8.5 11.5 12 16.5 12M7.3 16.7C10 15.5 11.5 12 16.5 12"),
  route: icon("M3 12h6M9 12c4 0 3-5.5 7-5.5h4M9 12c4 0 3 5.5 7 5.5h4M17.5 4l2.5 2.5L17.5 9M17.5 15l2.5 2.5-2.5 2.5"),
};
const STEP_ICON = icon("M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M12 3v5.5M12 15.5V21");
const PERSON = icon("M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4.5 20.5c.5-4 3.5-6 7.5-6s7 2 7.5 6");
const CHECK = icon("M5 12.5l4.5 4.5L19 7.5");
const ALERT = icon("M12 6v7.5M12 17.5v.010");
const PAUSE = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z" /></svg>;
const PLAY = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg>;
const REPLAY = icon("M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.7M4.5 4.5v4.2h4.2");

type Rect = { x: number; y: number; w: number; h: number };
type State = "waiting" | "running" | "done";

/** Along the row to the next card, or down and round to the start of the next row. */
function route(a: Rect, b: Rect) {
  if (b.x > a.x) {
    const [x1, x2, y] = [a.x + a.w, b.x, a.y + WIRE_Y];
    return { d: `M${x1} ${y}H${x2}`, from: [x1, y], to: [x2, y], at: [(x1 + x2) / 2, y - 15], room: x2 - x1 - 8 };
  }
  const [x1, y1, x2, y2] = [a.x + a.w / 2, a.y + a.h, b.x + b.w / 2, b.y];
  const y = (y1 + y2) / 2;
  const r = Math.max(0, Math.min(12, (x1 - x2) / 2, y2 - y));
  const d = x1 - x2 < 1 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}V${y - r}Q${x1} ${y} ${x1 - r} ${y}H${x2 + r}Q${x2} ${y} ${x2} ${y + r}V${y2}`;
  return { d, from: [x1, y1], to: [x2, y2], at: [(x1 + x2) / 2, y], room: 240 };
}

function fmtCost(n: number) {
  if (n === 0) return "$0.00";
  if (n < 0.0001) return `$${n.toFixed(6).replace(/0+$/, "")}`;
  return `$${n.toFixed(5).replace(/0+$/, "").replace(/\.$/, "")}`;
}

export function JudgementSteps({
  steps,
  runs,
  autoPlay = true,
  labels,
  className,
}: JudgementStepsProps) {
  const words = { ...LABELS, ...labels, kinds: { ...LABELS.kinds, ...labels?.kinds } };
  const canvas = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(3);
  const [rects, setRects] = useState<Rect[]>([]);
  const [runIndex, setRunIndex] = useState(0);
  const [phase, setPhase] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const index = Math.min(runIndex, Math.max(0, runs.length - 1));
  const run = runs[index];
  const still = !autoPlay || (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const finished = phase > steps.length;
  const stays = held || runs.length <= 1;

  useEffect(() => {
    if (still || paused || (finished && stays)) return;
    const timer = window.setTimeout(
      () => {
        if (finished) setRunIndex((index + 1) % runs.length);
        setPhase(finished ? 0 : phase + 1);
      },
      finished ? REST_MS : phase === steps.length ? ACTION_MS : STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [still, paused, finished, stays, phase, index, runs.length, steps.length]);

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => {
      setColumns(el.offsetWidth >= 690 ? 3 : el.offsetWidth >= 500 ? 2 : 1);
      const next = [...el.querySelectorAll<HTMLElement>(".ui-dpp__card")].map((card) => ({ x: card.offsetLeft, y: card.offsetTop, w: card.offsetWidth, h: card.offsetHeight }));
      setRects((before) => (JSON.stringify(before) === JSON.stringify(next) ? before : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [columns, steps, run]);

  if (run === undefined) return null;

  const show = (next: number) => {
    setHeld(true);
    setPaused(false);
    setRunIndex((next + runs.length) % runs.length);
    setPhase(0);
  };
  const again = finished && stays;
  const toggle = () => {
    if (again) setPhase(0);
    else if (paused) setHeld(false);
    setPaused(!again && !paused);
  };

  const stateOf = (i: number): State => (still || phase > i ? "done" : phase === i ? "running" : "waiting");
  const results = steps.flatMap((step) => run.results[step.id] ?? []);
  const totalMs = results.reduce((sum, result) => sum + result.ms, 0);
  const totalCost = results.reduce((sum, result) => sum + result.cost, 0);

  const wires = [{ text: run.wire, missing: false }, ...steps.map((step) => ({ text: run.results[step.id]?.wire, missing: run.results[step.id]?.missing === true }))];
  const lines = wires.flatMap((wire, i) => {
    const [a, b] = [rects[i], rects[i + 1]];
    return a && b ? [{ ...wire, ...route(a, b), state: i === 0 ? "done" : stateOf(i - 1) }] : [];
  });

  const mark = (state: State, missing = false) =>
    state === "waiting" ? null : (
      <span className="ui-dpp__state" data-state={missing ? "missing" : state} role="img" aria-label={state === "running" ? words.running : missing ? words.missing : words.done}>
        {state === "running" ? null : missing ? ALERT : CHECK}
      </span>
    );
  const blank = (state: State) => <span className="ui-dpp__blank" data-running={state === "running" || undefined} />;
  const glow = <span className="ui-dpp__glow" aria-hidden="true"><i /><i /></span>;
  const action = stateOf(steps.length);

  return (
    <div className={cn("ui-dpp", className)}>
      <style href="ui-dpp" precedence="default">{css}</style>
      <div className="ui-dpp__canvas" ref={canvas}>
        <ol className="ui-dpp__grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: GAP }}>
          <li className="ui-dpp__card">
            <div className="ui-dpp__top">
              <span className="ui-dpp__icon" aria-hidden="true">{run.source?.logo ?? (run.source ? [...run.source.name][0]?.toUpperCase() : STEP_ICON)}</span>
              <div className="ui-dpp__names">
                <span className="ui-dpp__name">{run.source?.name ?? words.input}</span>
                {run.source ? <span className="ui-dpp__sub">{words.input}</span> : null}
              </div>
              {still ? null : (
                <button type="button" className="ui-dpp__button" aria-label={again ? words.replay : paused ? words.play : words.pause} onClick={toggle}>
                  {again ? REPLAY : paused ? PLAY : PAUSE}
                </button>
              )}
            </div>
            <div className="ui-dpp__box ui-dpp__box--text" key={run.id}>
              <span className="ui-dpp__title">{run.title}</span>
              {run.text !== undefined ? <span className="ui-dpp__text" title={run.text}>{run.text}</span> : null}
            </div>
            {runs.length > 1 ? (
              <div className="ui-dpp__foot">
                <span>{`${index + 1} / ${runs.length}`}</span>
                <span className="ui-dpp__pager">
                  <button type="button" className="ui-dpp__button" aria-label={words.previous} onClick={() => show(index - 1)}>{icon("M14.5 6l-6 6 6 6")}</button>
                  <button type="button" className="ui-dpp__button" aria-label={words.next} onClick={() => show(index + 1)}>{icon("M9.5 6l6 6-6 6")}</button>
                </span>
              </div>
            ) : null}
          </li>
          {steps.map((step, i) => {
            const state = stateOf(i);
            const result = run.results[step.id];
            const ask = result?.ask ?? step.ask;
            const kind = step.kind ? (words.kinds[step.kind] ?? step.kind) : undefined;
            return (
              <li key={step.id} className="ui-dpp__card" data-state={state}>
                {glow}
                <div className="ui-dpp__top">
                  <span className="ui-dpp__icon" aria-hidden="true">{KIND_ICON[step.kind ?? ""] ?? STEP_ICON}</span>
                  <div className="ui-dpp__names">
                    <span className="ui-dpp__name">{step.label}</span>
                    {kind !== undefined ? <span className="ui-dpp__sub">{kind}</span> : null}
                  </div>
                  {result || state !== "done" ? mark(state, result?.missing) : null}
                </div>
                <dl className="ui-dpp__box">
                  {ask !== undefined ? <div className="ui-dpp__row"><dt>{words.asks}</dt><dd>{ask}</dd></div> : null}
                  <div className="ui-dpp__row">
                    <dt>{words.answer}</dt>
                    {state !== "done" ? (
                      <dd>{blank(state)}</dd>
                    ) : result ? (
                      <dd className="ui-dpp__answer ui-dpp__fresh" data-missing={result.missing || undefined}>
                        <span>{result.value}{result.missing ? ` · ${words.missing}` : null}</span>
                        {result.score !== undefined ? <span className="ui-dpp__score">{result.score.toFixed(2)}</span> : null}
                      </dd>
                    ) : (
                      <dd>{words.skipped}</dd>
                    )}
                  </div>
                </dl>
                <div className="ui-dpp__foot">
                  {state === "done" && result ? (
                    <><span className="ui-dpp__fresh">{words.time(result.ms)}</span><span className="ui-dpp__fresh">{fmtCost(result.cost)}</span></>
                  ) : null}
                </div>
              </li>
            );
          })}
          <li className="ui-dpp__card" data-state={action}>
            {glow}
            <div className="ui-dpp__top">
              <span className="ui-dpp__icon" aria-hidden="true">{run.action.person ? PERSON : (run.action.logo ?? [...run.action.label][0]?.toUpperCase())}</span>
              <div className="ui-dpp__names">
                <span className="ui-dpp__name">{run.action.label}</span>
                {run.action.via !== undefined ? <span className="ui-dpp__sub">{words.via(run.action.via)}</span> : null}
              </div>
              {mark(action)}
            </div>
            <dl className="ui-dpp__box">
              <div className="ui-dpp__row">
                <dt>{words.result}</dt>
                <dd>{action === "done" ? <span className="ui-dpp__answer ui-dpp__fresh">{run.action.status ?? words.done}</span> : blank(action)}</dd>
              </div>
              <div className="ui-dpp__row"><dt>{words.steps}</dt><dd className="ui-dpp__answer">{results.length}</dd></div>
            </dl>
            <div className="ui-dpp__foot">
              {action !== "waiting" ? (
                <><span className="ui-dpp__fresh">{words.total(words.time(totalMs))}</span><span className="ui-dpp__fresh">{fmtCost(totalCost)}</span></>
              ) : null}
            </div>
          </li>
        </ol>
        <svg className="ui-dpp__lines" aria-hidden="true">
          {lines.map((line, i) => (
            <g key={i} data-state={line.state} data-missing={line.missing || undefined}>
              <path className="ui-dpp__line" d={line.d} />
              {line.state === "done" ? <path key={run.id} className="ui-dpp__line ui-dpp__line--drawn" d={line.d} pathLength={1} /> : null}
              {stateOf(i) === "running" ? <path className="ui-dpp__line ui-dpp__line--light" d={line.d} pathLength={100} /> : null}
              <circle className="ui-dpp__port" cx={line.from[0]} cy={line.from[1]} r="3.5" />
              <circle className="ui-dpp__port ui-dpp__port--in" cx={line.to[0]} cy={line.to[1]} r="3.5" />
            </g>
          ))}
        </svg>
        {lines.map((line, i) =>
          line.state === "done" && line.text !== undefined ? (
            <span key={`${run.id}/${i}`} className="ui-dpp__wire" data-missing={line.missing || undefined} title={line.text} style={{ left: line.at[0], top: line.at[1], maxWidth: line.room }}>{line.text}</span>
          ) : null,
        )}
      </div>
    </div>
  );
}

const css = `
.ui-dpp {
  --ui-dpp-surface: var(--jk-surface, #fff);
  --ui-dpp-border: var(--jk-line, #e7e7e9);
  --ui-dpp-ink: var(--jk-ink, #18181b);
  --ui-dpp-muted: var(--jk-sub, #74747c);
  --ui-dpp-blue: var(--jk-blue, #0b84f3);
  --ui-dpp-green: var(--jk-green-text, #15803d);
  --ui-dpp-amber: var(--jk-warm-text, #b45309);
  --ui-dpp-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-dpp-fill: color-mix(in srgb, var(--ui-dpp-ink) 4%, var(--ui-dpp-surface));
  --ui-dpp-tint: color-mix(in srgb, var(--ui-dpp-blue) 13%, var(--ui-dpp-surface));
  --ui-dpp-blue-text: color-mix(in srgb, var(--ui-dpp-blue) 80%, var(--ui-dpp-ink));
  width: 100%; color: var(--ui-dpp-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 18px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dpp {
  --ui-dpp-surface: var(--jk-surface, #1b1b1e);
  --ui-dpp-border: var(--jk-line, #323236);
  --ui-dpp-ink: var(--jk-ink, #fafafa);
  --ui-dpp-muted: var(--jk-sub, #a1a1aa);
  --ui-dpp-blue: var(--jk-blue, #60a5fa);
  --ui-dpp-green: var(--jk-green-text, #4ade80);
  --ui-dpp-amber: var(--jk-warm-text, #fbbf24);
  --ui-dpp-amber-tint: var(--jk-warm-tint, #332a12);
}
.ui-dpp *, .ui-dpp *::before, .ui-dpp *::after { box-sizing: border-box; }
.ui-dpp__canvas { position: relative; padding: 4px; }
.ui-dpp .ui-dpp__grid { display: grid; row-gap: 56px; margin: 0; padding: 0; list-style: none; }
.ui-dpp__card {
  position: relative; display: flex; flex-direction: column; min-width: 0; margin: 0; padding: 9px 5px 5px;
  border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius-l, 14px); background: var(--ui-dpp-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); transition: border-color 400ms;
}
.ui-dpp__card[data-state="running"] { border-color: color-mix(in srgb, var(--ui-dpp-blue) 32%, var(--ui-dpp-border)); }
.ui-dpp__card[data-state="waiting"] > :not(.ui-dpp__glow) { opacity: 0.5; }
.ui-dpp__card > :not(.ui-dpp__glow) { position: relative; transition: opacity 400ms; }
.ui-dpp__glow {
  position: absolute; inset: 0; overflow: hidden; border-radius: inherit; opacity: 0; transition: opacity 600ms; pointer-events: none;
  -webkit-mask: linear-gradient(100deg, transparent 12%, black 72%); mask: linear-gradient(100deg, transparent 12%, black 72%);
}
[data-state="running"] > .ui-dpp__glow { opacity: 1; }
.ui-dpp__glow i { position: absolute; width: 95%; height: 135%; border-radius: 50%; }
.ui-dpp__glow i:first-child { top: -60%; right: -32%; background: radial-gradient(closest-side, color-mix(in srgb, var(--ui-dpp-blue) 36%, transparent), transparent); }
.ui-dpp__glow i:last-child { right: 2%; bottom: -75%; background: radial-gradient(closest-side, color-mix(in srgb, var(--ui-dpp-blue) 26%, transparent), transparent); }
[data-state="running"] > .ui-dpp__glow i:first-child { animation: ui-dpp-drift-a 2.8s ease-in-out infinite alternate; }
[data-state="running"] > .ui-dpp__glow i:last-child { animation: ui-dpp-drift-b 2.2s ease-in-out infinite alternate; }
.ui-dpp__top { display: flex; align-items: center; gap: 10px; padding: 0 6px; }
.ui-dpp__icon {
  flex: none; display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius-xs, 8px);
  background: var(--ui-dpp-surface); color: color-mix(in srgb, var(--ui-dpp-ink) 72%, var(--ui-dpp-surface)); font-size: var(--jk-text-caption, 11px); font-weight: 600;
}
.ui-dpp__icon svg { display: block; width: 17px; height: 17px; }
.ui-dpp__names { flex: 1; display: grid; min-width: 0; }
.ui-dpp__name { font-weight: 550; overflow-wrap: anywhere; }
.ui-dpp__sub { color: var(--ui-dpp-muted); font-size: var(--jk-text-caption, 11px); line-height: 16px; overflow-wrap: anywhere; }
.ui-dpp__state { flex: none; display: grid; place-items: center; width: 16px; height: 16px; color: var(--ui-dpp-green); animation: ui-dpp-pop 380ms cubic-bezier(0.34, 1.56, 0.64, 1) backwards; }
.ui-dpp__state svg { width: 15px; height: 15px; stroke-width: 2.6; }
.ui-dpp__state[data-state="missing"] { color: var(--ui-dpp-amber); }
.ui-dpp__state[data-state="running"] { width: 14px; height: 14px; border: 2px solid color-mix(in srgb, var(--ui-dpp-blue) 24%, transparent); border-top-color: var(--ui-dpp-blue); border-radius: 50%; animation: ui-dpp-spin 800ms linear infinite; }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dpp .ui-dpp__button { flex: none; display: grid; place-items: center; width: 24px; height: 24px; margin: 0; padding: 0; border: 0; border-radius: var(--jk-radius-s, 8px); background: none; color: var(--ui-dpp-muted); cursor: pointer; }
.ui-dpp .ui-dpp__button:hover { background: var(--ui-dpp-fill); color: var(--ui-dpp-ink); }
.ui-dpp .ui-dpp__button:focus-visible { outline: 2px solid var(--ui-dpp-blue); outline-offset: 1px; }
.ui-dpp__button svg { width: 15px; height: 15px; }
.ui-dpp .ui-dpp__box { flex: 1; display: grid; align-content: start; gap: 6px; min-height: 56px; margin: 9px 0 0; padding: 8px; border: 1px solid var(--ui-dpp-border); border-radius: var(--jk-radius-s, 9px); background: color-mix(in srgb, var(--ui-dpp-ink) 4%, transparent); }
.ui-dpp__box--text { animation: ui-dpp-fresh 480ms ease-out backwards; }
.ui-dpp__title { font-weight: 550; overflow-wrap: anywhere; }
.ui-dpp__text { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; color: color-mix(in srgb, var(--ui-dpp-ink) 70%, var(--ui-dpp-surface)); }
.ui-dpp__row { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 8px; min-height: 18px; }
.ui-dpp .ui-dpp__row dt { margin: 0; color: var(--ui-dpp-muted); font-weight: 400; }
.ui-dpp .ui-dpp__row dd { min-width: 0; margin: 0; color: color-mix(in srgb, var(--ui-dpp-ink) 70%, var(--ui-dpp-surface)); overflow-wrap: anywhere; }
.ui-dpp .ui-dpp__row .ui-dpp__answer { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--ui-dpp-ink); font-weight: 550; word-break: keep-all; }
.ui-dpp .ui-dpp__row .ui-dpp__answer[data-missing] { color: var(--ui-dpp-amber); }
.ui-dpp__answer > span:first-child { min-width: 0; }
.ui-dpp__score { flex: none; margin: -1px 0; padding: 1px 6px; border-radius: var(--jk-radius-xs, 5px); background: var(--ui-dpp-tint); color: var(--ui-dpp-blue-text); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
.ui-dpp__blank { display: block; width: 72px; max-width: 100%; height: 8px; margin-top: 5px; border-radius: var(--jk-radius-pill, 999px); background: color-mix(in srgb, var(--ui-dpp-ink) 10%, transparent); }
.ui-dpp__blank[data-running] { background: linear-gradient(90deg, color-mix(in srgb, var(--ui-dpp-ink) 8%, transparent) 25%, color-mix(in srgb, var(--ui-dpp-ink) 22%, transparent) 50%, color-mix(in srgb, var(--ui-dpp-ink) 8%, transparent) 75%) 100% 0 / 300% 100%; animation: ui-dpp-sheen 1.3s linear infinite; }
.ui-dpp__foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 26px; padding: 2px 6px 0; color: var(--ui-dpp-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
.ui-dpp__pager { display: flex; margin-right: -4px; }
.ui-dpp__fresh { animation: ui-dpp-fresh 480ms ease-out backwards; }
.ui-dpp__lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.ui-dpp__lines g { --line: var(--ui-dpp-blue); }
.ui-dpp__lines g[data-missing] { --line: var(--ui-dpp-amber); }
.ui-dpp__line { fill: none; stroke: var(--ui-dpp-border); stroke-width: 1.5; }
.ui-dpp__line--drawn { stroke: color-mix(in srgb, var(--line) 48%, var(--ui-dpp-surface)); stroke-dasharray: 1; animation: ui-dpp-draw 520ms ease-out backwards; }
.ui-dpp__line--light { stroke: var(--line); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 18 200; stroke-dashoffset: 18; filter: drop-shadow(0 0 3px var(--line)); animation: ui-dpp-light 1.1s ease-in-out 300ms infinite; }
.ui-dpp__port { fill: var(--ui-dpp-surface); stroke: color-mix(in srgb, var(--ui-dpp-ink) 24%, var(--ui-dpp-surface)); stroke-width: 1.75; transition: stroke 300ms; }
[data-state="done"] > .ui-dpp__port { stroke: var(--line); }
[data-state="done"] > .ui-dpp__port--in { stroke: color-mix(in srgb, var(--line) 48%, var(--ui-dpp-surface)); }
.ui-dpp__wire {
  position: absolute; overflow: hidden; padding: 1px 6px; border-radius: var(--jk-radius-xs, 5px); background: var(--ui-dpp-tint); color: var(--ui-dpp-blue-text);
  font-family: inherit; font-size: var(--jk-text-caption, 11px); line-height: 17px; text-overflow: ellipsis; white-space: nowrap;
  transform: translate(-50%, -50%); animation: ui-dpp-wire 380ms cubic-bezier(0.34, 1.56, 0.64, 1) 220ms backwards;
}
.ui-dpp__wire[data-missing] { background: var(--ui-dpp-amber-tint); color: var(--ui-dpp-amber); }
@keyframes ui-dpp-drift-a { from { transform: translate(14%, -8%) scale(0.85); } to { transform: translate(-42%, 30%) scale(1.2); } }
@keyframes ui-dpp-drift-b { from { transform: translate(-28%, 14%) scale(0.9); } to { transform: translate(30%, -30%) scale(1.25); } }
@keyframes ui-dpp-spin { to { transform: rotate(360deg); } }
@keyframes ui-dpp-sheen { to { background-position: 0 0; } }
@keyframes ui-dpp-draw { from { stroke-dashoffset: 1; } }
@keyframes ui-dpp-light { to { stroke-dashoffset: -100; } }
@keyframes ui-dpp-pop { from { opacity: 0; transform: scale(0.3); } }
@keyframes ui-dpp-wire { from { opacity: 0; transform: translate(-50%, -50%) scale(0.5); } }
@keyframes ui-dpp-fresh { from { opacity: 0; filter: blur(5px); transform: translateY(3px); } }
@media (prefers-reduced-motion: reduce) {
  .ui-dpp, .ui-dpp * { animation: none !important; transition: none !important; }
  .ui-dpp__line--light { display: none; }
}
`;
