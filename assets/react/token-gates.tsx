"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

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
  /** The final place, drawn with a second ring and a check once a token arrives. */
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
  /** A step that waits for approval, drawn in amber until it is given. */
  person?: { name: string; photo?: ReactNode };
}

const CARD_W = 146;
const CARD_H = 72;
const DOT = 13;
const LABEL_H = 38;
const SPACE = 38;
const PAD_X = 58;
const PAD_Y = 22;

/** 3×3 pixel marks, row by row; agents take them in order so neighbours never look alike */
const MARKS = [
  { cells: "000101111", color: "#14a89a" },
  { cells: "010101111", color: "#ec4899" },
  { cells: "111000111", color: "#a855f7" },
  { cells: "101000111", color: "#2f80ed" },
  { cells: "111111111", color: "#eab308" },
  { cells: "111101000", color: "#4cbf7f" },
];

function Pixels({ cells, className, running }: { cells: string; className?: string; running?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 13 13" data-running={running || undefined} aria-hidden="true">
      {[...cells].map((on, i) =>
        on === "1" ? <rect key={i} x={(i % 3) * 4.75} y={Math.floor(i / 3) * 4.75} width="3.5" height="3.5" rx="0.6" style={{ "--i": (i % 3) + Math.floor(i / 3) } as CSSProperties} /> : null,
      )}
    </svg>
  );
}

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const CHECK = icon("M5 12.5l4.5 4.5L19 7.5");
const FIRED = icon("M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M8.5 12.2l2.5 2.5 4.7-5");
const RESET = icon("M19.5 12a7.5 7.5 0 1 1-2.4-5.5l2.4 2.2M19.5 4.5v4.2h-4.2");
const PAUSE = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>;
const PLAY = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg>;
const TOKENS = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="8" y="3.5" width="8" height="8" rx="1.5" /><rect x="2.5" y="13" width="8" height="8" rx="1.5" /><rect x="13.5" y="13" width="8" height="8" rx="1.5" /></svg>;

type Node = { col: number; row: number; w: number; up: number; down: number };
type Spot = Node & { x: number; y: number };

const nodeOf = (one: PetriPlace | PetriTransition): Node =>
  "inputs" in one
    ? { col: one.col, row: one.row, w: CARD_W / 2, up: CARD_H / 2 + (one.person ? 24 : 0), down: CARD_H / 2 + (one.person ? 24 : 0) }
    : { col: one.col, row: one.row, w: DOT, up: DOT, down: LABEL_H };

/** The narrowest grid on which no two neighbours touch. */
function gridOf(nodes: Node[]) {
  let [col, row] = [CARD_W / 2 + DOT + SPACE, 100];
  nodes.forEach((a, i) => {
    for (const b of nodes.slice(i + 1)) {
      const [dx, dy] = [Math.abs(a.col - b.col), Math.abs(a.row - b.row)];
      if (dx >= 0.4 && dy < 0.9) col = Math.max(col, (a.w + b.w + SPACE) / dx);
      if (dx < 0.4 && dy > 0) row = Math.max(row, ((a.row < b.row ? a.down + b.up : b.down + a.up) + SPACE) / dy);
    }
  });
  return { col, row };
}

/** Level out of one side and into the other, or straight down when they stand above each other. */
function route(a: Spot, b: Spot) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  if (Math.abs(dx) >= a.w + b.w + 12) {
    const way = Math.sign(dx);
    const [x1, x2] = [a.x + way * (a.w + 4), b.x - way * (b.w + 5)];
    if (Math.abs(dy) < 1) return `M${x1} ${a.y}H${x2}`;
    const gap = Math.abs(x2 - x1);
    // Next to its card, the bend stays clear of the label under the circle.
    const near = gap < CARD_W && a.w !== b.w ? (a.w < b.w ? gap - 11 : 11) : gap / 2;
    const bend = x1 + way * near;
    const r = Math.min(8, gap / 2, Math.abs(dy) / 2);
    const turn = Math.sign(dy) * r;
    return `M${x1} ${a.y}H${bend - way * r}Q${bend} ${a.y} ${bend} ${a.y + turn}V${b.y - turn}Q${bend} ${b.y} ${bend + way * r} ${b.y}H${x2}`;
  }
  const way = Math.sign(dy) || 1;
  const [y1, y2] = way > 0 ? [a.y + a.down + 4, b.y - b.up - 5] : [a.y - a.up - 4, b.y + b.down + 5];
  if (Math.abs(dx) < 1) return `M${a.x} ${y1}V${y2}`;
  const bend = (y1 + y2) / 2;
  const r = Math.min(8, Math.abs(y2 - y1) / 2, Math.abs(dx) / 2);
  const turn = Math.sign(dx) * r;
  return `M${a.x} ${y1}V${bend - way * r}Q${a.x} ${bend} ${a.x + turn} ${bend}H${b.x - turn}Q${b.x} ${bend} ${b.x} ${bend + way * r}V${y2}`;
}

