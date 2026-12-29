"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** A station on the map grid. */
export interface MetroStation {
  id: string;
  label: string;
  col: number;
  row: number;
  labelSide?: "below" | "above" | "left" | "right" | "above-left" | "above-right";
  status?: "waiting" | "failed";
  detail?: string;
  tools?: { name: string; logo?: ReactNode }[];
  duration?: number;
}

/** One agent's route through the stations. */
export interface MetroLine {
  id: string;
  name: string;
  stations: string[];
  at?: string;
  status?: "running" | "done" | "idle";
  color?: string;
  model?: string;
  logo?: ReactNode;
}

export interface ProgressLinesProps {
  stations: MetroStation[];
  lines: MetroLine[];
  onApprove?: (station: MetroStation) => void;
  onReject?: (station: MetroStation) => void;
  onSelect?: (sel: ({ station: MetroStation } | { line: MetroLine }) | null) => void;
  title?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<ProgressLinesLabels>;
  className?: string;
}

const PALETTE = ["#1f78e5", "#a34de0", "#08b096", "#fa8a3c", "#ed3a9b", "#5a63d4", "#16a34a", "#64748b"];

const CELL_W = 63;
const CELL_MAX = 120;
const CELL_H = 60;
const PAD_X = 40;
const PAD_Y = 26;

