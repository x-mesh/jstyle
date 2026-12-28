"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RelayAgent = {
  id: string;
  name: string;
  role?: string;
  model?: string;
  doing?: string;
  color?: string;
};

export type RelayEvent = {
  at: number;
  agent: string;
  text: string;
  to?: string;
  end?: "approved" | "failed";
  note?: string;
  logo?: ReactNode;
  cost?: number;
  logoFill?: boolean;
};

export type HandoffRelayProps = {
  agents: RelayAgent[];
  events: RelayEvent[];
  task?: string;
  time?: number;
  autoPlay?: boolean;
  speed?: number;
  formatCost?: (amount: number) => string;
  onHandoff?: (from: string, to: string) => void;
  onFinish?: () => void;
  title?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<HandoffRelayLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type HandoffRelayLabels = {
  title: string;
  time: (ms: number) => string;
  log: string;
  ready: string;
  play: string;
  pause: string;
  replay: string;
  speed: string;
  approved: string;
  failed: string;
  summary: (time: string, handoffs: number) => string;
};

const LABELS: HandoffRelayLabels = {
  title: "Handoff relay",
  time: hlrTime,
  log: "Run log",
  ready: "Ready",
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  speed: "Playback speed",
  approved: "Approved",
  failed: "Failed",
  summary: (time, handoffs) => `in ${time} · ${handoffs} ${handoffs === 1 ? "handoff" : "handoffs"}`,
};

function hlrTime(ms: number): string {
  if (ms < 59_950) return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
}

const hlrCost = (n: number) => `$${n.toFixed(2)}`;

const PALETTE = ["#3b82f6", "#a855f7", "#f97316", "#22b573", "#ec4899", "#06b6d4"];
/** 3 by 3 pixels, one figure per agent in the order they are given. */
const FIGURES = ["000101111", "111111101", "111000111", "101010101", "010111010", "111101111", "110110011", "011110100"];
const SPEEDS = [1, 1.5, 2, 4];
const LOG_ROWS = 5;
const ROW = 32;

function Mark({ index, live }: { index: number; live?: boolean }) {
  return (
    <span className="ui-hlr__mark" data-live={live || undefined} aria-hidden="true">
      {[...FIGURES[Math.max(0, index) % FIGURES.length]].map((on, i) => <i key={i} data-on={on === "1" || undefined} style={{ "--i": i } as CSSProperties} />)}
    </span>
  );
}

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const REPLAY = icon("M4 5v5h5M4.6 10a8 8 0 1 1-.4 4.5");
const PAUSE = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>;
const PLAY = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>;
const ARROW = icon("M4 12h15M14 7l5 5-5 5");

export function HandoffRelay({
  agents,
  events,
  task,
  time,
  autoPlay = true,
  speed: firstSpeed = 1,
  formatCost = hlrCost,
  onHandoff,
  onFinish,
  title,
  labels,
  className,
}: HandoffRelayProps) {
  const words = { ...LABELS, ...labels };
  const driven = time !== undefined;
  const stopAt = events.find((e) => e.end !== undefined)?.at ?? Math.max(0, ...events.map((e) => e.at));
  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState(firstSpeed);
  const [run, setRun] = useState(0);
  const clockRef = useRef(0);
  const told = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onHandoff, onFinish });
  useLayoutEffect(() => {
    callbacks.current = { onHandoff, onFinish };
  });
  const now = driven ? time : clock;

  useEffect(() => {
    if (driven || !playing) return;
    const base = clockRef.current;
    let start: number | undefined;
    let frame = 0;
    const tick = (t: number) => {
      start ??= t;
      const next = Math.min(stopAt, base + (t - start) * speed);
      clockRef.current = next;
      setClock(next);
      if (next >= stopAt) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, driven, speed, stopAt, run]);

  const visible = events.filter((e) => e.at <= now);
  const count = visible.length;

  useEffect(() => {
    if (count < told.current) told.current = 0;
    const fresh = events.filter((e) => e.at <= now).slice(told.current);
    told.current += fresh.length;
    for (const e of fresh) {
      if (e.to !== undefined) callbacks.current.onHandoff?.(e.agent, e.to);
      if (e.end !== undefined) callbacks.current.onFinish?.();
    }
  }, [count, events, now]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [count]);

  const indexOf = (id: string) => agents.findIndex((a) => a.id === id);
  const colorOf = (index: number) => agents[index]?.color ?? PALETTE[Math.max(0, index) % PALETTE.length];
  const latest = visible[count - 1];
  const ending = visible.find((e) => e.end !== undefined);
  const holderId = latest?.to ?? latest?.agent;
  const holder = agents.find((a) => a.id === holderId);
  const doing = holder?.doing ?? visible.findLast((e) => e.agent === holder?.id)?.text;
  const reached = new Set(visible.flatMap((e) => (e.to === undefined ? [e.agent] : [e.agent, e.to])));
  const passes = visible.flatMap((e, i) => (e.to === undefined ? [] : [{ key: i, from: indexOf(e.agent), to: indexOf(e.to) }])).filter((one) => one.from >= 0 && one.to >= 0);
  const crosses = (one: { from: number; to: number }, link: number) => Math.min(one.from, one.to) < link && link <= Math.max(one.from, one.to);
  const finished = !driven && clock >= stopAt && !playing && count > 0;

  const replay = () => {
    clockRef.current = 0;
    told.current = 0;
    setClock(0);
    setRun((n) => n + 1);
    setPlaying(true);
  };

  return (
    <div className={cn("ui-hlr", className)}>
      <style href="ui-hlr" precedence="default">{css}</style>
      <header className="ui-hlr__bar">
        <div className="ui-hlr__heading">
          <div className="ui-hlr__title">{title ?? words.title}</div>
          {task !== undefined ? <div className="ui-hlr__task">{task}</div> : null}
        </div>
        <span className="ui-hlr__meta">{words.time(now)}</span>
        <span className="ui-hlr__meta">{formatCost(visible.reduce((sum, e) => sum + (e.cost ?? 0), 0))}</span>
      </header>
      <div className="ui-hlr__relay">
        <div className="ui-hlr__agents" style={{ gridTemplateColumns: `repeat(${agents.length}, minmax(76px, 1fr))` }}>
          {agents.map((a, i) => {
            const pass = passes.findLast((one) => crosses(one, i));
            const held = holderId === a.id && ending === undefined;
            return (
              <div key={a.id} className="ui-hlr__tile" data-reached={reached.has(a.id) || undefined} data-held={held || undefined} style={{ "--tone": colorOf(i) } as CSSProperties}>
                {i > 0 ? (
                  <span className="ui-hlr__link" data-filled={pass !== undefined || undefined} data-back={(pass && pass.to < pass.from) || undefined} aria-hidden="true">
                    {pass ? <i key={pass.key} /> : null}
                  </span>
                ) : null}
                <span className="ui-hlr__tilebox"><Mark index={i} live={held} /></span>
                <span className="ui-hlr__name" title={a.name}>{a.name}</span>
                {a.role !== undefined ? <span className="ui-hlr__role" title={a.role}>{a.role}</span> : null}
              </div>
            );
          })}
        </div>
      </div>
      <div ref={log} className="ui-hlr__log" role="log" aria-label={words.log} style={{ height: Math.min(LOG_ROWS, events.length) * ROW + 16 }} tabIndex={0}>
        {visible.map((e, i) => {
          const by = indexOf(e.to ?? e.agent);
          return (
            <div key={i} className="ui-hlr__step" style={{ "--tone": colorOf(by) } as CSSProperties}>
              <span className="ui-hlr__steptile" data-fill={e.logoFill || undefined} data-quiet={(e.to === undefined && e.end === undefined) || undefined}>{e.logo ?? <Mark index={by} />}</span>
              <span className="ui-hlr__steptext">
                {e.to !== undefined ? <><b>{agents[indexOf(e.agent)]?.name ?? e.agent}</b><span className="ui-hlr__arrow">{ARROW}</span><b>{agents[by]?.name ?? e.to}</b> </> : null}
                {e.end !== undefined ? <><span className="ui-hlr__pill" data-end={e.end}>{words[e.end]}</span> </> : null}
                <span data-soft={e.to !== undefined || e.end !== undefined || undefined}>{e.text}</span>
                {e.note !== undefined ? <span data-soft=""> · {e.note}</span> : null}
              </span>
              {e.cost !== undefined ? <span className="ui-hlr__stepcost">{formatCost(e.cost)}</span> : null}
              <span className="ui-hlr__steptime">{words.time(e.at)}</span>
            </div>
          );
        })}
      </div>
      <footer className="ui-hlr__footer">
        <span className="ui-hlr__state" key={ending ? "end" : holderId}>
          {ending?.end ? (
            <><span className="ui-hlr__pill" data-end={ending.end}>{words[ending.end]}</span> {words.summary(words.time(ending.at), passes.length)}</>
          ) : holder ? (
            <><span className="ui-hlr__statemark" style={{ "--tone": colorOf(indexOf(holder.id)) } as CSSProperties}><Mark index={indexOf(holder.id)} live /></span><b>{holder.name}</b>{doing ? ` · ${doing}` : ""}</>
          ) : words.ready}
        </span>
        {driven ? null : finished ? (
          <button type="button" className="ui-hlr__btn" onClick={replay}>{REPLAY}{words.replay}</button>
        ) : (
          <>
            <button type="button" className="ui-hlr__btn ui-hlr__btn--bare" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={words.speed}>{speed}×</button>
            <button type="button" className="ui-hlr__btn ui-hlr__btn--bare" onClick={replay} aria-label={words.replay}>{REPLAY}</button>
            <button type="button" className="ui-hlr__btn" onClick={() => setPlaying(!playing)}>{playing ? PAUSE : PLAY}{playing ? words.pause : words.play}</button>
          </>
        )}
      </footer>
    </div>
  );
}

