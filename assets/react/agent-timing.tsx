"use client";

import { useEffect, useRef, useState } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One row of the diagram. */
export interface TimingParticipant {
  id: string;
  name: string;
  kind?: "person" | "agent";
  color?: string;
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

export interface AgentTimingProps {
  participants: TimingParticipant[];
  segments: TimingSegment[];
  handoffs?: TimingHandoff[];
  /** Seconds from the start of the run. */
  now?: number;
  /** Length of the time axis in seconds. */
  duration?: number;
  title?: string;
  labels?: Partial<AgentTimingLabels>;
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

const PALETTE = ["#4f46e5", "#9333ea", "#0f766e", "#c2410c", "#be185d", "#0369a1"];

const LABEL_W = 110;
const ROW_H = 46;
const PAD_TOP = 10;
const AXIS_H = 26;

function fmtSec(s: number) {
  if (s < 9.95) return `${Number(s.toFixed(1))}s`;
  const total = Math.round(s);
  if (total < 60) return `${total}s`;
  return total % 60 > 0 ? `${Math.floor(total / 60)}m ${total % 60}s` : `${total / 60}m`;
}

/** Every text the component writes itself. */
export type AgentTimingLabels = {
  state: Record<TimingSegment["state"], string>;
  time: (seconds: number) => string;
  between: (from: string, to: string) => string;
};

const LABELS: AgentTimingLabels = {
  state: { thinking: "Thinking", tool: "Tool", waiting: "Waiting" },
  time: (seconds) => fmtSec(seconds),
  between: (from, to) => `${from} – ${to}`,
};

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

const ATG_CSS = `
.ui-atg, .ui-atg * { box-sizing: border-box; }
:where(.ui-atg :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-atg {
  width: 100%;
  --ui-atg-surface: var(--jk-surface, #ffffff);
  --ui-atg-border: var(--jk-line-strong, #e4e4e7);
  --ui-atg-ink: var(--jk-ink, #18181b);
  --ui-atg-muted: var(--jk-sub, #71717a);
  --ui-atg-amber: var(--jk-warm-text, #b45309);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-atg {
  --ui-atg-surface: var(--jk-surface, #18181b);
  --ui-atg-border: var(--jk-line-strong, #3f3f46);
  --ui-atg-ink: var(--jk-ink, #fafafa);
  --ui-atg-muted: var(--jk-sub, #a1a1aa);
  --ui-atg-amber: var(--jk-warm-text, #fbbf24);
}
.ui-atg {
  border: 1px solid var(--ui-atg-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-atg-surface);
  color: var(--ui-atg-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
  --ui-atg-gutter: ${LABEL_W}px;
}
.ui-atg__head {
  display: flex; align-items: center; gap: 8px; padding: 10px 14px;
  border-bottom: 1px solid var(--ui-atg-border);
}
.ui-atg__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 15px; height: 15px; flex: none; }
.ui-atg__mc { border-radius: 1px; background: var(--ui-atg-border); }
.ui-atg__mc--on { background: var(--ui-atg-ink); }
.ui-atg__title { font-size: 12.5px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atg__dur { margin-left: auto; font-size: 11px; color: var(--ui-atg-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-atg__body { position: relative; padding: 0 14px 8px; overflow-x: auto; }
.ui-atg__canvas { position: relative; }
.ui-atg__row { position: relative; height: ${ROW_H}px; border-bottom: 1px solid color-mix(in srgb, var(--ui-atg-border) 55%, transparent); }
.ui-atg__row:last-of-type { border-bottom: none; }
.ui-atg__lane { position: absolute; left: var(--ui-atg-gutter); right: 0; top: 0; bottom: 0; }
.ui-atg__seg {
  position: absolute; top: 14px; height: 18px; box-sizing: border-box; display: flex; align-items: center;
  border-radius: 4px; overflow: hidden; font-size: 10px; font-weight: 500;
}
.ui-atg__seg--thinking { background: color-mix(in srgb, currentColor 22%, transparent); }
.ui-atg__seg--tool { font-family: ui-monospace, monospace; color: white; }
.ui-atg__seg--waiting {
  border: 1px dashed var(--ui-atg-amber); color: var(--ui-atg-amber);
  background: color-mix(in srgb, var(--ui-atg-amber) 12%, transparent);
}
.ui-atg__seglabel { padding: 0 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atg__who {
  position: absolute; left: 0; top: 0; height: ${ROW_H}px; width: var(--ui-atg-gutter);
  display: flex; align-items: center; gap: 6px; padding-right: 10px;
  font-size: 11.5px; font-weight: 500;
}
.ui-atg__wmark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 13px; height: 13px; flex: none; }
.ui-atg__wc { border-radius: 1px; background: color-mix(in srgb, var(--ui-atg-ink) 12%, transparent); }
.ui-atg__wc--on { background: var(--ui-atg-ink); }
.ui-atg__wname { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-atg__overlay { position: absolute; left: 0; top: 0; pointer-events: none; overflow: visible; }
.ui-atg__nowline { stroke: var(--ui-atg-ink); stroke-width: 1; stroke-dasharray: 3 3; opacity: .5; }
.ui-atg__hline { stroke-width: 1.5; fill: none; }
.ui-atg__hlabel {
  position: absolute; transform: translate(-50%, -50%); font-size: 10px;
  border: 1px solid var(--ui-atg-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-atg-surface);
  padding: 1px 6px; white-space: nowrap; pointer-events: none;
  box-shadow: 0 2px 8px color-mix(in srgb, black 8%, transparent); max-width: 180px; overflow: hidden; text-overflow: ellipsis;
}
.ui-atg__axis { position: absolute; left: var(--ui-atg-gutter); right: 0; bottom: 0; height: ${AXIS_H}px; }
.ui-atg__legend { display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 0 14px 10px; font-size: 10.5px; color: var(--ui-atg-muted); }
.ui-atg__legend span { display: inline-flex; align-items: center; gap: 5px; }
.ui-atg__legend i { width: 12px; height: 8px; box-sizing: border-box; border-radius: 2px; background: var(--ui-atg-muted); }
.ui-atg__legend .ui-atg__lg--thinking { opacity: 0.35; }
.ui-atg__legend .ui-atg__lg--waiting { background: none; border: 1px dashed var(--ui-atg-amber); }
.ui-atg__tick { position: absolute; top: 4px; font-size: 10px; color: var(--ui-atg-muted); transform: translateX(-50%); white-space: nowrap; font-variant-numeric: tabular-nums; }
.ui-atg__tick::before { content: ""; position: absolute; left: 50%; top: -5px; width: 1px; height: 4px; background: var(--ui-atg-border); }
@media (prefers-reduced-motion: reduce) {
  .ui-atg__seg { transition: none; }
}
`;

export function AgentTiming({
  participants,
  segments,
  handoffs = [],
  now,
  duration,
  title,
  labels,
  className,
}: AgentTimingProps) {
  const words = { ...LABELS, ...labels };
  const bodyRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maxEnd = segments.reduce((m, s) => Math.max(m, s.start, s.end ?? now ?? 0), 0);
  const maxHandoff = handoffs.reduce((m, h) => Math.max(m, h.at), 0);
  const base = Math.max(maxEnd, maxHandoff, now ?? 0);
  const dur = duration ?? Math.max(base * 1.08, 5);

  const canvasW = Math.max(420, width);
  const plotW = canvasW - LABEL_W;
  const x = (t: number) => LABEL_W + (Math.min(Math.max(t, 0), dur) / dur) * plotW;
  const rowY = (i: number) => PAD_TOP + i * ROW_H + ROW_H / 2;
  const canvasH = PAD_TOP + participants.length * ROW_H + AXIS_H;

  const agentIdx = new Map<string, number>();
  let ai = 0;
  for (const p of participants) {
    if (p.kind !== "person") agentIdx.set(p.id, ai++);
  }
  const colorOf = (p: TimingParticipant) =>
    p.color ?? (p.kind === "person" ? "var(--ui-atg-ink)" : PALETTE[(agentIdx.get(p.id) ?? 0) % PALETTE.length]);

  const segEnd = (s: TimingSegment) => Math.max(s.start, s.end ?? now ?? dur);
  const ticks = niceTicks(dur, 6);
  const shownHandoffs = handoffs.filter((h) => now === undefined || now >= h.at);

  return (
    <div className={cn("ui-atg", className)}>
      <style href="ui-atg" precedence="default">{ATG_CSS}</style>
      {title ? (
        <div className="ui-atg__head">
          <span className="ui-atg__mark" aria-hidden="true">
            {markCells(title).map((on, i) => (
              <span key={i} className={cn("ui-atg__mc", on && "ui-atg__mc--on")} />
            ))}
          </span>
          <span className="ui-atg__title">{title}</span>
          <span className="ui-atg__dur">{words.time(now ?? base)}</span>
        </div>
      ) : null}
      <div className="ui-atg__body" ref={bodyRef}>
        <div className="ui-atg__canvas" style={{ width: canvasW, height: canvasH }}>
          {participants.map((p, i) => (
            <div key={p.id} className="ui-atg__row" style={{ position: "absolute", left: 0, right: 0, top: PAD_TOP + i * ROW_H }}>
              <span className="ui-atg__who" title={p.name}>
                <span className="ui-atg__wmark" aria-hidden="true">
                  {markCells(p.id).map((on, j) => (
                    <span key={j} className={cn("ui-atg__wc", (p.kind === "person" || on) && "ui-atg__wc--on")} />
                  ))}
                </span>
                <span className="ui-atg__wname">{p.name}</span>
              </span>
              <span className="ui-atg__lane">
                {segments
                  .filter((s) => s.who === p.id)
                  .map((s, j) => {
                    const end = segEnd(s);
                    const left = x(s.start) - LABEL_W;
                    const wpx = Math.max(3, x(end) - x(s.start));
                    const col = colorOf(p);
                    return (
                      <span
                        key={s.id ?? `${s.who}-${j}`}
                        className={cn("ui-atg__seg", `ui-atg__seg--${s.state}`)}
                        role="img"
                        aria-label={`${s.label ? `${s.label}, ` : ""}${words.state[s.state]}, ${words.between(words.time(s.start), words.time(end))}`}
                        title={`${s.label ? `${s.label} · ` : ""}${words.state[s.state]} · ${words.time(end - s.start)}`}
                        style={{
                          left,
                          width: wpx,
                          background: s.state === "tool" ? col : undefined,
                          color: s.state === "thinking" ? `color-mix(in srgb, ${col} 55%, var(--ui-atg-ink))` : s.state === "tool" && p.kind === "person" && !p.color ? "var(--ui-atg-surface)" : undefined,
                        }}
                      >
                        {s.label && wpx > 28 ? <span className="ui-atg__seglabel">{s.label}</span> : null}
                      </span>
                    );
                  })}
              </span>
            </div>
          ))}
          <svg
            className="ui-atg__overlay"
            width={canvasW}
            height={canvasH}
            aria-hidden="true"
          >
            {now !== undefined ? (
              <line className="ui-atg__nowline" x1={x(now)} x2={x(now)} y1={PAD_TOP} y2={PAD_TOP + participants.length * ROW_H} />
            ) : null}
            {shownHandoffs.map((h) => {
              const fi = participants.findIndex((p) => p.id === h.from);
              const ti = participants.findIndex((p) => p.id === h.to);
              if (fi < 0 || ti < 0) return null;
              const hx = x(h.at);
              return (
                <g key={h.id ?? `${h.from}-${h.to}-${h.at}`}>
                  <line className="ui-atg__hline" x1={hx} y1={rowY(fi)} x2={hx} y2={rowY(ti)} stroke="var(--ui-atg-muted)" />
                  {fi !== ti && (
                    <path d={`M${hx - 4} ${rowY(ti) + (ti > fi ? -7 : 7)}h8L${hx} ${rowY(ti)}Z`} fill="var(--ui-atg-muted)" />
                  )}
                </g>
              );
            })}
          </svg>
          {shownHandoffs.map((h) => {
            if (h.label === undefined) return null;
            const fi = participants.findIndex((p) => p.id === h.from);
            const ti = participants.findIndex((p) => p.id === h.to);
            if (fi < 0 || ti < 0) return null;
            return (
              <span
                key={h.id ?? `lb-${h.from}-${h.to}-${h.at}`}
                className="ui-atg__hlabel"
                style={{
                  top: rowY(fi) + (ti === fi ? 0 : ti > fi ? ROW_H / 2 : -ROW_H / 2),
                  left: x(h.at),
                  transform: `translate(${x(h.at) < LABEL_W + 60 ? "0" : x(h.at) > canvasW - 60 ? "-100%" : "-50%"}, -50%)`,
                }}
              >
                {h.label}
              </span>
            );
          })}
          <div className="ui-atg__axis">
            {ticks.map((t) => (
              <span key={t} className="ui-atg__tick" style={{ left: x(t) - LABEL_W }}>
                {words.time(t)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="ui-atg__legend">
        {(Object.keys(words.state) as TimingSegment["state"][]).map((state) => (
          <span key={state}><i className={`ui-atg__lg--${state}`} aria-hidden="true" />{words.state[state]}</span>
        ))}
      </div>
    </div>
  );
}