function fmtDur(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

/** Every text the component writes itself. */
export type ProgressLinesLabels = {
  status: Record<"waiting" | "failed" | "running" | "done" | "idle", string>;
  stations: (count: number) => string;
  agents: string;
  approve: string;
  reject: string;
  at: (agent: string, station: string) => string;
  time: (seconds: number) => string;
};

const LABELS: ProgressLinesLabels = {
  status: { waiting: "Waiting for you", failed: "Failed", running: "Running", done: "Done", idle: "Idle" },
  stations: (count) => `${count} ${count === 1 ? "station" : "stations"}`,
  agents: "Agents",
  approve: "Approve",
  reject: "Reject",
  at: (agent, station) => `${agent} at ${station}`,
  time: fmtDur,
};

type Point = [number, number];
type Sel = { kind: "station" | "line"; id: string } | null;

/** Lines that share a segment run side by side instead of hiding each other. */
function laneShift(a: MetroStation, b: MetroStation, lineId: string, lines: MetroLine[], cellWidth: number): Point {
  const uses = lines.filter((l) =>
    l.stations.some((id, i) => (id === a.id && l.stations[i + 1] === b.id) || (id === b.id && l.stations[i + 1] === a.id)),
  );
  const shift = (uses.findIndex((l) => l.id === lineId) - (uses.length - 1) / 2) * 3;
  const [from, to] = a.id < b.id ? [a, b] : [b, a];
  const x = (to.col - from.col) * cellWidth;
  const y = (to.row - from.row) * CELL_H;
  const length = Math.hypot(x, y) || 1;
  return [(-y / length) * shift, (x / length) * shift];
}

/** Slants one column per row first, then runs level into the station. */
function track(a: MetroStation, b: MetroStation, [x1, y1]: Point, [x2, y2]: Point, cellWidth: number) {
  const rows = Math.abs(b.row - a.row);
  const cols = Math.abs(b.col - a.col);
  if (rows === 0 || cols <= rows) return `L ${x2} ${y2}`;
  const way = Math.sign(x2 - x1);
  const corner = x1 + way * rows * cellWidth;
  const slant = Math.hypot(corner - x1, y2 - y1);
  const cut = Math.min(12, slant / 2);
  return `L ${corner - ((corner - x1) / slant) * cut} ${y2 - ((y2 - y1) / slant) * cut} Q ${corner} ${y2} ${corner + way * cut} ${y2} L ${x2} ${y2}`;
}

const PIXELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function ProgressLines({ stations, lines, onApprove, onReject, onSelect, title, labels, className }: ProgressLinesProps) {
  const words = { ...LABELS, ...labels };
  const [sel, setSel] = useState<Sel>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [room, setRoom] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setRoom(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const openStation = sel?.kind === "station" ? stations.find((s) => s.id === sel.id) : undefined;
  const openLine = sel?.kind === "line" ? lines.find((l) => l.id === sel.id) : undefined;
  const focus = hover ?? openLine?.id;
  const pick = (next: { station: MetroStation } | { line: MetroLine } | null) => {
    setSel(next === null ? null : "station" in next ? { kind: "station", id: next.station.id } : { kind: "line", id: next.line.id });
    onSelect?.(next);
  };

  const byId = new Map(stations.map((s) => [s.id, s]));
  const maxCol = Math.max(0, ...stations.map((s) => s.col));
  const maxRow = Math.max(0, ...stations.map((s) => s.row));
  const cellWidth = Math.min(CELL_MAX, Math.max(CELL_W, (room - PAD_X * 2) / Math.max(1, maxCol)));
  const width = maxCol * cellWidth + PAD_X * 2;
  const height = maxRow * CELL_H + PAD_Y * 2;
  const x = (s: MetroStation) => PAD_X + s.col * cellWidth;
  const y = (s: MetroStation) => PAD_Y + s.row * CELL_H;

  const routes = lines.map((line, n) => {
    const stops = line.stations.flatMap((id) => byId.get(id) ?? []);
    const at = stops.findIndex((s) => s.id === line.at);
    const segments = stops.slice(1).map((b, i) => {
      const a = stops[i];
      const [dx, dy] = laneShift(a, b, line.id, lines, cellWidth);
      const from: Point = [x(a) + dx, y(a) + dy];
      const way = track(a, b, from, [x(b) + dx, y(b) + dy], cellWidth);
      return { from: `${from[0]} ${from[1]}`, way };
    });
    return { line, stops, at, segments, reached: line.status === "done" ? stops.length - 1 : at, tone: line.color ?? PALETTE[n % PALETTE.length] };
  });
  const toneOf = (id: string) => routes.find((r) => r.line.id === id)?.tone;

  return (
    <section className={cn("ui-amm", className)} aria-label={title}>
      <style href="ui-amm" precedence="default">{css}</style>
      {title ? <div className="ui-amm__head">{title}</div> : null}
      <div className="ui-amm__legend" role="group" aria-label={words.agents}>
        {routes.map(({ line, tone }) => (
          <button
            key={line.id}
            type="button"
            className="ui-amm__leg"
            aria-expanded={openLine?.id === line.id}
            onClick={() => pick(openLine?.id === line.id ? null : { line })}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(line.id)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="ui-amm__dash" style={{ background: tone }} aria-hidden="true" />
            {line.name}
            {line.logo ? <span className="ui-amm__leglogo" aria-hidden="true">{line.logo}</span> : null}
          </button>
        ))}
      </div>
      <div ref={wrap} className="ui-amm__wrap">
        <div className="ui-amm__map" style={{ width, height }}>
          <svg width={width} height={height} aria-hidden="true">
            {routes.map(({ line, segments, reached, tone }) => {
              const done = segments.slice(0, Math.max(0, reached));
              return (
                <g key={line.id} style={{ "--tone": tone } as CSSProperties} data-dim={(focus !== undefined && focus !== line.id) || undefined}>
                  {segments.map(({ from, way }, i) => <path key={`b${i}`} className="ui-amm__base" d={`M ${from} ${way}`} />)}
                  {segments.map(({ from, way }, i) => (
                    <path key={i} className={cn("ui-amm__path", i >= reached && "ui-amm__path--ahead")} d={`M ${from} ${way}`} pathLength={1} />
                  ))}
                  {line.status === "running" && done.length > 0 ? (
                    <path
                      className="ui-amm__light"
                      d={done.map(({ from, way }, i) => `${i ? "L" : "M"} ${from} ${way}`).join(" ")}
                      pathLength={done.length * 100}
                      style={{ "--end": `${done.length * -100}px`, animationDuration: `${0.9 + done.length * 0.5}s` } as CSSProperties}
                    />
                  ) : null}
                </g>
              );
            })}
          </svg>
          {stations.map((s) => {
            const through = routes.filter((r) => r.stops.includes(s));
            const passed = through.some((r) => r.reached >= r.stops.indexOf(s));
            const here = through.filter((r) => r.line.at === s.id && r.line.status === "running");
            const open = openStation?.id === s.id;
            const dim = focus !== undefined && !through.some((r) => r.line.id === focus);
            return (
              <div
                key={s.id}
                className="ui-amm__stop"
                data-passed={passed || undefined}
                data-here={here.length > 0 || undefined}
                data-dim={dim || undefined}
                style={{ left: x(s), top: y(s), "--tone": through.length === 1 ? through[0].tone : "var(--ui-amm-hub)" } as CSSProperties}
              >
                <button
                  type="button"
                  className="ui-amm__station"
                  data-status={s.status}
                  aria-expanded={open}
                  onClick={() => pick(open ? null : { station: s })}
                  aria-label={[s.label, s.status && words.status[s.status], ...here.map((r) => words.at(r.line.name, s.label))].filter(Boolean).join(", ")}
                >
                  <span className="ui-amm__dot" />
                  {s.status ? (
                    <span className="ui-amm__sign">
                      <svg viewBox="0 0 12 12" aria-hidden="true"><path d={s.status === "failed" ? "M3 3l6 6M9 3 3 9" : "M4.2 3v6M7.8 3v6"} /></svg>
                    </span>
                  ) : null}
                </button>
                <span className="ui-amm__label" data-side={s.labelSide ?? "below"} aria-hidden="true">{s.label}</span>
              </div>
            );
          })}
          {routes.map(({ line, at, stops, segments, tone }) => {
            if (at < 0 || line.status !== "running") return null;
            const here = routes.filter((r) => r.line.at === line.at && r.line.status === "running");
            const shift = stops[at].status ? 0 : (here.findIndex((r) => r.line.id === line.id) - (here.length - 1) / 2) * 21;
            const last = segments[at - 1];
            const place: CSSProperties = last ? { offsetPath: `path("M ${last.from} ${last.way}")` } : { left: x(stops[at]) - 9, top: y(stops[at]) - 9 };
            return (
              <span key={`${line.id}-${line.at}`} className="ui-amm__train" data-dim={(focus !== undefined && focus !== line.id) || undefined} style={{ ...place, translate: `${shift}px 0`, "--tone": tone } as CSSProperties} aria-hidden="true">
                <span>{PIXELS.map((i) => <i key={i} style={{ "--i": (i * 5) % 9 } as CSSProperties} />)}</span>
              </span>
            );
          })}
        </div>
      </div>
      {openStation ? (
        <div className="ui-amm__card" key={openStation.id}>
          <span className="ui-amm__ctitle">{openStation.label}</span>
          {openStation.status || openStation.duration !== undefined ? (
            <span className="ui-amm__cdetail" data-status={openStation.status}>
              {[openStation.status && words.status[openStation.status], openStation.duration !== undefined && words.time(openStation.duration)].filter(Boolean).join(" · ")}
            </span>
          ) : null}
          {openStation.detail ? <p className="ui-amm__cdetail">{openStation.detail}</p> : null}
          {openStation.tools?.length ? (
            <div className="ui-amm__tools">
              {openStation.tools.map((t) => <span key={t.name} className="ui-amm__tool">{t.logo ? <span aria-hidden="true">{t.logo}</span> : null}{t.name}</span>)}
            </div>
          ) : null}
          {openStation.status === "waiting" && (onApprove || onReject) ? (
            <div className="ui-amm__acts">
              {onReject ? <button type="button" className="ui-amm__act" onClick={() => { onReject(openStation); pick(null); }}>{words.reject}</button> : null}
              {onApprove ? <button type="button" className="ui-amm__act ui-amm__act--ok" onClick={() => { onApprove(openStation); pick(null); }}>{words.approve}</button> : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {openLine ? (
        <div className="ui-amm__card" key={openLine.id}>
          <span className="ui-amm__ctitle"><span className="ui-amm__dash" style={{ background: toneOf(openLine.id) }} />{openLine.name}</span>
          <span className="ui-amm__cdetail">
            {[openLine.model, words.stations(openLine.stations.length), openLine.status && words.status[openLine.status]].filter(Boolean).join(" · ")}
          </span>
          <p className="ui-amm__cdetail">{openLine.stations.map((id) => byId.get(id)?.label ?? id).join(" → ")}</p>
        </div>
      ) : null}
    </section>
  );
}

const css = `
.ui-amm {
  --ui-amm-surface: var(--jk-surface, #fff);
  --ui-amm-border: var(--jk-line, #ececee);
  --ui-amm-ink: var(--jk-ink, #18181b);
  --ui-amm-muted: var(--jk-sub, #74747c);
  --ui-amm-blue: var(--jk-blue, #0b6fd6);
  --ui-amm-hub: #5f5f66;
  --ui-amm-amber: #b4611d;
  --ui-amm-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-amm-red: var(--jk-red-text, #dc2626);
  --ui-amm-red-tint: var(--jk-pink-tint, #fde8ee);
  width: 100%; max-width: 720px; padding: 12px 0 10px; overflow: hidden; border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-amm-surface);
  color: var(--ui-amm-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 16px;
  --ui-amm-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-amm {
  --ui-amm-surface: var(--jk-surface, #1b1b1e);
  --ui-amm-border: var(--jk-line, #323236);
  --ui-amm-ink: var(--jk-ink, #fafafa);
  --ui-amm-muted: var(--jk-sub, #a1a1aa);
  --ui-amm-blue: var(--jk-blue, #60a5fa);
  --ui-amm-hub: #b4b4bb;
  --ui-amm-amber: #fba65c;
  --ui-amm-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-amm-red: var(--jk-red-text, #f87171);
  --ui-amm-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-amm-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-amm *, .ui-amm *::before, .ui-amm *::after { box-sizing: border-box; }
.ui-amm__head { padding: 0 14px 6px; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-amm__legend { display: flex; flex-wrap: wrap; gap: 5px; padding: 0 14px; }
.ui-amm .ui-amm__leg { display: inline-flex; align-items: center; gap: 6px; height: 24px; margin: 0; padding: 0 8px; border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-amm-surface); box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-amm-ink) 5%, transparent); color: var(--ui-amm-ink); font: inherit; font-weight: 500; cursor: pointer; }
.ui-amm .ui-amm__leg:hover, .ui-amm .ui-amm__leg[aria-expanded="true"] { background: color-mix(in srgb, var(--ui-amm-ink) 4%, var(--ui-amm-surface)); }
.ui-amm__dash { flex: none; display: inline-block; width: 12px; height: 3px; border-radius: var(--jk-radius-xs, 2px); vertical-align: 3px; }
.ui-amm__leglogo { flex: none; display: grid; place-items: center; width: 19px; height: 19px; margin-right: -3px; padding: 3px; border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-xs, 5px); }
.ui-amm__leglogo svg { width: 11px; height: 11px; }
.ui-amm__wrap { padding: 6px 0 0; overflow-x: auto; }
.ui-amm__map { position: relative; margin: 0 auto; }
.ui-amm__map > svg { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.ui-amm__map g, .ui-amm__stop, .ui-amm__train { transition: opacity 200ms; }
.ui-amm__map [data-dim] { opacity: 0.18; }
.ui-amm__base, .ui-amm__path, .ui-amm__light { fill: none; stroke-width: 2; }
.ui-amm__base { stroke: color-mix(in srgb, var(--tone) 26%, var(--ui-amm-surface)); }
.ui-amm__path { stroke: var(--tone); stroke-dasharray: 1 2; stroke-dashoffset: 0; transition: stroke-dashoffset 800ms cubic-bezier(0.4, 0, 0.3, 1); }
.ui-amm__path--ahead { stroke-dashoffset: 1; }
.ui-amm__light { stroke: var(--tone); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 22px 99999px; stroke-dashoffset: 22px; opacity: 0.32; animation: ui-amm-flow 2s linear infinite; }
.ui-amm__stop { position: absolute; width: 0; height: 0; }
.ui-amm .ui-amm__station { position: absolute; top: -12px; left: -12px; display: grid; place-items: center; width: 24px; height: 24px; margin: 0; padding: 0 0; border: 0; border-radius: 50%; background: none; cursor: pointer; }
.ui-amm__dot { width: 10px; height: 10px; border: 2px solid color-mix(in srgb, var(--tone) 32%, var(--ui-amm-surface)); border-radius: 50%; background: var(--ui-amm-surface); transition: border-color 300ms 600ms, transform 160ms; }
[data-passed] > .ui-amm__station .ui-amm__dot { border-color: var(--tone); }
.ui-amm .ui-amm__station:hover .ui-amm__dot, .ui-amm .ui-amm__station[aria-expanded="true"] .ui-amm__dot { transform: scale(1.35); }
.ui-amm__label { position: absolute; width: max-content; color: color-mix(in srgb, var(--ui-amm-muted) 75%, var(--ui-amm-surface)); font-size: var(--jk-text-caption, 11px); line-height: 13px; white-space: nowrap; pointer-events: none; text-shadow: 0 0 2px var(--ui-amm-surface), 0 0 2px var(--ui-amm-surface), 0 0 3px var(--ui-amm-surface); transition: color 300ms 500ms; }
[data-passed] > .ui-amm__label { color: color-mix(in srgb, var(--ui-amm-ink) 88%, var(--ui-amm-surface)); }
[data-here] > .ui-amm__label { color: var(--ui-amm-ink); font-weight: 600; }
.ui-amm__label[data-side="below"] { top: 10px; transform: translateX(-50%); }
.ui-amm__label[data-side="above"] { bottom: 10px; transform: translateX(-50%); }
.ui-amm__label[data-side="left"] { right: 14px; transform: translateY(-50%); }
.ui-amm__label[data-side="right"] { left: 14px; transform: translateY(-50%); }
.ui-amm__label[data-side="above-left"] { right: 7px; bottom: 7px; }
.ui-amm__label[data-side="above-right"] { bottom: 7px; left: 7px; }
.ui-amm__train { position: absolute; z-index: 2; top: 0; left: 0; display: grid; place-items: center; width: 18px; height: 18px; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--tone) 17%, var(--ui-amm-surface)); offset-rotate: 0deg; offset-distance: 100%; pointer-events: none; animation: ui-amm-ride 800ms cubic-bezier(0.4, 0, 0.3, 1); }
.ui-amm__train > span { display: grid; grid-template-columns: repeat(3, 2px); gap: 1px; }
.ui-amm__train i { width: 2px; height: 2px; background: var(--tone); animation: ui-amm-twinkle 1.4s ease-in-out calc(var(--i) * 150ms) infinite; }
.ui-amm__stop:has(.ui-amm__sign) { z-index: 3; }
.ui-amm__sign { position: absolute; display: grid; place-items: center; width: 18px; height: 18px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-amm-amber-tint); color: var(--ui-amm-amber); animation: ui-amm-sign 260ms ease-out 700ms backwards; }
.ui-amm__sign::after { content: ""; position: absolute; inset: 0; border-radius: inherit; animation: ui-amm-call 1.7s ease-out 900ms infinite; }
.ui-amm [data-status="failed"] .ui-amm__sign { background: var(--ui-amm-red-tint); color: var(--ui-amm-red); }
.ui-amm [data-status="failed"] .ui-amm__sign::after { animation: none; }
.ui-amm__sign svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; }
.ui-amm__card { margin: 6px 20px 4px; padding: 7px 10px; border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-s, 9px); animation: ui-amm-in 220ms ease-out; }
.ui-amm__ctitle { display: inline-flex; align-items: center; gap: 6px; margin-right: 8px; font-weight: 550; }
.ui-amm__cdetail { margin: 0; color: var(--ui-amm-muted); }
.ui-amm__cdetail[data-status="waiting"] { color: var(--ui-amm-amber); }
.ui-amm__cdetail[data-status="failed"] { color: var(--ui-amm-red); }
.ui-amm p.ui-amm__cdetail { margin-top: 3px; }
.ui-amm__tools { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.ui-amm__tool { display: inline-flex; align-items: center; gap: 4px; padding: 1px 6px; border-radius: var(--jk-radius-xs, 5px); background: color-mix(in srgb, var(--ui-amm-ink) 5%, transparent); color: var(--ui-amm-muted); font-size: var(--jk-text-small, 12.5px); }
.ui-amm__tool svg { display: block; width: 11px; height: 11px; }
.ui-amm__acts { display: flex; justify-content: flex-end; gap: 5px; margin-top: 8px; }
.ui-amm .ui-amm__act { height: 24px; margin: 0; padding: 0 9px; border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-xs, 7px); background: var(--ui-amm-surface); color: var(--ui-amm-ink); font: inherit; cursor: pointer; }
.ui-amm .ui-amm__act--ok { border-color: transparent; background: var(--ui-amm-ink); color: var(--ui-amm-surface); }
.ui-amm .ui-amm__act:hover { opacity: 0.85; }
.ui-amm .ui-amm__station:focus-visible, .ui-amm .ui-amm__leg:focus-visible, .ui-amm .ui-amm__act:focus-visible { outline: 2px solid var(--ui-amm-blue); outline-offset: 1px; }
@keyframes ui-amm-flow { to { stroke-dashoffset: var(--end); } }
@keyframes ui-amm-ride { from { offset-distance: 0%; } }
@keyframes ui-amm-twinkle { 50% { opacity: 0.25; } }
@keyframes ui-amm-sign { from { opacity: 0; transform: scale(0.6); } }
@keyframes ui-amm-call { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ui-amm-amber-fill) 45%, transparent); } 75%, to { box-shadow: 0 0 0 8px transparent; } }
@keyframes ui-amm-in { from { opacity: 0; transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) {
  .ui-amm *, .ui-amm *::before, .ui-amm *::after { animation: none !important; transition: none !important; }
  .ui-amm__light { display: none; }
}
`;
