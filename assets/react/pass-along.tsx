"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type PassMember = {
  key: string;
  name: string;
  duty?: string;
  /** What the footer says while this member has the work. */
  busyWith?: string;
  tint?: string;
};

export type PassStep = {
  /** Milliseconds since the work began. */
  ms: number;
  by: string;
  what: string;
  /** The member who gets the work with this step. */
  next?: string;
  /** Closes the work. */
  result?: "approved" | "failed";
  aside?: string;
  icon?: ReactNode;
  spent?: number;
};

export type PassAlongProps = {
  members: PassMember[];
  steps: PassStep[];
  subject?: string;
  /** Follows your own run instead of playing by itself; hides the playback buttons. */
  elapsed?: number;
  startPaused?: boolean;
  rate?: number;
  money?: (amount: number) => string;
  onPass?: (giver: string, receiver: string) => void;
  onClose?: () => void;
  /** Replaces the built-in English text. */
  labels?: Partial<PassAlongLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type PassAlongLabels = {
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
  summary: (time: string, passes: number) => string;
};

const LABELS: PassAlongLabels = {
  title: "Passed along",
  time: passTime,
  log: "Run log",
  ready: "Ready",
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  speed: "Playback speed",
  approved: "Approved",
  failed: "Failed",
  summary: (time, passes) => `in ${time} · passed ${passes} ${passes === 1 ? "time" : "times"}`,
};

function passTime(ms: number): string {
  if (ms < 59_950) return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
}

const passCost = (n: number) => `$${n.toFixed(2)}`;

const PALETTE = ["#3b82f6", "#a855f7", "#f97316", "#22b573", "#ec4899", "#06b6d4"];
const SPEEDS = [1, 1.5, 2, 4];
const LOG_ROWS = 5;
const ROW = 26;

/** One solid shape per member, in the order they are given. */
const SHAPES = [
  "M3 12a9 9 0 0 1 18 0zM7 15h10v4H7z",
  "M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z",
  "M3 3h8v18a8 8 0 0 1-8-8zM13 3a8 8 0 0 1 8 8v10h-8z",
  "M12 3l9 9h-6v9H9v-9H3z",
  "M3 3h18L12 12zM12 12l9 9H3z",
  "M12 2a5 5 0 1 1 0 10 5 5 0 1 1 0-10zM2 22a10 8 0 0 1 20 0z",
];

const Mark = ({ index, live }: { index: number; live?: boolean }) => (
  <svg className="ui-pass__mark" data-live={live || undefined} viewBox="0 0 24 24" aria-hidden="true"><path d={SHAPES[Math.max(0, index) % SHAPES.length]} /></svg>
);

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const REPLAY = icon("M4 5v5h5M4.6 10a8 8 0 1 1-.4 4.5");
const PAUSE = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>;
const PLAY = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>;
const ARROW = icon("M4 12h15M14 7l5 5-5 5");

export function PassAlong({
  members,
  steps,
  subject,
  elapsed,
  startPaused = false,
  rate: firstSpeed = 1,
  money = passCost,
  onPass,
  onClose,
  labels,
  className,
}: PassAlongProps) {
  const words = { ...LABELS, ...labels };
  const driven = elapsed !== undefined;
  const stopAt = steps.find((e) => e.result !== undefined)?.ms ?? Math.max(0, ...steps.map((e) => e.ms));
  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(!startPaused);
  const [speed, setSpeed] = useState(firstSpeed);
  const [run, setRun] = useState(0);
  const clockRef = useRef(0);
  const told = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onPass, onClose });
  useLayoutEffect(() => {
    callbacks.current = { onPass, onClose };
  });
  const now = driven ? elapsed : clock;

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

  const visible = steps.filter((e) => e.ms <= now);
  const count = visible.length;

  useEffect(() => {
    if (count < told.current) told.current = 0;
    const fresh = steps.filter((e) => e.ms <= now).slice(told.current);
    told.current += fresh.length;
    for (const e of fresh) {
      if (e.next !== undefined) callbacks.current.onPass?.(e.by, e.next);
      if (e.result !== undefined) callbacks.current.onClose?.();
    }
  }, [count, steps, now]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [count]);

  const indexOf = (id: string) => members.findIndex((a) => a.key === id);
  const colorOf = (index: number) => members[index]?.tint ?? PALETTE[Math.max(0, index) % PALETTE.length];
  const latest = visible[count - 1];
  const ending = visible.find((e) => e.result !== undefined);
  const holderId = latest?.next ?? latest?.by;
  const holder = members.find((a) => a.key === holderId);
  const doing = holder?.busyWith ?? visible.findLast((e) => e.by === holder?.key)?.what;
  const reached = new Set(visible.flatMap((e) => (e.next === undefined ? [e.by] : [e.by, e.next])));
  const passes = visible.flatMap((e, i) => (e.next === undefined ? [] : [{ key: i, from: indexOf(e.by), to: indexOf(e.next) }])).filter((one) => one.from >= 0 && one.to >= 0);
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
    <div className={cn("ui-pass", className)}>
      <style href="ui-pass" precedence="default">{css}</style>
      <header className="ui-pass__bar">
        <div className="ui-pass__heading">
          <div className="ui-pass__title">{words.title}</div>
          {subject !== undefined ? <div className="ui-pass__task">{subject}</div> : null}
        </div>
        <span className="ui-pass__meta">{words.time(now)}</span>
        <span className="ui-pass__meta">{money(visible.reduce((sum, e) => sum + (e.spent ?? 0), 0))}</span>
      </header>
      <div className="ui-pass__relay">
        <div className="ui-pass__members" style={{ gridTemplateColumns: `repeat(${members.length}, minmax(76px, 1fr))` }}>
          {members.map((a, i) => {
            const pass = passes.findLast((one) => crosses(one, i));
            const held = holderId === a.key && ending === undefined;
            return (
              <div key={a.key} className="ui-pass__tile" data-reached={reached.has(a.key) || undefined} data-held={held || undefined} style={{ "--tone": colorOf(i) } as CSSProperties}>
                {i > 0 ? (
                  <span className="ui-pass__link" data-filled={pass !== undefined || undefined} data-back={(pass && pass.to < pass.from) || undefined} aria-hidden="true">
                    {pass ? <i key={pass.key} /> : null}
                  </span>
                ) : null}
                <span className="ui-pass__tilebox"><Mark index={i} live={held} /></span>
                <span className="ui-pass__name" title={a.name}>{a.name}</span>
                {a.duty !== undefined ? <span className="ui-pass__role" title={a.duty}>{a.duty}</span> : null}
              </div>
            );
          })}
        </div>
      </div>
      <div ref={log} className="ui-pass__log" role="log" aria-label={words.log} style={{ height: Math.min(LOG_ROWS, steps.length) * ROW + 12 }} tabIndex={0}>
        {visible.map((e, i) => {
          const by = indexOf(e.next ?? e.by);
          return (
            <div key={i} className="ui-pass__step" style={{ "--tone": colorOf(by) } as CSSProperties}>
              <span className="ui-pass__steptile" data-quiet={(e.next === undefined && e.result === undefined) || undefined}>{e.icon ?? <Mark index={by} />}</span>
              <span className="ui-pass__steptext">
                {e.next !== undefined ? <><b>{members[indexOf(e.by)]?.name ?? e.by}</b><span className="ui-pass__arrow">{ARROW}</span><b>{members[by]?.name ?? e.next}</b> </> : null}
                {e.result !== undefined ? <><span className="ui-pass__pill" data-end={e.result}>{words[e.result]}</span> </> : null}
                <span data-soft={e.next !== undefined || e.result !== undefined || undefined}>{e.what}</span>
                {e.aside !== undefined ? <span data-soft=""> · {e.aside}</span> : null}
              </span>
              {e.spent !== undefined ? <span className="ui-pass__stepcost">{money(e.spent)}</span> : null}
              <span className="ui-pass__steptime">{words.time(e.ms)}</span>
            </div>
          );
        })}
      </div>
      <footer className="ui-pass__footer">
        <span className="ui-pass__state" key={ending ? "end" : holderId}>
          {ending?.result ? (
            <><span className="ui-pass__pill" data-end={ending.result}>{words[ending.result]}</span> {words.summary(words.time(ending.ms), passes.length)}</>
          ) : holder ? (
            <><span className="ui-pass__statemark" style={{ "--tone": colorOf(indexOf(holder.key)) } as CSSProperties}><Mark index={indexOf(holder.key)} live /></span><b>{holder.name}</b>{doing ? ` · ${doing}` : ""}</>
          ) : words.ready}
        </span>
        {driven ? null : finished ? (
          <button type="button" className="ui-pass__btn" onClick={replay}>{REPLAY}{words.replay}</button>
        ) : (
          <>
            <button type="button" className="ui-pass__btn ui-pass__btn--bare" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={words.speed}>{speed}×</button>
            <button type="button" className="ui-pass__btn ui-pass__btn--bare" onClick={replay} aria-label={words.replay}>{REPLAY}</button>
            <button type="button" className="ui-pass__btn" onClick={() => setPlaying(!playing)}>{playing ? PAUSE : PLAY}{playing ? words.pause : words.play}</button>
          </>
        )}
      </footer>
    </div>
  );
}

