"use client";

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface PetriPlace {
  id: string;
  label: string;
  /** Grid column — halves are fine. */
  col: number;
  /** Grid row — halves are fine. */
  row: number;
  /** Tokens it starts with. */
  tokens?: number;
  /** The final place — draws a check once a token arrives. */
  kind?: "end";
}

export interface PetriTransition {
  id: string;
  label: string;
  col: number;
  row: number;
  /** Places it takes one token from each. */
  inputs: string[];
  /** Places it puts one token into each. */
  outputs: string[];
  /** Who does the step. */
  agent?: { id: string; name: string; color?: string };
  /** A step that waits for approval — drawn in amber until it fires. */
  person?: { name: string; photo?: ReactNode };
}

const PN_COL_W = 168;
const PN_ROW_H = 88;
const PN_CX = 88;
const PN_CY = 56;

function pnX(col: number): number {
  return col * PN_COL_W + PN_CX;
}

function pnY(row: number): number {
  return row * PN_ROW_H + PN_CY;
}

const PN_CSS = `
.ui-pn, .ui-pn * { box-sizing: border-box; }
:where(.ui-pn :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pn {
  width: 100%;
  --ui-pn-surface: var(--jk-surface, #ffffff);
  --ui-pn-border: var(--jk-line-strong, #e4e4e7);
  --ui-pn-ink: var(--jk-ink, #18181b);
  --ui-pn-muted: var(--jk-sub, #71717a);
  --ui-pn-focus: var(--jk-focus, #2563eb);
  --ui-pn-green: var(--jk-green-text, #15803d);
  --ui-pn-amber: var(--jk-warm-text, #b45309);
  --ui-pn-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pn {
  --ui-pn-surface: var(--jk-surface, #18181b);
  --ui-pn-border: var(--jk-line-strong, #3f3f46);
  --ui-pn-ink: var(--jk-ink, #fafafa);
  --ui-pn-muted: var(--jk-sub, #a1a1aa);
  --ui-pn-focus: var(--jk-focus, #60a5fa);
  --ui-pn-green: var(--jk-green-text, #4ade80);
  --ui-pn-amber: var(--jk-warm-text, #fbbf24);
  --ui-pn-red: var(--jk-red-text, #f87171);
}
.ui-pn {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-pn-ink); font-size: 12.5px;
}
.ui-pn__root {
  border: 1px solid var(--ui-pn-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-pn-surface); overflow: hidden;
}
.ui-pn__head {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 11px 14px;
  border-bottom: 1px solid var(--ui-pn-border);
}
.ui-pn__name { font-size: 13px; font-weight: 700; }
.ui-pn__headbtns { display: inline-flex; gap: 6px; margin-left: auto; }
.ui-pn .ui-pn__hbtn {
  cursor: pointer; border: 1px solid var(--ui-pn-border); border-radius: var(--jk-radius-xs, 6px);
  padding: 3px 10px; font: inherit; font-size: 10.5px; font-weight: 600;
  background: var(--ui-pn-surface); color: var(--ui-pn-ink);
}
.ui-pn .ui-pn__hbtn:hover { border-color: var(--ui-pn-focus); color: var(--ui-pn-focus); }
.ui-pn .ui-pn__hbtn:focus-visible { outline: 2px solid var(--ui-pn-focus); outline-offset: 1px; }
.ui-pn__scroll { overflow-x: auto; }
.ui-pn__stage { position: relative; }
.ui-pn__edges { position: absolute; inset: 0; pointer-events: none; }
.ui-pn__edge { stroke: color-mix(in srgb, var(--ui-pn-muted) 55%, transparent); stroke-width: 1.5; fill: none; }
.ui-pn__edge--live { stroke: var(--ui-pn-focus); }
.ui-pn__arrow { fill: var(--ui-pn-muted); }
.ui-pn__note { font-size: 11px; color: var(--ui-pn-muted); }
.ui-pn__note--bad { color: var(--ui-pn-red); }
.ui-pn__place { position: absolute; transform: translate(-50%, -50%); text-align: center; }
.ui-pn__circle {
  width: 46px; height: 46px; border-radius: 50%; margin: 0 auto;
  border: 2.5px solid var(--ui-pn-ink); background: var(--ui-pn-surface);
  display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
  gap: 3px; padding: 6px; box-sizing: border-box;
}
.ui-pn__circle--end { border-style: double; border-width: 4px; }
.ui-pn__pix { width: 7px; height: 7px; background: var(--ui-pn-ink); border-radius: 1.5px; }
.ui-pn__check { color: var(--ui-pn-green); display: inline-flex; align-items: center; font-size: 11px; font-weight: 700; }
.ui-pn__plabel {
  margin-top: 4px; font-size: 10px; color: var(--ui-pn-muted); max-width: 96px;
  margin-left: auto; margin-right: auto; line-height: 1.3;
}
.ui-pn__card {
  position: absolute; transform: translate(-50%, -50%); width: 158px;
  border: 1.5px solid var(--ui-pn-border); border-radius: var(--jk-radius, 10px);
  background: var(--ui-pn-surface); padding: 7px 9px;
  display: flex; flex-direction: column; gap: 5px;
}
.ui-pn__card--ready { border-color: color-mix(in srgb, var(--ui-pn-focus) 55%, var(--ui-pn-border)); }
.ui-pn__card--work { border-color: var(--ui-pn-focus); }
.ui-pn__card--amber { border-color: var(--ui-pn-amber); background: color-mix(in srgb, var(--ui-pn-amber) 7%, var(--ui-pn-surface)); }
.ui-pn__cardtop { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-pn__tile {
  width: 20px; height: 20px; border-radius: var(--jk-radius-xs, 6px); flex: none; overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--ui-pn-focus) 12%, var(--ui-pn-surface));
}
.ui-pn__pixmark { display: grid; grid-template-columns: repeat(2, 5px); gap: 2px; }
.ui-pn__pixmark i { width: 5px; height: 5px; border-radius: 1px; display: block; }
.ui-pn__photo {
  width: 20px; height: 20px; border-radius: 50%; flex: none; overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--ui-pn-amber) 22%, var(--ui-pn-surface));
  color: var(--ui-pn-amber); font-size: 9px; font-weight: 700;
}
.ui-pn__who { font-size: 10px; color: var(--ui-pn-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pn__ring { margin-left: auto; flex: none; }
.ui-pn__ringtxt { font-size: 8.5px; font-weight: 700; fill: var(--ui-pn-muted); }
.ui-pn__label { font-size: 11.5px; font-weight: 650; line-height: 1.25; }
.ui-pn__state { display: flex; align-items: center; gap: 5px; font-size: 9.5px; color: var(--ui-pn-muted); }
.ui-pn__dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ui-pn-border); flex: none; }
.ui-pn__dot--ready { background: var(--ui-pn-focus); }
.ui-pn__dot--work { background: var(--ui-pn-focus); animation: pn-pulse 1s ease-in-out infinite; }
.ui-pn__dot--amber { background: var(--ui-pn-amber); animation: pn-pulse 1.4s ease-in-out infinite; }
@keyframes pn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) {
  .ui-pn__dot--work, .ui-pn__dot--amber { animation: none; }
}
.ui-pn__pixmore { font-size: 8.5px; font-weight: 700; color: var(--ui-pn-ink); }
.ui-pn .ui-pn__approve {
  margin-left: auto; cursor: pointer; border: 1px solid var(--ui-pn-amber);
  border-radius: var(--jk-radius-xs, 6px); padding: 2px 8px; font: inherit; font-size: 9.5px; font-weight: 650;
  background: color-mix(in srgb, var(--ui-pn-amber) 14%, var(--ui-pn-surface));
  color: var(--ui-pn-amber);
}
.ui-pn .ui-pn__approve:disabled { opacity: 0.5; cursor: default; }
.ui-pn .ui-pn__approve:hover:not(:disabled) { background: color-mix(in srgb, var(--ui-pn-amber) 26%, var(--ui-pn-surface)); }
.ui-pn .ui-pn__approve:focus-visible { outline: 2px solid var(--ui-pn-focus); outline-offset: 1px; }
`;

