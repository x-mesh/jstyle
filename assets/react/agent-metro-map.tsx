"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** A station on the map grid. */
export interface MetroStation {
  id: string;
  label: string;
  col: number;
  row: number;
  labelSide?: "below" | "above" | "left" | "right";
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

export interface AgentMetroMapProps {
  stations: MetroStation[];
  lines: MetroLine[];
  onApprove?: (station: MetroStation) => void;
  onReject?: (station: MetroStation) => void;
  onSelect?: (sel: ({ station: MetroStation } | { line: MetroLine }) | null) => void;
  title?: string;
  labels?: Partial<AgentMetroMapLabels>;
  className?: string;
}

const PALETTE = ["#3b82f6", "#8b5cf6", "#14b8a6", "#f59e0b", "#ec4899", "#22c55e", "#f97316", "#64748b"];

const CELL_W = 128;
const CELL_H = 92;
const PAD = 40;

function fmtDur(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

/** Every text the component writes itself. */
export type AgentMetroMapLabels = {
  status: Record<"waiting" | "failed" | "running" | "done" | "idle", string>;
  stations: (count: number) => string;
  agents: string;
  approve: string;
  reject: string;
  at: (agent: string, station: string) => string;
  time: (seconds: number) => string;
};

const LABELS: AgentMetroMapLabels = {
  status: { waiting: "Waiting for you", failed: "Failed", running: "Running", done: "Done", idle: "Idle" },
  stations: (count) => `${count} ${count === 1 ? "station" : "stations"}`,
  agents: "Agents",
  approve: "Approve",
  reject: "Reject",
  at: (agent, station) => `${agent} at ${station}`,
  time: fmtDur,
};

const AMM_CSS = `
.ui-amm, .ui-amm * { box-sizing: border-box; }
:where(.ui-amm :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-amm {
  width: 100%;
  --ui-amm-surface: var(--jk-surface, #ffffff);
  --ui-amm-border: var(--jk-line-strong, #e4e4e7);
  --ui-amm-ink: var(--jk-ink, #18181b);
  --ui-amm-muted: var(--jk-sub, #71717a);
  --ui-amm-focus: var(--jk-focus, #2563eb);
  --ui-amm-amber: var(--jk-warm-text, #b45309);
  --ui-amm-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-amm {
  --ui-amm-surface: var(--jk-surface, #18181b);
  --ui-amm-border: var(--jk-line-strong, #3f3f46);
  --ui-amm-ink: var(--jk-ink, #fafafa);
  --ui-amm-muted: var(--jk-sub, #a1a1aa);
  --ui-amm-focus: var(--jk-focus, #60a5fa);
  --ui-amm-amber: var(--jk-warm-text, #fbbf24);
  --ui-amm-red: var(--jk-red-text, #f87171);
}
.ui-amm {
  border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-amm-surface);
  color: var(--ui-amm-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
}
.ui-amm__head {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  border-bottom: 1px solid var(--ui-amm-border); font-size: 13px; font-weight: 600;
}
.ui-amm__head svg { width: 14px; height: 14px; color: var(--ui-amm-muted); }
.ui-amm__wrap { overflow-x: auto; padding: 12px; }
.ui-amm__map { position: relative; }
.ui-amm__map svg { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.ui-amm__path { fill: none; stroke-width: 3; stroke-linecap: round; }
.ui-amm__path--ahead { opacity: .28; }
.ui-amm .ui-amm__station {
  position: absolute; width: 26px; height: 26px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  background: var(--ui-amm-surface); border: 2.5px solid var(--ui-amm-muted);
  color: var(--ui-amm-muted); font-size: 10px; padding: 0;
  transform: translate(-50%, -50%);
}
.ui-amm .ui-amm__station:focus-visible, .ui-amm .ui-amm__leg:focus-visible, .ui-amm .ui-amm__act:focus-visible { outline: 2px solid var(--ui-amm-focus); outline-offset: 2px; }
.ui-amm .ui-amm__station:hover { border-color: var(--ui-amm-ink); }
.ui-amm .ui-amm__station--on { background: var(--ui-amm-ink); border-color: var(--ui-amm-ink); color: var(--ui-amm-surface); }
.ui-amm .ui-amm__station--inter { border-radius: var(--jk-radius-xs, 6px); }
.ui-amm .ui-amm__station--waiting { background: var(--ui-amm-surface); border-color: var(--ui-amm-amber); color: var(--ui-amm-amber); font-weight: 700; }
.ui-amm .ui-amm__station--failed { background: var(--ui-amm-surface); border-color: var(--ui-amm-red); color: var(--ui-amm-red); }
.ui-amm .ui-amm__station--open { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ui-amm-ink) 14%, transparent); }
.ui-amm__train {
  position: absolute; width: 14px; height: 14px; border-radius: 50%;
  border: 2.5px solid var(--ui-amm-surface); background: currentColor; box-shadow: 0 0 0 1.5px currentColor; pointer-events: none;
  transform: translate(-50%, -50%); z-index: 2;
}
@keyframes ui-amm-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
.ui-amm__train--live { animation: ui-amm-pulse 1.6s ease-in-out infinite; }
.ui-amm__slabel {
  position: absolute; font-size: 10.5px; font-weight: 550; white-space: nowrap;
  color: var(--ui-amm-muted); pointer-events: none;
}
.ui-amm__slabel--above { transform: translate(-50%, -100%); padding-bottom: 22px; }
.ui-amm__slabel--below { transform: translate(-50%, 0); padding-top: 22px; }
.ui-amm__slabel--left { transform: translate(-100%, -50%); padding-right: 20px; text-align: right; }
.ui-amm__slabel--right { transform: translate(0, -50%); padding-left: 20px; }
.ui-amm__card {
  border-top: 1px solid var(--ui-amm-border);
  padding: 12px 16px; font-size: 11px; display: flex; flex-direction: column; gap: 5px;
}
.ui-amm__ctitle { font-size: 12px; font-weight: 650; display: flex; align-items: center; gap: 5px; }
.ui-amm__cdetail { color: var(--ui-amm-muted); line-height: 1.45; }
.ui-amm__tools { display: flex; flex-wrap: wrap; gap: 4px; }
.ui-amm__tool {
  display: inline-flex; align-items: center; gap: 3px; border: 1px solid var(--ui-amm-border);
  border-radius: var(--jk-radius-pill, 999px); padding: 2px 7px; font-size: 10px; color: var(--ui-amm-muted);
}
.ui-amm__tool svg { width: 11px; height: 11px; }
.ui-amm__acts { display: flex; gap: 5px; max-width: 240px; }
.ui-amm .ui-amm__act {
  flex: 1; border: 1px solid var(--ui-amm-border); border-radius: var(--jk-radius-s, 8px); padding: 4px 0;
  font: inherit; font-size: 10.5px; cursor: pointer; background: var(--ui-amm-surface);
  color: var(--ui-amm-ink);
}
.ui-amm .ui-amm__act:hover { border-color: var(--ui-amm-ink); }
.ui-amm .ui-amm__act--ok { background: var(--ui-amm-ink); border-color: var(--ui-amm-ink); color: var(--ui-amm-surface); }
.ui-amm__legend { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 16px; border-top: 1px solid var(--ui-amm-border); }
.ui-amm .ui-amm__leg {
  display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--ui-amm-border);
  border-radius: var(--jk-radius-pill, 999px); padding: 4px 10px; font-size: 11px; cursor: pointer;
  background: var(--ui-amm-surface); color: var(--ui-amm-ink); font-family: inherit;
}
.ui-amm .ui-amm__leg--open { border-color: var(--ui-amm-ink); }
.ui-amm .ui-amm__leg:hover { border-color: var(--ui-amm-ink); }
.ui-amm__legdot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.ui-amm__leglogo { display: inline-flex; width: 12px; height: 12px; flex: none; color: var(--ui-amm-muted); }
.ui-amm__leglogo svg { width: 100%; height: 100%; }
.ui-amm__legmodel { color: var(--ui-amm-muted); font-size: 10px; }
@media (prefers-reduced-motion: reduce) {
  .ui-amm__train--live { animation: none; }
}
`;

type Sel = { kind: "station" | "line"; id: string } | null;

/** Lines that share a segment run side by side instead of hiding each other. */
function laneShift(a: MetroStation, b: MetroStation, lineId: string, lines: MetroLine[]): [number, number] {
  const uses = lines.filter((l) =>
    l.stations.some((id, i) => (id === a.id && l.stations[i + 1] === b.id) || (id === b.id && l.stations[i + 1] === a.id)),
  );
  const shift = (uses.findIndex((l) => l.id === lineId) - (uses.length - 1) / 2) * 4;
  const [from, to] = a.id < b.id ? [a, b] : [b, a];
  const x = (to.col - from.col) * CELL_W;
  const y = (to.row - from.row) * CELL_H;
  const length = Math.hypot(x, y) || 1;
  return [(-y / length) * shift, (x / length) * shift];
}

export function AgentMetroMap({
  stations,
  lines,
  onApprove,
  onReject,
  onSelect,
  title,
  labels,
  className,
}: AgentMetroMapProps) {
  const words = { ...LABELS, ...labels };
  const [sel, setSel] = useState<Sel>(null);
  const openStation = sel?.kind === "station" ? stations.find((s) => s.id === sel.id) : undefined;
  const openLine = sel?.kind === "line" ? lines.find((l) => l.id === sel.id) : undefined;

  const pick = (next: { station: MetroStation } | { line: MetroLine } | null) => {
    setSel(next === null ? null : "station" in next ? { kind: "station", id: next.station.id } : { kind: "line", id: next.line.id });
    onSelect?.(next);
  };

  const byId = new Map(stations.map((s) => [s.id, s]));
  const maxCol = stations.reduce((m, s) => Math.max(m, s.col), 0);
  const maxRow = stations.reduce((m, s) => Math.max(m, s.row), 0);
  const W = (maxCol + 1) * CELL_W + PAD * 2;
  const H = (maxRow + 1) * CELL_H + PAD * 2;
  const cx = (col: number) => PAD + col * CELL_W + CELL_W / 2;
  const cy = (row: number) => PAD + row * CELL_H + CELL_H / 2;

  const colorOf = (line: MetroLine, i: number) => line.color ?? PALETTE[i % PALETTE.length];

  const lineColor: Record<string, string> = {};
  lines.forEach((l, i) => { lineColor[l.id] = colorOf(l, i); });

  return (
    <section className={cn("ui-amm", className)} aria-label={title}>
      <style href="ui-amm" precedence="default">{AMM_CSS}</style>
      {title ? (
        <div className="ui-amm__head">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="3" width="14" height="14" rx="3" />
            <path d="M5 11h14M9 17l-2 4M15 17l2 4" />
            <circle cx="9.5" cy="14" r=".5" fill="currentColor" />
            <circle cx="14.5" cy="14" r=".5" fill="currentColor" />
          </svg>
          {title}
        </div>
      ) : null}
      <div className="ui-amm__wrap">
        <div className="ui-amm__map" style={{ width: W, height: H }}>
          <svg width={W} height={H} aria-hidden="true">
            {lines.map((l) => {
              const pts = l.stations.map((sid) => byId.get(sid)).filter((s): s is MetroStation => s !== undefined);
              const reached = l.status === "done" ? pts.length : pts.findIndex((s) => s.id === l.at);
              return pts.slice(1).map((b, i) => {
                const a = pts[i];
                const [dx, dy] = laneShift(a, b, l.id, lines);
                return (
                  <path
                    key={`${l.id}-${i}`}
                    className={cn("ui-amm__path", i >= reached && "ui-amm__path--ahead")}
                    d={`M ${cx(a.col) + dx} ${cy(a.row) + dy} L ${cx(b.col) + dx} ${cy(b.row) + dy}`}
                    stroke={lineColor[l.id]}
                  />
                );
              });
            })}
          </svg>
          {stations.map((s) => {
            const degree = lines.filter((l) => l.stations.includes(s.id)).length;
            const isInter = degree >= 2;
            const onTrain = lines.some((l) => l.at === s.id);
            const stCls =
              s.status === "waiting" ? "ui-amm__station--waiting"
              : s.status === "failed" ? "ui-amm__station--failed"
              : null;
            return (
              <button
                key={s.id}
                type="button"
                className={cn(
                  "ui-amm__station",
                  onTrain && "ui-amm__station--on",
                  isInter && "ui-amm__station--inter",
                  stCls,
                  openStation?.id === s.id && "ui-amm__station--open",
                )}
                style={{ left: cx(s.col), top: cy(s.row) }}
                aria-expanded={openStation?.id === s.id}
                onClick={() => pick(openStation?.id === s.id ? null : { station: s })}
                aria-label={s.status ? `${s.label}, ${words.status[s.status]}` : s.label}
              >
                {s.status === "failed" ? "✕" : s.status === "waiting" ? "!" : ""}
              </button>
            );
          })}
          {lines.map((l) => {
            if (l.status === "idle" || !l.at) return null;
            const s = byId.get(l.at);
            if (!s) return null;
            const here = lines.filter((o) => o.at === l.at && o.status !== "idle");
            const shift = (here.indexOf(l) - (here.length - 1) / 2) * 12;
            return (
              <span
                key={l.id}
                className={cn("ui-amm__train", l.status === "running" && "ui-amm__train--live")}
                style={{ left: cx(s.col) + shift, top: cy(s.row), color: lineColor[l.id] }}
                role="img"
                aria-label={words.at(l.name, s.label)}
              />
            );
          })}
          {stations.map((s) => (
            <span
              key={s.id}
              className={cn("ui-amm__slabel", `ui-amm__slabel--${s.labelSide ?? "below"}`)}
              style={{ left: cx(s.col), top: cy(s.row) }}
              aria-hidden="true"
            >
              {s.label}
            </span>
          ))}
        </div>
      </div>
      {openStation && (
        <div className="ui-amm__card">
          <span className="ui-amm__ctitle">{openStation.label}</span>
          {(openStation.status || openStation.duration !== undefined) && (
            <span className="ui-amm__cdetail">
              {[openStation.status && words.status[openStation.status], openStation.duration !== undefined && words.time(openStation.duration)].filter(Boolean).join(" · ")}
            </span>
          )}
          {openStation.detail && <span className="ui-amm__cdetail">{openStation.detail}</span>}
          {openStation.tools && openStation.tools.length > 0 && (
            <span className="ui-amm__tools">
              {openStation.tools.map((t) => (
                <span key={t.name} className="ui-amm__tool">
                  {t.logo ? <span aria-hidden="true">{t.logo}</span> : null}
                  {t.name}
                </span>
              ))}
            </span>
          )}
          {openStation.status === "waiting" && (onApprove || onReject) && (
            <span className="ui-amm__acts">
              {onApprove && (
                <button type="button" className="ui-amm__act ui-amm__act--ok" onClick={() => { onApprove(openStation); pick(null); }}>
                  {words.approve}
                </button>
              )}
              {onReject && (
                <button type="button" className="ui-amm__act" onClick={() => { onReject(openStation); pick(null); }}>
                  {words.reject}
                </button>
              )}
            </span>
          )}
        </div>
      )}
      {openLine && (
        <div className="ui-amm__card">
          <span className="ui-amm__ctitle">
            <span className="ui-amm__legdot" style={{ background: lineColor[openLine.id] }} />
            {openLine.name}
          </span>
          <span className="ui-amm__cdetail">
            {[openLine.model, words.stations(openLine.stations.length), openLine.status && words.status[openLine.status]].filter(Boolean).join(" · ")}
          </span>
          <span className="ui-amm__cdetail">{openLine.stations.map((id) => byId.get(id)?.label ?? id).join(" → ")}</span>
        </div>
      )}
      <div className="ui-amm__legend" role="group" aria-label={words.agents}>
        {lines.map((l) => (
          <button
            key={l.id}
            type="button"
            className={cn("ui-amm__leg", openLine?.id === l.id && "ui-amm__leg--open")}
            aria-expanded={openLine?.id === l.id}
            onClick={() => pick(openLine?.id === l.id ? null : { line: l })}
          >
            <span className="ui-amm__legdot" style={{ background: lineColor[l.id] }} aria-hidden="true" />
            {l.name}
            {l.model ? (
              <span className="ui-amm__legmodel">
                {l.logo ? <span className="ui-amm__leglogo" aria-hidden="true">{l.logo}</span> : null}
                {l.model}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}