const css = `
.ui-pass {
  --ui-pass-surface: var(--jk-surface, #fff);
  --ui-pass-border: var(--jk-line, #ececee);
  --ui-pass-ink: var(--jk-ink, #18181b);
  --ui-pass-muted: var(--jk-sub, #74747c);
  --ui-pass-blue: var(--jk-blue, #0b80ea);
  --ui-pass-line: #018cf8;
  --ui-pass-green: var(--jk-green-text, #15803d);
  --ui-pass-red: var(--jk-red-text, #dc2626);
  width: 100%; max-width: 400px; overflow: hidden; border: 1px solid var(--ui-pass-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-pass-surface);
  color: var(--ui-pass-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 20px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pass {
  --ui-pass-surface: var(--jk-surface, #1b1b1e);
  --ui-pass-border: var(--jk-line, #323236);
  --ui-pass-ink: var(--jk-ink, #fafafa);
  --ui-pass-muted: var(--jk-sub, #a1a1aa);
  --ui-pass-blue: var(--jk-blue, #60a5fa);
  --ui-pass-line: #3ba7ff;
  --ui-pass-green: var(--jk-green-text, #4ade80);
  --ui-pass-red: var(--jk-red-text, #f87171);
}
.ui-pass *, .ui-pass *::before, .ui-pass *::after { box-sizing: border-box; }
.ui-pass b { font-weight: 500; }
.ui-pass__bar { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px 0; }
.ui-pass__heading { flex: 1; min-width: 0; }
.ui-pass__title { font-weight: 500; }
.ui-pass__task, .ui-pass__meta, .ui-pass__role, .ui-pass__steptime, .ui-pass__stepcost { color: var(--ui-pass-muted); font-size: var(--jk-text-caption, 11px); }
.ui-pass__meta, .ui-pass__steptime, .ui-pass__stepcost { flex: none; font-variant-numeric: tabular-nums; }
.ui-pass__relay { padding: 18px 8px 16px; overflow-x: auto; border-bottom: 1px solid var(--ui-pass-border); }
.ui-pass__members { display: grid; }
.ui-pass__tile { position: relative; display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 0 4px; }
.ui-pass__tilebox { position: relative; display: grid; place-items: center; width: 38px; height: 38px; margin-bottom: 9px; border: 1px solid var(--ui-pass-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-pass-surface); box-shadow: 0 1px 3px color-mix(in srgb, var(--ui-pass-ink) 6%, transparent); transition: border-color 300ms; }
[data-held] > .ui-pass__tilebox { border-color: color-mix(in srgb, var(--tone) 45%, var(--ui-pass-border)); }
[data-held] > .ui-pass__tilebox::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; animation: ui-pass-land 900ms ease-out 260ms backwards; }
.ui-pass__mark { display: block; width: 16px; height: 16px; fill: var(--tone); transition: fill 400ms; }
.ui-pass__mark[data-live] { animation: ui-pass-breathe 1.8s ease-in-out infinite; }
.ui-pass__tile:not([data-reached]), .ui-pass__steptile[data-quiet] { --tone: color-mix(in srgb, var(--ui-pass-muted) 48%, var(--ui-pass-surface)) !important; }
.ui-pass__name, .ui-pass__role { max-width: 100%; font-size: var(--jk-text-caption, 11px); line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-pass__name { color: var(--ui-pass-muted); font-weight: 500; transition: color 300ms; }
[data-reached] > .ui-pass__name { color: var(--ui-pass-ink); }
[data-held] > .ui-pass__name { background: linear-gradient(90deg, var(--ui-pass-ink) 40%, color-mix(in srgb, var(--ui-pass-ink) 30%, var(--ui-pass-surface)) 50%, var(--ui-pass-ink) 60%) 100% 0 / 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: ui-pass-shine 1.9s linear infinite; }
.ui-pass__link { position: absolute; top: 18px; left: calc(-50% + 25px); width: calc(100% - 50px); height: 2px; overflow: hidden; border-radius: 1px; background: var(--ui-pass-border); }
.ui-pass__link::before { content: ""; position: absolute; inset: 0; background: color-mix(in srgb, var(--ui-pass-line) 52%, var(--ui-pass-surface)); transform: scaleX(0); transform-origin: left; transition: transform 420ms ease-out; }
.ui-pass__link[data-back]::before { transform-origin: right; }
.ui-pass__link[data-filled]::before { transform: scaleX(1); }
.ui-pass__link i { position: absolute; top: 0; bottom: 0; left: -60%; width: 60%; opacity: 0; background: linear-gradient(90deg, transparent, var(--ui-pass-line) 80%, transparent); animation: ui-pass-pass 750ms ease-in-out; }
.ui-pass__link[data-back] i { animation-direction: reverse; background: linear-gradient(270deg, transparent, var(--ui-pass-line) 80%, transparent); }
.ui-pass__log { padding: 6px 12px; overflow-y: auto; scroll-behavior: smooth; scrollbar-width: none; outline: none; }
.ui-pass__log:focus-visible { box-shadow: inset 0 0 0 2px var(--ui-pass-blue); }
.ui-pass__log::-webkit-scrollbar { display: none; }
.ui-pass__step { display: flex; align-items: center; gap: 8px; height: 26px; animation: ui-pass-in 340ms ease-out backwards; }
.ui-pass__steptile { flex: none; display: grid; place-items: center; width: 20px; height: 20px; overflow: hidden; border: 1px solid var(--ui-pass-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-pass-surface); }
.ui-pass__steptile > svg { width: 12px; height: 12px; }
.ui-pass__steptile .ui-pass__mark { width: 10px; height: 10px; }
.ui-pass__steptext { flex: 1; min-width: 0; overflow: hidden; color: color-mix(in srgb, var(--ui-pass-ink) 76%, var(--ui-pass-surface)); text-overflow: ellipsis; white-space: nowrap; }
.ui-pass__steptext b { color: var(--ui-pass-ink); }
.ui-pass__steptext [data-soft] { color: var(--ui-pass-muted); }
.ui-pass__arrow { display: inline-grid; width: 14px; height: 14px; margin: 0 6px; color: color-mix(in srgb, var(--ui-pass-muted) 70%, var(--ui-pass-surface)); vertical-align: -2.5px; }
.ui-pass__stepcost { opacity: 0.75; }
.ui-pass__pill { display: inline-block; padding: 0 6px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-pass-green) 13%, var(--ui-pass-surface)); color: var(--ui-pass-green); font-size: var(--jk-text-caption, 11px); line-height: 18px; }
.ui-pass__pill[data-end="failed"] { background: color-mix(in srgb, var(--ui-pass-red) 11%, var(--ui-pass-surface)); color: var(--ui-pass-red); }
.ui-pass__footer { display: flex; align-items: center; gap: 4px; min-height: 36px; padding: 5px 7px 5px 12px; border-top: 1px solid var(--ui-pass-border); }
.ui-pass__state { flex: 1; min-width: 0; overflow: hidden; color: color-mix(in srgb, var(--ui-pass-ink) 76%, var(--ui-pass-surface)); text-overflow: ellipsis; white-space: nowrap; animation: ui-pass-in 300ms ease-out backwards; }
.ui-pass__state b { color: var(--ui-pass-ink); }
.ui-pass__statemark { display: inline-block; margin: -2px 9px 0 0; vertical-align: middle; }
.ui-pass__statemark .ui-pass__mark { width: 12px; height: 12px; }
.ui-pass .ui-pass__btn { flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 24px; margin: 0; padding: 0 10px; border: 1px solid var(--ui-pass-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-pass-surface); color: var(--ui-pass-ink); font: inherit; font-weight: 500; font-variant-numeric: tabular-nums; cursor: pointer; }
.ui-pass .ui-pass__btn--bare { min-width: 24px; padding: 0 5px; border-color: transparent; color: var(--ui-pass-muted); font-weight: 400; }
.ui-pass .ui-pass__btn:hover { background: color-mix(in srgb, var(--ui-pass-ink) 5%, var(--ui-pass-surface)); }
.ui-pass .ui-pass__btn:focus-visible { outline: 2px solid var(--ui-pass-blue); outline-offset: 1px; }
.ui-pass .ui-pass__btn svg { width: 15px; height: 15px; }
@keyframes ui-pass-breathe { 50% { transform: scale(0.78); opacity: 0.6; } }
@keyframes ui-pass-shine { to { background-position: 0 0; } }
@keyframes ui-pass-pass { 0% { left: -60%; opacity: 1; } 100% { left: 100%; opacity: 1; } }
@keyframes ui-pass-land { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--tone) 45%, transparent); } to { box-shadow: 0 0 0 9px transparent; } }
@keyframes ui-pass-in { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) {
  .ui-pass *, .ui-pass *::before, .ui-pass *::after { animation: none !important; transition: none !important; }
  .ui-pass__log { scroll-behavior: auto; }
}
`;
