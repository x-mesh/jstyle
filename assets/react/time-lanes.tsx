"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One row of the diagram. */
export interface TimingParticipant {
  id: string;
  name: string;
  kind?: "person" | "agent";
  color?: string;
  avatar?: ReactNode;
}

/** What a participant did between start and end (seconds). */
export interface TimingSegment {
  id?: string;
  who: string;
  state: "thinking" | "tool" | "waiting";
  start: number;
  end?: number;
  label?: string;
}

/** A hand-off from one row to another at a point in time. */
export interface TimingHandoff {
  id?: string;
  from: string;
  to: string;
  at: number;
  label?: string;
}

export interface TimeLanesProps {
  participants: TimingParticipant[];
  segments: TimingSegment[];
  handoffs?: TimingHandoff[];
  /** Seconds from the start of the run. Anything later stays hidden, so moving it replays the run. */
  now?: number;
  /** Length of the time axis in seconds. */
  duration?: number;
  title?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<TimeLanesLabels>;
  className?: string;
}

function hashOf(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): boolean[] {
  const h = hashOf(id);
  return Array.from({ length: 16 }, (_, i) => ((h >> i) & 1) === 1);
}

function fmtSec(s: number) {
  if (s < 9.95) return `${Number(s.toFixed(1))}s`;
  const total = Math.round(s);
  if (total < 60) return `${total}s`;
  return total % 60 > 0 ? `${Math.floor(total / 60)}m ${total % 60}s` : `${total / 60}m`;
}

function niceTicks(end: number, count: number): number[] {
  if (end <= 0) return [0];
  const raw = end / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = [15, 30, 60, 120, 300, 600, 900, 1800, 3600].find((s) => raw > 10 && raw <= s) ?? (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let i = 0; i * step <= end + 1e-9; i++) out.push(i * step);
  return out;
}

const PALETTE = ["#4f46e5", "#9333ea", "#0f766e", "#c2410c", "#be185d", "#0369a1"];

const ROW = 52;
const BAR = 22;

/** Every text the component writes itself. */
export type TimeLanesLabels = {
  state: Record<TimingSegment["state"], string>;
  time: (seconds: number) => string;
  between: (from: string, to: string) => string;
  worked: (time: string) => string;
  waited: (time: string) => string;
};

const LABELS: TimeLanesLabels = {
  state: { thinking: "Thinking", tool: "Tool", waiting: "Waiting" },
  time: fmtSec,
  between: (from, to) => `${from} – ${to}`,
  worked: (time) => `${time} work`,
  waited: (time) => `${time} wait`,
};

const textWidth = (text: string) => [...text].reduce((sum, char) => sum + (char > "\u2e80" ? 12 : 6.6), 0);

const SPARK = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.5 3c.9 5 2.5 6.6 7.5 7.5-5 .9-6.6 2.5-7.5 7.5-.9-5-2.5-6.6-7.5-7.5 5-.9 6.6-2.5 7.5-7.5zM19 16c.4 1.9 1.1 2.6 3 3-1.9.4-2.6 1.1-3 3-.4-1.9-1.1-2.6-3-3 1.9-.4 2.6-1.1 3-3z" /></svg>;
const PERSON = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4.5 20.5c1.2-8 13.8-8 15 0" /></svg>;

/** Fades in the characters that changed, so a running figure ticks instead of jumping. */
function Ticking({ text }: { text: string }) {
  return <span className="ui-atg__ticking">{[...text].map((char, i) => <span key={`${i}${char}`}>{char}</span>)}</span>;
}