const css = `
.ui-hlr {
  --ui-hlr-surface: var(--jk-surface, #fff);
  --ui-hlr-border: var(--jk-line, #ececee);
  --ui-hlr-ink: var(--jk-ink, #18181b);
  --ui-hlr-muted: var(--jk-sub, #74747c);
  --ui-hlr-blue: var(--jk-blue, #0b80ea);
  --ui-hlr-line: #018cf8;
  --ui-hlr-green: var(--jk-green-text, #15803d);
  --ui-hlr-red: var(--jk-red-text, #dc2626);
  width: 100%; max-width: 400px; overflow: hidden; border: 1px solid var(--ui-hlr-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-hlr-surface);
  color: var(--ui-hlr-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: 13px; line-height: 20px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-hlr {
  --ui-hlr-surface: var(--jk-surface, #1b1b1e);
  --ui-hlr-border: var(--jk-line, #323236);
  --ui-hlr-ink: var(--jk-ink, #fafafa);
  --ui-hlr-muted: var(--jk-sub, #a1a1aa);
  --ui-hlr-blue: var(--jk-blue, #60a5fa);
  --ui-hlr-line: #3ba7ff;
  --ui-hlr-green: var(--jk-green-text, #4ade80);
  --ui-hlr-red: var(--jk-red-text, #f87171);
}
.ui-hlr *, .ui-hlr *::before, .ui-hlr *::after { box-sizing: border-box; }
.ui-hlr b { font-weight: 500; }
.ui-hlr__bar { display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px 0; }
.ui-hlr__heading { flex: 1; min-width: 0; }
.ui-hlr__title { font-weight: 500; }
.ui-hlr__task, .ui-hlr__meta, .ui-hlr__role, .ui-hlr__steptime, .ui-hlr__stepcost { color: var(--ui-hlr-muted); font-size: 12px; }
.ui-hlr__meta, .ui-hlr__steptime, .ui-hlr__stepcost { flex: none; font-variant-numeric: tabular-nums; }
.ui-hlr__relay { padding: 28px 8px 26px; overflow-x: auto; border-bottom: 1px solid var(--ui-hlr-border); }
.ui-hlr__agents { display: grid; }
.ui-hlr__tile { position: relative; display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 0 4px; }
.ui-hlr__tilebox { position: relative; display: grid; place-items: center; width: 38px; height: 38px; margin-bottom: 9px; border: 1px solid var(--ui-hlr-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-hlr-surface); box-shadow: 0 1px 3px color-mix(in srgb, var(--ui-hlr-ink) 6%, transparent); transition: border-color 300ms; }
[data-held] > .ui-hlr__tilebox { border-color: color-mix(in srgb, var(--tone) 45%, var(--ui-hlr-border)); }
[data-held] > .ui-hlr__tilebox::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; animation: ui-hlr-land 900ms ease-out 260ms backwards; }
.ui-hlr__mark { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5px; width: 12px; height: 12px; }
.ui-hlr__mark i { border-radius: 1px; }
.ui-hlr__mark i[data-on] { background: var(--tone); transition: background 400ms; }
.ui-hlr__mark[data-live] i[data-on] { animation: ui-hlr-twinkle 1.4s ease-in-out calc(var(--i) * 130ms) infinite; }
.ui-hlr__tile:not([data-reached]), .ui-hlr__steptile[data-quiet] { --tone: color-mix(in srgb, var(--ui-hlr-muted) 48%, var(--ui-hlr-surface)) !important; }
.ui-hlr__name, .ui-hlr__role { max-width: 100%; font-size: 12px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-hlr__name { color: var(--ui-hlr-muted); font-weight: 500; transition: color 300ms; }
[data-reached] > .ui-hlr__name { color: var(--ui-hlr-ink); }
[data-held] > .ui-hlr__name { background: linear-gradient(90deg, var(--ui-hlr-ink) 40%, color-mix(in srgb, var(--ui-hlr-ink) 30%, var(--ui-hlr-surface)) 50%, var(--ui-hlr-ink) 60%) 100% 0 / 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: ui-hlr-shine 1.9s linear infinite; }
.ui-hlr__link { position: absolute; top: 18px; left: calc(-50% + 25px); width: calc(100% - 50px); height: 2px; overflow: hidden; border-radius: 1px; background: var(--ui-hlr-border); }
.ui-hlr__link::before { content: ""; position: absolute; inset: 0; background: color-mix(in srgb, var(--ui-hlr-line) 52%, var(--ui-hlr-surface)); transform: scaleX(0); transform-origin: left; transition: transform 420ms ease-out; }
.ui-hlr__link[data-back]::before { transform-origin: right; }
.ui-hlr__link[data-filled]::before { transform: scaleX(1); }
.ui-hlr__link i { position: absolute; top: 0; bottom: 0; left: -60%; width: 60%; opacity: 0; background: linear-gradient(90deg, transparent, var(--ui-hlr-line) 80%, transparent); animation: ui-hlr-pass 750ms ease-in-out; }
.ui-hlr__link[data-back] i { animation-direction: reverse; background: linear-gradient(270deg, transparent, var(--ui-hlr-line) 80%, transparent); }
.ui-hlr__log { padding: 8px 16px; overflow-y: auto; scroll-behavior: smooth; scrollbar-width: none; outline: none; }
.ui-hlr__log:focus-visible { box-shadow: inset 0 0 0 2px var(--ui-hlr-blue); }
.ui-hlr__log::-webkit-scrollbar { display: none; }
.ui-hlr__step { display: flex; align-items: center; gap: 10px; height: 32px; animation: ui-hlr-in 340ms ease-out backwards; }
.ui-hlr__steptile { flex: none; display: grid; place-items: center; width: 20px; height: 20px; overflow: hidden; border: 1px solid var(--ui-hlr-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-hlr-surface); }
.ui-hlr__steptile > svg { width: 12px; height: 12px; }
.ui-hlr__steptile[data-fill] { border: 0; }
.ui-hlr__steptile[data-fill] > * { width: 100%; height: 100%; }
.ui-hlr__steptile .ui-hlr__mark { width: 10px; height: 10px; gap: 1px; }
.ui-hlr__steptext { flex: 1; min-width: 0; overflow: hidden; color: color-mix(in srgb, var(--ui-hlr-ink) 76%, var(--ui-hlr-surface)); text-overflow: ellipsis; white-space: nowrap; }
.ui-hlr__steptext b { color: var(--ui-hlr-ink); }
.ui-hlr__steptext [data-soft] { color: var(--ui-hlr-muted); }
.ui-hlr__arrow { display: inline-grid; width: 14px; height: 14px; margin: 0 6px; color: color-mix(in srgb, var(--ui-hlr-muted) 70%, var(--ui-hlr-surface)); vertical-align: -2.5px; }
.ui-hlr__stepcost { opacity: 0.75; }
.ui-hlr__pill { display: inline-block; padding: 0 6px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-hlr-green) 13%, var(--ui-hlr-surface)); color: var(--ui-hlr-green); font-size: 11px; line-height: 18px; }
.ui-hlr__pill[data-end="failed"] { background: color-mix(in srgb, var(--ui-hlr-red) 11%, var(--ui-hlr-surface)); color: var(--ui-hlr-red); }
.ui-hlr__footer { display: flex; align-items: center; gap: 4px; min-height: 44px; padding: 7px 8px 7px 16px; border-top: 1px solid var(--ui-hlr-border); }
.ui-hlr__state { flex: 1; min-width: 0; overflow: hidden; color: color-mix(in srgb, var(--ui-hlr-ink) 76%, var(--ui-hlr-surface)); text-overflow: ellipsis; white-space: nowrap; animation: ui-hlr-in 300ms ease-out backwards; }
.ui-hlr__state b { color: var(--ui-hlr-ink); }
.ui-hlr__statemark { display: inline-block; margin: -2px 9px 0 0; vertical-align: middle; }
.ui-hlr__statemark .ui-hlr__mark { width: 12px; height: 12px; }
.ui-hlr .ui-hlr__btn { flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; margin: 0; padding: 0 10px; border: 1px solid var(--ui-hlr-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-hlr-surface); color: var(--ui-hlr-ink); font: inherit; font-weight: 500; font-variant-numeric: tabular-nums; cursor: pointer; }
.ui-hlr .ui-hlr__btn--bare { min-width: 28px; padding: 0 6px; border-color: transparent; color: var(--ui-hlr-muted); font-weight: 400; }
.ui-hlr .ui-hlr__btn:hover { background: color-mix(in srgb, var(--ui-hlr-ink) 5%, var(--ui-hlr-surface)); }
.ui-hlr .ui-hlr__btn:focus-visible { outline: 2px solid var(--ui-hlr-blue); outline-offset: 1px; }
.ui-hlr .ui-hlr__btn svg { width: 15px; height: 15px; }
@keyframes ui-hlr-twinkle { 50% { opacity: 0.35; } }
@keyframes ui-hlr-shine { to { background-position: 0 0; } }
@keyframes ui-hlr-pass { 0% { left: -60%; opacity: 1; } 100% { left: 100%; opacity: 1; } }
@keyframes ui-hlr-land { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--tone) 45%, transparent); } to { box-shadow: 0 0 0 9px transparent; } }
@keyframes ui-hlr-in { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) {
  .ui-hlr *, .ui-hlr *::before, .ui-hlr *::after { animation: none !important; transition: none !important; }
  .ui-hlr__log { scroll-behavior: auto; }
}
`;