const PN_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f97316"];
const PN_RING = 2 * Math.PI * 9;

function pnHashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Where a line from a point in a box to another point leaves the box. */
function pnEdge(x: number, y: number, toX: number, toY: number, halfW: number, up: number, down: number) {
  const dx = toX - x;
  const dy = toY - y;
  const t = Math.min(1, dx === 0 ? Infinity : halfW / Math.abs(dx), dy === 0 ? Infinity : (dy < 0 ? up : down) / Math.abs(dy));
  return { x: x + dx * t, y: y + dy * t };
}

type PNState = {
  /** The step of the run that fires; -1 before the start, run.length after the end. */
  at: number;
  /** False until the step has taken its tokens. */
  begun: boolean;
  tokens: Record<string, number>;
  stages: Record<string, "asks" | "works">;
  /** The transition that lacked a token. */
  stuck: string | null;
};

export type PetriNetProps = {
  /** Places — circles holding tokens. */
  places: PetriPlace[];
  /** Transitions — cards that take from inputs and give to outputs. */
  transitions: PetriTransition[];
  /** Title shown in the head. */
  name?: string;
  /** Ordered steps to fire. An array entry fires its transitions together. */
  run?: (string | string[])[];
  /** Restart the sequence when it finishes. Defaults to true. */
  loop?: boolean;
  /** Milliseconds of base pace. Agent work takes twice this. Defaults to 650. */
  pace?: number;
  /** Called each time a transition gives its tokens. */
  onFire?: (id: string) => void;
  labels?: Partial<PetriNetLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type PetriNetLabels = {
  title: string;
  start: string;
  pause: string;
  resume: string;
  reset: string;
  approve: string;
  asks: string;
  works: string;
  ready: string;
  waits: string;
  finished: string;
  tokens: (n: number) => string;
  stuck: (step: string) => string;
};

const LABELS: PetriNetLabels = {
  title: "Flow of work",
  start: "Start",
  pause: "Pause",
  resume: "Resume",
  reset: "Reset",
  approve: "Approve",
  asks: "Needs approval",
  works: "Working",
  ready: "Ready",
  waits: "Waiting",
  finished: "Finished",
  tokens: (n) => `${n} ${n === 1 ? "token" : "tokens"}`,
  stuck: (step) => `${step} has no token to take`,
};

export function PetriNet({
  places,
  transitions,
  name,
  run,
  loop = true,
  pace = 650,
  onFire,
  labels,
  className,
}: PetriNetProps) {
  const words = { ...LABELS, ...labels };
  const begin = (at: number): PNState => ({ at, begun: false, tokens: Object.fromEntries(places.map((p) => [p.id, p.tokens ?? 0])), stages: {}, stuck: null });
  const [state, setState] = useState(() => begin(-1));
  const [running, setRunning] = useState(false);
  const { at, begun, tokens, stages, stuck } = state;
  const steps = run ?? [];
  const finished = steps.length > 0 && at >= steps.length;
  const placeById = new Map(places.map((p) => [p.id, p]));
  const hasTokens = (t: PetriTransition, have: Record<string, number>) => t.inputs.every((id) => (have[id] ?? 0) > 0);
  const add = (have: Record<string, number>, ids: string[], n: number) => {
    const next = { ...have };
    for (const id of ids) next[id] = (next[id] ?? 0) + n;
    return next;
  };

  const tick = () => {
    if (finished) return setState(begin(0));
    if (!begun) {
      const next: PNState = { ...state, begun: true, stages: {} };
      for (const id of [steps[at]].flat()) {
        const t = transitions.find((one) => one.id === id);
        if (!t) continue;
        if (!hasTokens(t, next.tokens)) {
          setRunning(false);
          return setState({ ...state, stuck: t.label });
        }
        if (!t.person) next.tokens = add(next.tokens, t.inputs, -1);
        next.stages[id] = t.person ? "asks" : "works";
      }
      return setState(next);
    }
    const fired = transitions.filter((t) => stages[t.id] === "works");
    let have = tokens;
    for (const t of fired) have = add(have, t.outputs, 1);
    const left = Object.fromEntries(Object.entries(stages).filter(([, stage]) => stage === "asks"));
    const over = Object.keys(left).length === 0;
    setState({ ...state, tokens: have, stages: left, at: over ? at + 1 : at, begun: !over });
    if (over && at + 1 >= steps.length && !loop) setRunning(false);
    for (const t of fired) onFire?.(t.id);
  };
  const latest = useRef(tick);
  useEffect(() => {
    latest.current = tick;
  });
  const works = Object.values(stages).includes("works");
  const asks = Object.values(stages).includes("asks");
  useEffect(() => {
    if (!running || (begun && !works && asks)) return;
    const timer = window.setTimeout(() => latest.current(), works ? pace * 2 : finished ? pace + 600 : 180);
    return () => window.clearTimeout(timer);
  }, [running, begun, works, asks, finished, at, pace]);

  const approve = (t: PetriTransition) => {
    if (!hasTokens(t, tokens)) {
      setRunning(false);
      return setState({ ...state, stuck: t.label });
    }
    setState({ ...state, tokens: add(tokens, t.inputs, -1), stages: { ...stages, [t.id]: "works" } });
  };
  const toggle = () => {
    if (!running && (at < 0 || finished || stuck !== null)) setState(begin(0));
    setRunning(!running);
  };

  const cols = [...places, ...transitions].map((one) => one.col);
  const rows = [...places, ...transitions].map((one) => one.row);
  const width = Math.max(0, ...cols) * PN_COL_W + PN_CX * 2;
  const height = Math.max(0, ...rows) * PN_ROW_H + PN_CY * 2;
  const line = (t: PetriTransition, id: string, into: boolean) => {
    const p = placeById.get(id);
    if (!p) return null;
    const place = pnEdge(pnX(p.col), pnY(p.row) - 10, pnX(t.col), pnY(t.row) - 10, 27, 27, 48);
    const card = pnEdge(pnX(t.col), pnY(t.row) - 10, pnX(p.col), pnY(p.row) - 10, 82, 32, 52);
    const [from, to] = into ? [place, card] : [card, place];
    return <line key={`${into}${id}`} className={cn("ui-pn__edge", stages[t.id] === "works" && "ui-pn__edge--live")} x1={from.x} y1={from.y} x2={to.x} y2={to.y} markerEnd="url(#ui-pn-arrow)" />;
  };

  return (
    <div className={cn("ui-pn", className)}>
      <style href="ui-pn" precedence="default">{PN_CSS}</style>
      <div className="ui-pn__root">
        <div className="ui-pn__head">
          <span className="ui-pn__name">{name ?? words.title}</span>
          <span className={cn("ui-pn__note", stuck !== null && "ui-pn__note--bad")} role="status">
            {stuck !== null ? words.stuck(stuck) : finished && !running ? words.finished : ""}
          </span>
          {steps.length > 0 && (
            <div className="ui-pn__headbtns">
              <button type="button" className="ui-pn__hbtn" onClick={toggle}>
                {running ? words.pause : at < 0 || finished || stuck !== null ? words.start : words.resume}
              </button>
              <button
                type="button"
                className="ui-pn__hbtn"
                onClick={() => {
                  setRunning(false);
                  setState(begin(-1));
                }}
              >
                {words.reset}
              </button>
            </div>
          )}
        </div>
        <div className="ui-pn__scroll" role="region" aria-label={name ?? words.title} tabIndex={0}>
          <div className="ui-pn__stage" style={{ width, height }}>
            <svg className="ui-pn__edges" width={width} height={height} aria-hidden="true">
              <defs>
                <marker id="ui-pn-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                  <path className="ui-pn__arrow" d="M0 0 8 4 0 8z" />
                </marker>
              </defs>
              {transitions.map((t) => (
                <g key={t.id}>
                  {t.inputs.map((id) => line(t, id, true))}
                  {t.outputs.map((id) => line(t, id, false))}
                </g>
              ))}
            </svg>
            {places.map((p) => {
              const count = tokens[p.id] ?? 0;
              return (
                <div key={p.id} className="ui-pn__place" style={{ left: pnX(p.col), top: pnY(p.row) }}>
                  <div className={cn("ui-pn__circle", p.kind === "end" && "ui-pn__circle--end")} role="img" aria-label={`${p.label}: ${words.tokens(count)}`}>
                    {p.kind === "end" && count > 0 ? (
                      <span className="ui-pn__check">
                        <Check size={count > 1 ? 13 : 18} strokeWidth={3} />
                        {count > 1 ? count : null}
                      </span>
                    ) : count > 9 ? (
                      <span className="ui-pn__pixmore">{count}</span>
                    ) : (
                      Array.from({ length: count }, (_, k) => <i key={k} className="ui-pn__pix" />)
                    )}
                  </div>
                  <div className="ui-pn__plabel">{p.label}</div>
                </div>
              );
            })}
            {transitions.map((t) => {
              const stage = stages[t.id];
              const total = t.inputs.length;
              const ready = t.inputs.filter((id) => (tokens[id] ?? 0) > 0).length;
              const full = total > 0 && ready === total;
              return (
                <div
                  key={t.id}
                  className={cn("ui-pn__card", stage === "works" && "ui-pn__card--work", stage === "asks" && "ui-pn__card--amber", !stage && full && "ui-pn__card--ready")}
                  style={{ left: pnX(t.col), top: pnY(t.row) }}
                >
                  <div className="ui-pn__cardtop">
                    {t.agent && (
                      <span className="ui-pn__tile" aria-hidden="true">
                        <span className="ui-pn__pixmark">
                          {[0, 1, 2, 3].map((k) => (
                            <i key={k} style={{ background: t.agent?.color ?? PN_PALETTE[(pnHashId(t.agent?.id ?? "") + k) % PN_PALETTE.length] }} />
                          ))}
                        </span>
                      </span>
                    )}
                    {t.person && (
                      <span className="ui-pn__photo" aria-hidden="true">
                        {t.person.photo ?? t.person.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="ui-pn__who">{t.agent?.name ?? t.person?.name ?? ""}</span>
                    {total > 0 && (
                      <svg className="ui-pn__ring" width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx={12} cy={12} r={9} fill="none" stroke="var(--ui-pn-border)" strokeWidth={2.5} />
                        <circle
                          cx={12}
                          cy={12}
                          r={9}
                          fill="none"
                          stroke={stage === "asks" ? "var(--ui-pn-amber)" : "var(--ui-pn-focus)"}
                          strokeWidth={2.5}
                          strokeDasharray={`${(ready / total) * PN_RING} ${PN_RING}`}
                          transform="rotate(-90 12 12)"
                        />
                        <text x={12} y={15} textAnchor="middle" className="ui-pn__ringtxt">{ready}/{total}</text>
                      </svg>
                    )}
                  </div>
                  <div className="ui-pn__label">{t.label}</div>
                  <div className="ui-pn__state">
                    <span className={cn("ui-pn__dot", stage === "asks" ? "ui-pn__dot--amber" : stage === "works" ? "ui-pn__dot--work" : full && "ui-pn__dot--ready")} />
                    <span>{stage ? words[stage] : full ? words.ready : words.waits}</span>
                    {stage === "asks" && (
                      <button type="button" className="ui-pn__approve" disabled={!running} onClick={() => approve(t)}>
                        {words.approve}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