export function TimeLanes({
  participants,
  segments,
  handoffs = [],
  now,
  duration,
  title,
  labels,
  className,
}: TimeLanesProps) {
  const words = { ...LABELS, ...labels };
  const canvas = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || 720);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const known = Math.max(0, ...segments.map((s) => Math.max(s.start, s.end ?? 0)), ...handoffs.map((h) => h.at));
  const clock = now ?? known;
  const range = duration ?? Math.max(clock * 1.08, 5);
  const gutter = width < 520 ? 128 : 204;
  const plot = Math.max(1, width - gutter);
  const x = (t: number) => (Math.min(Math.max(t, 0), range) / range) * plot;
  const y = (row: number) => row * ROW + ROW / 2;
  const height = participants.length * ROW;
  const ticks = niceTicks(range, Math.min(7, Math.max(2, Math.floor(plot / 90))));

  const shown = segments
    .filter((s) => now === undefined || s.start <= now)
    .map((s) => ({ ...s, to: Math.max(s.start, Math.min(s.end ?? clock, clock)), live: now !== undefined && (s.end === undefined || s.end > now) }));
  const live = shown.some((s) => s.live);
  const agents = participants.filter((p) => p.kind !== "person");
  const toneOf = (p: TimingParticipant) => p.color ?? (p.kind === "person" ? "var(--ui-atg-ink)" : PALETTE[agents.indexOf(p) % PALETTE.length]);
  const rowOf = (id: string) => participants.findIndex((p) => p.id === id);
  const total = (id: string, waiting: boolean) => shown.reduce((sum, s) => (s.who === id && (s.state === "waiting") === waiting ? sum + s.to - s.start : sum), 0);

  const passed = handoffs
    .filter((h) => (now === undefined || h.at <= now) && rowOf(h.from) >= 0 && rowOf(h.to) >= 0)
    .map((h, i) => {
      const [from, to] = [rowOf(h.from), rowOf(h.to)];
      const wide = h.label ? textWidth(h.label) + 16 : 0;
      return { ...h, key: h.id ?? `${h.from}-${h.to}-${h.at}-${i}`, from, to, wide, x: x(h.at), left: Math.min(Math.max(x(h.at) - wide / 2, 0), Math.max(0, plot - wide)), top: y(from) + (to === from ? 0 : to > from ? ROW / 2 : -ROW / 2) };
    });
  /** Of two names that would cover each other, the later handoff keeps its own. */
  const named = passed.filter((h, i) => h.label && !passed.slice(i + 1).some((other) => other.label && other.top === h.top && other.left < h.left + h.wide && h.left < other.left + other.wide));

  return (
    <div className={cn("ui-atg", className)}>
      <style href="ui-atg" precedence="default">{css}</style>
      {title ? (
        <div className="ui-atg__head">
          <span className="ui-atg__spark">{SPARK}</span>
          <span className="ui-atg__title">{title}</span>
          <span className="ui-atg__dur" data-live={live || undefined}><Ticking text={words.time(clock)} /></span>
        </div>
      ) : null}
      <div className="ui-atg__body" ref={canvas} style={{ "--ui-atg-gutter": `${gutter}px` } as CSSProperties}>
        <div className="ui-atg__axis" aria-hidden="true">
          {ticks.map((t) => (x(t) > plot - 22 || (live && x(clock) > x(t) - 5 && x(clock) < x(t) + 34) ? null : <span key={t} className="ui-atg__tick" style={{ left: x(t) }}>{t === 0 ? "0" : words.time(t)}</span>))}
          {live ? <span className="ui-atg__dot" style={{ left: x(clock) }} /> : null}
        </div>
        <div className="ui-atg__rows" style={{ height }}>
          <div className="ui-atg__plot" aria-hidden="true">
            {ticks.map((t) => <span key={t} className="ui-atg__line" style={{ left: x(t) }} />)}
          </div>
          {participants.map((p) => {
            const waited = total(p.id, true);
            return (
              <div key={p.id} className="ui-atg__row" style={{ "--tone": toneOf(p) } as CSSProperties}>
                <div className="ui-atg__who">
                  <span className="ui-atg__av" aria-hidden="true">
                    {p.avatar ?? (p.kind === "person" ? PERSON : <span className="ui-atg__mark">{markCells(p.id).map((on, i) => <i key={i} data-on={on || undefined} />)}</span>)}
                  </span>
                  <span className="ui-atg__text">
                    <span className="ui-atg__name" title={p.name}>{p.name}</span>
                    <span className="ui-atg__sums">
                      <span>{words.worked(words.time(total(p.id, false)))}</span>
                      {waited > 0 ? <span data-waited="">{words.waited(words.time(waited))}</span> : null}
                    </span>
                  </span>
                </div>
                <div className="ui-atg__lane">
                  <span className="ui-atg__rest" style={{ width: x(clock) }} aria-hidden="true" />
                  {shown.filter((s) => s.who === p.id).map((s, i) => {
                    const wide = Math.max(3, x(s.to) - x(s.start));
                    const name = s.label ?? (s.state === "waiting" ? words.state.waiting : undefined);
                    return (
                      <span
                        key={s.id ?? `${s.who}-${i}`}
                        className="ui-atg__seg"
                        data-state={s.state}
                        data-live={s.live || undefined}
                        role="img"
                        aria-label={`${s.label ? `${s.label}, ` : ""}${words.state[s.state]}, ${words.between(words.time(s.start), words.time(s.to))}`}
                        title={`${s.label ? `${s.label} · ` : ""}${words.state[s.state]} · ${words.time(s.to - s.start)}`}
                        style={{ left: x(s.start), width: wide }}
                      >
                        {name && wide > 44 ? <span className="ui-atg__seglabel">{name}</span> : null}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div className="ui-atg__plot ui-atg__plot--over">
            <svg width={plot} height={height} aria-hidden="true">
              {passed.map((h) => {
                const down = h.to > h.from ? 1 : -1;
                const tip = y(h.to) - (down * BAR) / 2 - down;
                return (
                  <g key={h.key} className="ui-atg__hand">
                    <circle cx={h.x} cy={y(h.from)} r="3.5" />
                    {h.from === h.to ? null : (
                      <>
                        <path className="ui-atg__hline" pathLength="1" d={`M${h.x} ${y(h.from)}V${tip}`} />
                        <path className="ui-atg__light" pathLength="1" d={`M${h.x} ${y(h.from)}V${tip}`} />
                        <path className="ui-atg__tip" d={`M${h.x - 4} ${tip - down * 5}L${h.x} ${tip}L${h.x + 4} ${tip - down * 5}`} />
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
            {live ? <span className="ui-atg__now" style={{ left: x(clock) }} aria-hidden="true" /> : null}
            {named.map((h) => <span key={h.key} className="ui-atg__hlabel" style={{ top: h.top, left: h.left, width: h.wide }}>{h.label}</span>)}
          </div>
        </div>
      </div>
      <div className="ui-atg__legend">
        {(Object.keys(words.state) as TimingSegment["state"][]).map((state) => <span key={state}><i data-state={state} aria-hidden="true" />{words.state[state]}</span>)}
      </div>
    </div>
  );
}

const css = `
.ui-atg {
  --ui-atg-surface: var(--jk-surface, #fff);
  --ui-atg-border: var(--jk-line, #ececee);
  --ui-atg-ink: var(--jk-ink, #18181b);
  --ui-atg-muted: var(--jk-sub, #74747c);
  --ui-atg-blue: var(--jk-blue, #0b6fd6);
  --ui-atg-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-atg-amber: var(--jk-warm-text, #b45309);
  width: 100%; overflow: hidden; border: 1px solid var(--ui-atg-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-atg-surface);
  color: var(--ui-atg-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 18px;
  --ui-atg-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atg {
  --ui-atg-tone-share: 45%;
  --ui-atg-surface: var(--jk-surface, #1b1b1e);
  --ui-atg-border: var(--jk-line, #323236);
  --ui-atg-ink: var(--jk-ink, #fafafa);
  --ui-atg-muted: var(--jk-sub, #a1a1aa);
  --ui-atg-blue: var(--jk-blue, #60a5fa);
  --ui-atg-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-atg-amber: var(--jk-warm-text, #fbbf24);
  --ui-atg-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-atg *, .ui-atg *::before, .ui-atg *::after { box-sizing: border-box; }
.ui-atg__head { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--ui-atg-border); }
.ui-atg__spark { flex: none; display: grid; width: 15px; height: 15px; color: var(--ui-atg-blue); }
.ui-atg__title { min-width: 0; overflow: hidden; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.ui-atg__dur { flex: none; display: inline-flex; align-items: center; gap: 6px; margin-left: auto; padding: 2px 9px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-atg-ink) 6%, transparent); font-variant-numeric: tabular-nums; }
.ui-atg__dur[data-live] { background: var(--ui-atg-blue-tint); color: var(--ui-atg-blue); }
.ui-atg__dur[data-live]::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation: ui-atg-pulse 1.4s ease-in-out infinite; }
.ui-atg__ticking > span { white-space: pre; animation: ui-atg-tick 420ms ease-out backwards; }
.ui-atg__body { position: relative; margin: 0 12px; }
.ui-atg__axis { position: relative; height: 26px; margin-left: var(--ui-atg-gutter); border-bottom: 1px solid var(--ui-atg-border); }
.ui-atg__tick { position: absolute; top: 5px; padding-left: 5px; color: var(--ui-atg-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-atg__dot { position: absolute; z-index: 1; bottom: -6px; width: 11px; height: 11px; margin-left: -5.5px; border: 3px solid var(--ui-atg-surface); border-radius: 50%; background: var(--ui-atg-blue); }
.ui-atg__dot::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 1px var(--ui-atg-blue); animation: ui-atg-ring 1.6s ease-out infinite; }
.ui-atg__rows { position: relative; }
.ui-atg__plot { position: absolute; inset: 0 0 0 var(--ui-atg-gutter); pointer-events: none; }
.ui-atg__plot svg { position: absolute; inset: 0; overflow: visible; }
.ui-atg__line { position: absolute; top: 0; bottom: 0; border-left: 1px dashed var(--ui-atg-border); }
.ui-atg__now { position: absolute; top: 0; bottom: 0; width: 1px; margin-left: -0.5px; background: color-mix(in srgb, var(--ui-atg-blue) 65%, transparent); }
.ui-atg__now::before { content: ""; position: absolute; top: 0; right: 0; bottom: 0; width: 36px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--ui-atg-blue) 9%, transparent)); }
.ui-atg__row { position: relative; display: flex; height: 52px; }
.ui-atg__row + .ui-atg__row { box-shadow: inset 0 1px 0 color-mix(in srgb, var(--ui-atg-border) 70%, transparent); }
.ui-atg__who { flex: none; display: flex; align-items: center; gap: 10px; width: var(--ui-atg-gutter); min-width: 0; padding-right: 12px; }
.ui-atg__av { flex: none; display: grid; place-items: center; width: 26px; height: 26px; overflow: hidden; border: 1px solid var(--ui-atg-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-atg-surface); color: var(--tone); }
.ui-atg__av svg { width: 17px; height: 17px; }
.ui-atg__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 15px; height: 15px; }
.ui-atg__mark i { border-radius: 1px; background: color-mix(in srgb, var(--tone) 18%, transparent); }
.ui-atg__mark i[data-on] { background: color-mix(in srgb, var(--tone) 72%, var(--ui-atg-ink)); }
.ui-atg__text { flex: 1; min-width: 0; }
.ui-atg__name { display: block; overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.ui-atg__sums { display: flex; flex-wrap: wrap; gap: 0 7px; color: var(--ui-atg-muted); font-size: var(--jk-text-caption, 11px); line-height: 15px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-atg__sums [data-waited] { color: var(--ui-atg-amber); }
.ui-atg__lane { position: relative; flex: 1; min-width: 0; }
.ui-atg__rest { position: absolute; top: 50%; left: 0; height: 2px; margin-top: -1px; border-radius: 1px; background: color-mix(in srgb, var(--tone) 16%, var(--ui-atg-surface)); }
.ui-atg__seg { position: absolute; top: 15px; display: flex; align-items: center; height: 22px; overflow: hidden; border: 1px solid; border-radius: var(--jk-radius-xs, 7px); color: color-mix(in srgb, var(--tone) var(--ui-atg-tone-share, 62%), var(--ui-atg-ink)); font-size: var(--jk-text-caption, 11px); animation: ui-atg-wipe 480ms cubic-bezier(0.3, 0.7, 0.3, 1) backwards; }
.ui-atg [data-state="thinking"] { border-color: color-mix(in srgb, var(--tone) 26%, var(--ui-atg-surface)); background: color-mix(in srgb, var(--tone) 9%, var(--ui-atg-surface)); }
.ui-atg [data-state="tool"] { border-color: color-mix(in srgb, var(--tone) 48%, var(--ui-atg-surface)); background: color-mix(in srgb, var(--tone) 28%, var(--ui-atg-surface)); }
.ui-atg [data-state="waiting"] {
  border-color: color-mix(in srgb, var(--ui-atg-amber-fill) 42%, var(--ui-atg-surface)); border-style: dashed; color: var(--ui-atg-amber);
  background: repeating-linear-gradient(-45deg, color-mix(in srgb, var(--ui-atg-amber) 15%, var(--ui-atg-surface)) 0 5px, color-mix(in srgb, var(--ui-atg-amber) 5%, var(--ui-atg-surface)) 5px 10px) 0 0 / 14.142px 14.142px;
}
.ui-atg__seg[data-state="waiting"][data-live] { animation: ui-atg-wipe 480ms cubic-bezier(0.3, 0.7, 0.3, 1) backwards, ui-atg-stripes 1.1s linear infinite; }
.ui-atg__seg[data-live]:not([data-state="waiting"])::before { content: ""; position: absolute; top: 0; bottom: 0; left: -120px; width: 120px; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--tone) 30%, transparent) 78%, transparent); animation: ui-atg-flow 1.9s linear infinite; }
.ui-atg__seglabel { position: relative; min-width: 0; padding: 0 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-state="waiting"] > .ui-atg__seglabel { margin-left: 5px; padding: 0 4px; border-radius: var(--jk-radius-xs, 4px); background: var(--ui-atg-surface); }
.ui-atg__hand { fill: none; stroke: color-mix(in srgb, var(--ui-atg-ink) 58%, var(--ui-atg-surface)); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.ui-atg__hand circle { fill: var(--ui-atg-surface); animation: ui-atg-fade 200ms ease-out backwards; }
.ui-atg__hline { stroke-dasharray: 1; animation: ui-atg-draw 520ms ease-in-out backwards; }
.ui-atg__light { stroke: var(--ui-atg-blue); stroke-width: 3; stroke-dasharray: 0.35 1.4; stroke-dashoffset: -1.05; animation: ui-atg-light 900ms ease-in-out 120ms backwards; }
.ui-atg__tip { animation: ui-atg-fade 200ms ease-out 460ms backwards; }
.ui-atg__hlabel { position: absolute; height: 20px; padding: 0 7px; overflow: hidden; border: 1px solid var(--ui-atg-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-atg-surface); color: color-mix(in srgb, var(--ui-atg-ink) 75%, var(--ui-atg-surface)); font-size: var(--jk-text-caption, 11px); line-height: 18px; text-align: center; text-overflow: ellipsis; white-space: nowrap; box-shadow: 0 1px 3px color-mix(in srgb, var(--ui-atg-ink) 7%, transparent); transform: translateY(-50%); animation: ui-atg-pop 280ms ease-out 380ms backwards; }
.ui-atg__legend { display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 7px 12px 8px; border-top: 1px solid var(--ui-atg-border); color: var(--ui-atg-muted); font-size: var(--jk-text-caption, 11px); }
.ui-atg__legend span { display: inline-flex; align-items: center; gap: 6px; }
.ui-atg__legend i { --tone: var(--ui-atg-muted); width: 16px; height: 10px; border: 1px solid; border-radius: 3px; }
@keyframes ui-atg-flow { to { left: 100%; } }
@keyframes ui-atg-stripes { to { background-position: 14.142px 0; } }
@keyframes ui-atg-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes ui-atg-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ui-atg-light { from { stroke-dashoffset: 0.35; } to { stroke-dashoffset: -1.05; } }
@keyframes ui-atg-fade { from { opacity: 0; } }
@keyframes ui-atg-tick { from { opacity: 0.45; } }
@keyframes ui-atg-pop { from { opacity: 0; transform: translateY(-50%) scale(0.9); } }
@keyframes ui-atg-pulse { 50% { opacity: 0.3; } }
@keyframes ui-atg-ring { from { opacity: 0.9; transform: scale(1); } to { opacity: 0; transform: scale(3); } }
@media (prefers-reduced-motion: reduce) {
  .ui-atg *, .ui-atg *::before, .ui-atg *::after { animation: none !important; transition: none !important; }
}
`;