type PNState = {
  /** The step of the run that fires; -1 before the start, run.length after the end. */
  at: number;
  /** False until the step has taken its tokens. */
  begun: boolean;
  tokens: Record<string, number>;
  stages: Partial<Record<string, "asks" | "works">>;
  /** The transition that lacked a token. */
  stuck: string | null;
  /** How often each transition fired since the start. */
  fired: Record<string, number>;
  /** The transitions whose tokens are on their way to the next places. */
  sent: string[];
};

export type TokenGatesProps = {
  /** Circles that hold tokens. Give places and transitions columns in turn. */
  places: PetriPlace[];
  /** Cards that take from inputs and give to outputs. */
  transitions: PetriTransition[];
  /** Title shown in the head. */
  name?: string;
  /** Ordered steps to fire. An array entry fires its transitions together. */
  run?: (string | string[])[];
  /** Start by itself, unless the reader asked for less motion. Defaults to false. */
  autoPlay?: boolean;
  /** Restart the sequence when it finishes. Defaults to true. */
  loop?: boolean;
  /** Milliseconds of base pace. Agent work takes twice this. Defaults to 650. */
  pace?: number;
  /** Called each time a transition gives its tokens. */
  onFire?: (id: string) => void;
  labels?: Partial<TokenGatesLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type TokenGatesLabels = {
  title: string;
  start: string;
  pause: string;
  resume: string;
  reset: string;
  approve: string;
  asks: string;
  works: string;
  ready: string;
  done: string;
  /** Follows the number of tokens in the header. */
  inPlay: string;
  /** Follows the number of steps fired in the header. */
  fired: string;
  inputs: (ready: number, total: number) => string;
  finished: string;
  tokens: (n: number) => string;
  stuck: (step: string) => string;
};

const LABELS: TokenGatesLabels = {
  title: "Flow of work",
  start: "Start",
  pause: "Pause",
  resume: "Resume",
  reset: "Reset",
  approve: "Approve",
  asks: "Needs approval",
  works: "Working",
  ready: "Ready",
  done: "Done",
  inPlay: "tokens",
  fired: "fired",
  inputs: (ready, total) => `${ready}/${total} ${total === 1 ? "input" : "inputs"}`,
  finished: "Finished",
  tokens: (n) => `${n} ${n === 1 ? "token" : "tokens"}`,
  stuck: (step) => `${step} has no token to take`,
};

export function TokenGates({
  places,
  transitions,
  name,
  run,
  autoPlay = false,
  loop = true,
  pace = 650,
  onFire,
  labels,
  className,
}: TokenGatesProps) {
  const words = { ...LABELS, ...labels };
  const begin = (at: number): PNState => ({ at, begun: false, tokens: Object.fromEntries(places.map((p) => [p.id, p.tokens ?? 0])), stages: {}, stuck: null, fired: {}, sent: [] });
  const [running, setRunning] = useState(() => autoPlay && (run?.length ?? 0) > 0 && typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [state, setState] = useState(() => begin(running ? 0 : -1));
  const scroller = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const { at, begun, tokens, stages, stuck, fired, sent } = state;
  const steps = run ?? [];
  const finished = steps.length > 0 && at >= steps.length;
  const travel = Math.min(pace, 600);
  const hasTokens = (t: PetriTransition, have: Record<string, number>) => t.inputs.every((id) => (have[id] ?? 0) > 0);
  const add = (have: Record<string, number>, ids: string[], n: number) => {
    const next = { ...have };
    for (const id of ids) next[id] = (next[id] ?? 0) + n;
    return next;
  };

  const tick = () => {
    if (finished) return setState(begin(0));
    if (!begun) {
      const next: PNState = { ...state, begun: true, stages: {}, sent: [] };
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
    const over = !Object.values(stages).includes("asks");
    const gives = transitions.filter((t) => stages[t.id] === "works");
    let have = tokens;
    for (const t of gives) have = add(have, t.outputs, 1);
    const left = Object.fromEntries(Object.entries(stages).filter(([, stage]) => stage === "asks"));
    setState({ ...state, tokens: have, stages: left, at: over ? at + 1 : at, begun: !over, fired: add(fired, gives.map((t) => t.id), 1), sent: gives.map((t) => t.id) });
    if (over && at + 1 >= steps.length && !loop) setRunning(false);
    for (const t of gives) onFire?.(t.id);
  };
  const latest = useRef(tick);
  useEffect(() => {
    latest.current = tick;
  });
  const works = Object.values(stages).includes("works");
  const asks = Object.values(stages).includes("asks");
  useEffect(() => {
    if (!running || (begun && !works && asks)) return;
    const timer = window.setTimeout(() => latest.current(), works ? pace * 2 : finished ? pace + 1600 : travel + 120);
    return () => window.clearTimeout(timer);
  }, [running, begun, works, asks, finished, at, pace, travel]);

  const approve = (t: PetriTransition) => {
    if (!hasTokens(t, tokens)) {
      setRunning(false);
      return setState({ ...state, stuck: t.label });
    }
    setState({ ...state, tokens: add(tokens, t.inputs, -1), stages: { ...stages, [t.id]: "works" }, sent: [] });
  };
  const toggle = () => {
    if (!running && (at < 0 || finished || stuck !== null)) setState(begin(0));
    setRunning(!running);
  };

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const nodes = [...places, ...transitions].map(nodeOf);
  const least = gridOf(nodes);
  const [left, top] = [Math.min(...nodes.map((n) => n.col)), Math.min(...nodes.map((n) => n.row))];
  const cols = Math.max(0, ...nodes.map((n) => n.col - left));
  const first = nodes.some((n) => n.col - left < 0.4 && n.w > DOT) ? CARD_W / 2 + 16 : PAD_X;
  const last = nodes.some((n) => cols - (n.col - left) < 0.4 && n.w > DOT) ? CARD_W / 2 + 16 : PAD_X;
  const col = cols > 0 ? Math.min(least.col * 1.4, Math.max(least.col, (room - first - last) / cols)) : least.col;
  const spot = (one: PetriPlace | PetriTransition): Spot => {
    const n = nodeOf(one);
    return { ...n, x: first + (n.col - left) * col, y: PAD_Y + CARD_H / 2 + (n.row - top) * least.row };
  };
  const spots = new Map([...places.map((p) => [`p:${p.id}`, spot(p)] as const), ...transitions.map((t) => [`t:${t.id}`, spot(t)] as const)]);
  const width = first + last + cols * col;
  const height = Math.max(0, ...[...spots.values()].map((n) => n.y + n.down)) + PAD_Y;
  const fit = room > 0 ? Math.max(0.85, Math.min(1, room / width)) : 1;

  const arcs = transitions.flatMap((t) =>
    [...t.inputs.map((id) => ({ id, into: true })), ...t.outputs.map((id) => ({ id, into: false }))].flatMap(({ id, into }) => {
      const [place, card] = [spots.get(`p:${id}`), spots.get(`t:${t.id}`)!];
      if (!place) return [];
      const lit = into ? stages[t.id] === "works" : sent.includes(t.id);
      return [{ key: `${t.id}/${into}/${id}`, d: into ? route(place, card) : route(card, place), lit, turn: fired[t.id] ?? 0 }];
    }),
  );

  const agents = [...new Set(transitions.flatMap((t) => (t.agent ? [t.agent.id] : [])))];
  const held = transitions.reduce((sum, t) => sum + (stages[t.id] === "works" ? t.inputs.length : 0), 0);
  const inPlay = Object.values(tokens).reduce((sum, n) => sum + n, held);
  const doneCount = Object.values(fired).reduce((sum, n) => sum + n, 0);
  const primary = running ? words.pause : at < 0 || finished || stuck !== null ? words.start : words.resume;

  return (
    <div className={cn("ui-pn", className)}>
      <style href="ui-pn" precedence="default">{css}</style>
      <div className="ui-pn__head">
        <span className="ui-pn__title">
          <Pixels className="ui-pn__logo" cells="111111111" running={running && !asks} />
          {name ?? words.title}
        </span>
        <span className="ui-pn__stat">{TOKENS}<b>{inPlay}</b>{words.inPlay}</span>
        {steps.length > 0 ? (
          <>
            <span className="ui-pn__stat">{FIRED}<b>{doneCount}/{steps.flat().length}</b>{words.fired}</span>
            <span className="ui-pn__buttons">
              <button type="button" className="ui-pn__button" aria-label={primary} title={primary} onClick={toggle}>{running ? PAUSE : PLAY}</button>
              <button
                type="button"
                className="ui-pn__button"
                aria-label={words.reset}
                title={words.reset}
                onClick={() => {
                  setRunning(false);
                  setState(begin(-1));
                }}
              >
                {RESET}
              </button>
            </span>
          </>
        ) : null}
      </div>
      <div className="ui-pn__note" data-stuck={stuck !== null || undefined} role="status">
        {stuck !== null ? words.stuck(stuck) : finished && !running ? words.finished : ""}
      </div>
      <div className="ui-pn__scroll" ref={scroller} role="region" aria-label={name ?? words.title} tabIndex={0}>
        <div className="ui-pn__stage" style={{ width, height, zoom: fit, "--ms": `${travel}ms` } as CSSProperties}>
          <svg className="ui-pn__lines" width={width} height={height} aria-hidden="true">
            <defs>
              <marker id="ui-pn-tip" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" markerUnits="userSpaceOnUse" orient="auto">
                <path className="ui-pn__tip" d="M0 0.4 6 3 0 5.6z" />
              </marker>
            </defs>
            {arcs.map((arc) => <path key={arc.key} className="ui-pn__line" d={arc.d} markerEnd="url(#ui-pn-tip)" />)}
            {arcs.map((arc) => (arc.lit ? <g key={`${arc.key}/${arc.turn}`} className="ui-pn__light"><path d={arc.d} pathLength={100} /></g> : null))}
          </svg>
          {places.map((p) => {
            const count = tokens[p.id] ?? 0;
            const { x, y } = spots.get(`p:${p.id}`)!;
            const arriving = transitions.some((t) => sent.includes(t.id) && t.outputs.includes(p.id));
            return (
              <div key={p.id} className="ui-pn__place" style={{ left: x, top: y, "--wait": arriving ? `${travel - 80}ms` : undefined } as CSSProperties}>
                <div className="ui-pn__circle" data-end={p.kind === "end" || undefined} data-full={count > 0 || undefined} role="img" aria-label={`${p.label}: ${words.tokens(count)}`}>
                  {count === 0 ? null : p.kind === "end" ? (
                    <>
                      <span className="ui-pn__arrive" style={{ display: "grid" }} key={count}>{CHECK}</span>
                      {count > 1 ? <span className="ui-pn__count">{count}</span> : null}
                    </>
                  ) : (
                    <span className="ui-pn__tokens">{count > 4 ? count : Array.from({ length: count }, (_, k) => <i key={k} className="ui-pn__arrive" />)}</span>
                  )}
                </div>
                <div className="ui-pn__label">{p.label}</div>
              </div>
            );
          })}
          {transitions.map((t) => {
            const stage = stages[t.id];
            const total = t.inputs.length;
            const ready = stage === "works" ? total : t.inputs.filter((id) => (tokens[id] ?? 0) > 0).length;
            const status = stage ?? (total > 0 && ready === total ? "ready" : fired[t.id] ? "done" : null);
            const { x, y } = spots.get(`t:${t.id}`)!;
            const mark = MARKS[Math.max(0, agents.indexOf(t.agent?.id ?? "")) % MARKS.length];
            return (
              <div key={t.id} className="ui-pn__card" data-stage={stage} style={{ left: x, top: y }}>
                <span className="ui-pn__glow" aria-hidden="true"><i /><i /></span>
                {t.agent || t.person ? (
                  <div className="ui-pn__who">
                    {t.agent ? (
                      <span className="ui-pn__mark" style={{ "--tone": t.agent.color ?? mark.color } as CSSProperties} aria-hidden="true"><Pixels cells={mark.cells} /></span>
                    ) : (
                      <span className="ui-pn__mark ui-pn__mark--person" aria-hidden="true">{t.person?.photo ?? [...(t.person?.name ?? "")][0]?.toUpperCase()}</span>
                    )}
                    <span>{t.agent?.name ?? t.person?.name}</span>
                  </div>
                ) : null}
                <div className="ui-pn__step">{t.label}</div>
                <div className="ui-pn__foot">
                  {total > 0 ? (
                    <span className="ui-pn__need">
                      <svg viewBox="0 0 12 12" aria-hidden="true">
                        <circle cx="6" cy="6" r="4.8" />
                        <circle cx="6" cy="6" r="4.8" pathLength={100} strokeDasharray={`${(ready / total) * 100} 100`} opacity={ready > 0 ? 1 : 0} />
                      </svg>
                      {words.inputs(ready, total)}
                    </span>
                  ) : <span />}
                  {status && stage !== "asks" ? (
                    <span key={status} className="ui-pn__state" data-state={status}>{status === "done" ? CHECK : null}{words[status]}</span>
                  ) : null}
                </div>
                {stage === "asks" ? (
                  <>
                    <span className="ui-pn__state" data-state="asks">{words.asks}</span>
                    <button type="button" className="ui-pn__approve" disabled={!running} onClick={() => approve(t)}>{words.approve}</button>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const css = `
.ui-pn {
  --ui-pn-surface: var(--jk-surface, #fff);
  --ui-pn-border: var(--jk-line, #e7e7e9);
  --ui-pn-ink: var(--jk-ink, #18181b);
  --ui-pn-muted: var(--jk-sub, #74747c);
  --ui-pn-blue: var(--jk-blue, #0b74e5);
  --ui-pn-green: var(--jk-green-text, #15803d);
  --ui-pn-amber: var(--jk-warm-text, #b45309);
  --ui-pn-amber-soft: var(--jk-p-fffcf2, #fffcf2);
  --ui-pn-red: var(--jk-red-text, #c81e1e);
  --ui-pn-line: color-mix(in srgb, var(--ui-pn-ink) 20%, var(--ui-pn-surface));
  width: 100%; border: 1px solid var(--ui-pn-border); border-radius: var(--jk-radius-xl, 18px); background: var(--ui-pn-surface);
  color: var(--ui-pn-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 18px;
  --ui-pn-primary: var(--jk-primary, #18181b);
  --ui-pn-on-primary: var(--jk-on-primary, #ffffff);
  --ui-pn-amber-fill: var(--jk-yellow, #f9b000);
  --ui-pn-green-fill: var(--jk-green, #0abe3a);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pn {
  --ui-pn-surface: var(--jk-surface, #1b1b1e);
  --ui-pn-border: var(--jk-line, #323236);
  --ui-pn-ink: var(--jk-ink, #fafafa);
  --ui-pn-muted: var(--jk-sub, #a1a1aa);
  --ui-pn-blue: var(--jk-blue, #60a5fa);
  --ui-pn-green: var(--jk-green-text, #4ade80);
  --ui-pn-amber: var(--jk-warm-text, #fbbf24);
  --ui-pn-amber-soft: var(--jk-p-fffcf2, #23211a);
  --ui-pn-red: var(--jk-red-text, #f87171);
  --ui-pn-primary: var(--jk-primary, #fafafa);
  --ui-pn-on-primary: var(--jk-on-primary, #18181b);
  --ui-pn-amber-fill: var(--jk-yellow, #f9b000);
  --ui-pn-green-fill: var(--jk-green, #0abe3a);
}
.ui-pn, .ui-pn *, .ui-pn *::before, .ui-pn *::after { box-sizing: border-box; }
.ui-pn__head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 10px 12px 2px; }
.ui-pn__title { display: flex; align-items: center; flex: 1 0 auto; gap: 9px; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-pn__logo { width: 13px; height: 13px; fill: var(--ui-pn-blue); }
.ui-pn__logo rect { opacity: calc(1 - var(--i) * 0.2); }
.ui-pn__logo[data-running] rect { animation: ui-pn-twinkle 1.2s ease-in-out calc(var(--i) * 140ms) infinite; }
.ui-pn__stat { display: inline-flex; align-items: center; gap: 4px; color: var(--ui-pn-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-pn__stat svg { width: 14px; height: 14px; margin-right: 1px; }
.ui-pn__stat b { color: var(--ui-pn-ink); font-weight: 550; }
.ui-pn__buttons { display: flex; gap: 2px; margin-left: auto; }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pn .ui-pn__button { display: grid; place-items: center; width: 24px; height: 24px; margin: 0; padding: 0; border: 0; border-radius: var(--jk-radius-xs, 7px); background: none; color: color-mix(in srgb, var(--ui-pn-ink) 72%, var(--ui-pn-surface)); cursor: pointer; }
.ui-pn .ui-pn__button:hover { background: color-mix(in srgb, var(--ui-pn-ink) 6%, transparent); color: var(--ui-pn-ink); }
.ui-pn .ui-pn__button:focus-visible, .ui-pn .ui-pn__approve:focus-visible, .ui-pn__scroll:focus-visible { outline: 2px solid var(--ui-pn-blue); outline-offset: 1px; }
.ui-pn__button svg { width: 15px; height: 15px; }
.ui-pn__note { padding: 2px 18px 0; color: var(--ui-pn-muted); font-size: var(--jk-text-caption, 11px); }
.ui-pn__note:empty { display: none; }
.ui-pn__note[data-stuck] { color: var(--ui-pn-red); }
.ui-pn__scroll { overflow-x: auto; border-radius: inherit; }
.ui-pn__stage { position: relative; margin: 0 auto; }
.ui-pn__lines { position: absolute; inset: 0; pointer-events: none; }
.ui-pn__line { fill: none; stroke: var(--ui-pn-line); stroke-width: 1.4; }
.ui-pn__tip { fill: var(--ui-pn-line); }
.ui-pn__light { color: var(--ui-pn-blue); filter: drop-shadow(0 0 2.5px currentColor); }
.ui-pn__light path { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 34 200; stroke-dashoffset: 34; animation: ui-pn-run var(--ms) cubic-bezier(0.45, 0.1, 0.55, 0.9) both; }
.ui-pn__place { position: absolute; width: 0; height: 0; }
.ui-pn__circle { position: absolute; left: -13px; top: -13px; display: grid; place-items: center; width: 26px; height: 26px; border: 1px solid var(--ui-pn-border); border-radius: 50%; background: var(--ui-pn-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.05); transition: border-color 300ms var(--wait, 0ms); }
.ui-pn__circle[data-full] { border-color: color-mix(in srgb, var(--ui-pn-blue) 55%, var(--ui-pn-border)); }
.ui-pn__circle[data-end]::before { content: ""; position: absolute; inset: 3px; border: 1px solid var(--ui-pn-line); border-radius: 50%; }
.ui-pn__circle[data-end][data-full] { border-color: color-mix(in srgb, var(--ui-pn-green-fill) 55%, var(--ui-pn-border)); color: var(--ui-pn-green); }
.ui-pn__circle svg { width: 13px; height: 13px; }
.ui-pn__tokens { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px; width: 14px; color: var(--ui-pn-blue); font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 1; }
.ui-pn__tokens i { width: 6px; height: 6px; border-radius: 1.5px; background: currentColor; }
.ui-pn__tokens i:only-child { width: 8px; height: 8px; border-radius: 2px; }
.ui-pn__arrive { animation: ui-pn-pop 360ms cubic-bezier(0.34, 1.56, 0.64, 1) var(--wait, 0ms) backwards; }
.ui-pn__count { position: absolute; right: -7px; top: -6px; min-width: 15px; padding: 0 3px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-pn-green); color: var(--ui-pn-surface); font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 15px; text-align: center; }
.ui-pn__label { position: absolute; top: 18px; left: 0; width: max-content; max-width: 92px; padding: 0 2px; background: var(--ui-pn-surface); color: color-mix(in srgb, var(--ui-pn-ink) 68%, var(--ui-pn-surface)); font-size: var(--jk-text-caption, 11px); line-height: 15px; text-align: center; transform: translateX(-50%); }
.ui-pn__card {
  position: absolute; display: grid; align-content: space-between; width: 146px; min-height: 80px; padding: 9px 11px; border: 1px solid var(--ui-pn-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-pn-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.05); transform: translate(-50%, -50%); transition: border-color 400ms;
}
.ui-pn__card > :not(.ui-pn__glow) { position: relative; }
.ui-pn__card[data-stage="works"] { border-color: color-mix(in srgb, var(--ui-pn-blue) 34%, var(--ui-pn-border)); }
.ui-pn__card[data-stage="asks"] { border-color: color-mix(in srgb, var(--ui-pn-amber-fill) 50%, var(--ui-pn-border)); background: var(--ui-pn-amber-soft); }
.ui-pn__glow {
  position: absolute; inset: 0; overflow: hidden; border-radius: inherit; opacity: 0; transition: opacity 500ms; pointer-events: none;
  -webkit-mask: linear-gradient(100deg, transparent 15%, black 75%); mask: linear-gradient(100deg, transparent 15%, black 75%);
}
[data-stage="works"] > .ui-pn__glow { opacity: 1; }
.ui-pn__glow i { position: absolute; width: 95%; height: 150%; border-radius: 50%; }
.ui-pn__glow i:first-child { top: -65%; right: -30%; background: radial-gradient(closest-side, color-mix(in srgb, var(--ui-pn-blue) 36%, transparent), transparent); }
.ui-pn__glow i:last-child { right: 0; bottom: -85%; background: radial-gradient(closest-side, color-mix(in srgb, var(--ui-pn-blue) 28%, transparent), transparent); }
[data-stage="works"] > .ui-pn__glow i:first-child { animation: ui-pn-drift-a 2.4s ease-in-out infinite alternate; }
[data-stage="works"] > .ui-pn__glow i:last-child { animation: ui-pn-drift-b 1.9s ease-in-out infinite alternate; }
.ui-pn__who { display: flex; align-items: center; gap: 7px; min-width: 0; min-height: 19px; color: var(--ui-pn-muted); font-size: var(--jk-text-caption, 11px); line-height: 16px; }
.ui-pn__who > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pn__mark { flex: none; display: grid; place-items: center; width: 19px; height: 19px; overflow: hidden; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--tone) 14%, var(--ui-pn-surface)); color: var(--tone); font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-pn__mark svg { width: 11px; height: 11px; fill: currentColor; }
[data-stage="works"] .ui-pn__mark rect { animation: ui-pn-twinkle 900ms ease-in-out calc(var(--i) * 130ms) infinite; }
.ui-pn__mark--person { --tone: var(--ui-pn-amber); border-radius: 50%; }
.ui-pn__step { font-weight: 550; overflow-wrap: anywhere; }
.ui-pn__foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; color: var(--ui-pn-muted); font-size: var(--jk-text-caption, 11px); line-height: 16px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-pn__need { display: inline-flex; align-items: center; gap: 5px; }
.ui-pn__need svg { width: 11px; height: 11px; fill: none; stroke-width: 2; transform: rotate(-90deg); }
.ui-pn__need circle { stroke: var(--ui-pn-line); }
.ui-pn__need circle + circle { stroke: color-mix(in srgb, var(--ui-pn-ink) 78%, var(--ui-pn-surface)); transition: stroke-dasharray 300ms; }
.ui-pn__state { display: inline-flex; align-items: center; gap: 3px; overflow: hidden; text-overflow: ellipsis; color: var(--ui-pn-blue); animation: ui-pn-fresh 360ms ease-out backwards; }
.ui-pn__state svg { width: 11px; height: 11px; stroke-width: 2.8; }
.ui-pn__state[data-state="done"] { color: var(--ui-pn-green); }
.ui-pn__state[data-state="ready"] { color: color-mix(in srgb, var(--ui-pn-ink) 72%, var(--ui-pn-surface)); }
.ui-pn__state[data-state="asks"] { color: var(--ui-pn-amber); }
.ui-pn .ui-pn__approve { margin: 5px 0 0; min-height: 28px; padding: 0 10px; border: 0; border-radius: var(--jk-radius-s, 8px); background: var(--ui-pn-primary); color: var(--ui-pn-on-primary); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; line-height: 16px; cursor: pointer; border-color: var(--ui-pn-primary); }
.ui-pn .ui-pn__approve:hover { opacity: 0.88; }
.ui-pn .ui-pn__approve:disabled { opacity: 0.45; cursor: default; }
@keyframes ui-pn-run { to { stroke-dashoffset: -100; } }
@keyframes ui-pn-pop { from { opacity: 0; transform: scale(0.2); } }
@keyframes ui-pn-fresh { from { opacity: 0; filter: blur(4px); } }
@keyframes ui-pn-twinkle { 50% { opacity: 0.25; } }
@keyframes ui-pn-drift-a { from { transform: translate(14%, -8%) scale(0.85); } to { transform: translate(-42%, 30%) scale(1.2); } }
@keyframes ui-pn-drift-b { from { transform: translate(-28%, 14%) scale(0.9); } to { transform: translate(30%, -30%) scale(1.25); } }
@media (prefers-reduced-motion: reduce) {
  .ui-pn, .ui-pn * { animation: none !important; transition: none !important; }
  .ui-pn__light { display: none; }
}
`;
