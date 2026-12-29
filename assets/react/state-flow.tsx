"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Ban = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M4.929 4.929 19.07 19.071" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Target = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></Icon>;
const TriangleAlert = (props: IconProps) => <Icon {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
const User = (props: IconProps) => <Icon {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type MachineTool = { name: string; logo?: ReactNode };

export type MachineState = {
  id: string;
  label: string;
  kind?: "normal" | "waiting" | "error" | "final";
  description?: string;
  color?: string;
  tools?: MachineTool[];
  time?: number;
  visits?: number;
  col?: number;
  row?: number;
};

export type MachineTransition = {
  id?: string;
  from: string;
  to: string;
  label?: string;
  count?: number;
  detail?: string;
};

export type MachineAgent = { id?: string; name: string; model?: string; logo?: ReactNode };

export type StateFlowProps = {
  states: MachineState[];
  transitions?: MachineTransition[];
  current?: string;
  agent: MachineAgent;
  onApprove?: (state: MachineState) => void;
  onReject?: (state: MachineState) => void;
  onSelect?: (
    sel:
      | { state: MachineState }
      | { transition: MachineTransition }
      | null,
  ) => void;
  title?: string;
  labels?: Partial<StateFlowLabels>;
  className?: string;
};

const CARD_W = 152;
const CARD_H = 82;
const CELL_W = 268;
const CELL_H = 122;
const PAD = 20;
const PAD_X = 14;
const COLS = 3;

const PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"];

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function agentMark(name: string) {
  let h = hashId(name);
  const cells: boolean[] = [];
  for (let i = 0; i < 16; i++) {
    h = (Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0;
    cells.push(((h >>> (i % 29)) & 1) === 1);
  }
  cells[0] = true;
  cells[15] = true;
  return cells;
}

function fmtStateTime(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

function autoLayout(states: MachineState[]) {
  const map = new Map<string, { col: number; row: number }>();
  const used = new Set<string>();
  const explicit = states.filter((s) => s.col != null && s.row != null);
  for (const s of explicit) {
    map.set(s.id, { col: s.col as number, row: s.row as number });
    used.add(`${s.col},${s.row}`);
  }
  let cursor = 0;
  for (const s of states) {
    if (map.has(s.id)) continue;
    while (true) {
      const col = cursor % COLS;
      const row = Math.floor(cursor / COLS);
      cursor++;
      if (!used.has(`${col},${row}`)) {
        used.add(`${col},${row}`);
        map.set(s.id, { col, row });
        break;
      }
    }
  }
  return map;
}

function cubicMid(p0: number, p1: number, p2: number, p3: number) {
  return (p0 + 3 * p1 + 3 * p2 + p3) / 8;
}

const ASM_CSS = `
.ui-asm, .ui-asm * { box-sizing: border-box; }
:where(.ui-asm :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-asm {
  width: 100%;
  --ui-asm-surface: var(--jk-surface, #ffffff);
  --ui-asm-soft: var(--jk-fill, #f4f4f5);
  --ui-asm-border: var(--jk-line-strong, #e4e4e7);
  --ui-asm-ink: var(--jk-ink, #18181b);
  --ui-asm-muted: var(--jk-sub, #71717a);
  --ui-asm-blue: var(--jk-blue, #2563eb);
  --ui-asm-green: var(--jk-green-text, #15803d);
  --ui-asm-green-soft: var(--jk-p-f3fbf4, #f3fbf4);
  --ui-asm-amber: var(--jk-warm-text, #b45309);
  --ui-asm-amber-soft: var(--jk-p-fffcf2, #fffcf2);
  --ui-asm-red: var(--jk-red-text, #c81e1e);
  --ui-asm-red-soft: var(--jk-p-fff7f5, #fff7f5);
  --ui-asm-primary: var(--jk-primary, #18181b);
  --ui-asm-on-primary: var(--jk-on-primary, #ffffff);
  --ui-asm-green-fill: var(--jk-green, #0abe3a);
  --ui-asm-amber-fill: var(--jk-yellow, #f9b000);
  --ui-asm-red-fill: var(--jk-red, #f44712);
  --ui-asm-blue-tint: var(--jk-p-e0effc, #e0effc);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-asm {
  --ui-asm-surface: var(--jk-surface, #18181b);
  --ui-asm-soft: var(--jk-fill, #27272a);
  --ui-asm-border: var(--jk-line-strong, #3f3f46);
  --ui-asm-ink: var(--jk-ink, #fafafa);
  --ui-asm-muted: var(--jk-sub, #a1a1aa);
  --ui-asm-blue: var(--jk-blue, #60a5fa);
  --ui-asm-green: var(--jk-green-text, #4ade80);
  --ui-asm-green-soft: var(--jk-p-f3fbf4, #212722);
  --ui-asm-amber: var(--jk-warm-text, #fbbf24);
  --ui-asm-amber-soft: var(--jk-p-fffcf2, #23211a);
  --ui-asm-red: var(--jk-red-text, #f87171);
  --ui-asm-red-soft: var(--jk-p-fff7f5, #292322);
  --ui-asm-primary: var(--jk-primary, #fafafa);
  --ui-asm-on-primary: var(--jk-on-primary, #18181b);
  --ui-asm-green-fill: var(--jk-green, #0abe3a);
  --ui-asm-amber-fill: var(--jk-yellow, #f9b000);
  --ui-asm-red-fill: var(--jk-red, #f44712);
  --ui-asm-blue-tint: var(--jk-p-e0effc, #28343d);
}
.ui-asm {
  color: var(--ui-asm-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-asm__head { display: flex; align-items: center; gap: 9px; border: 1px solid var(--ui-asm-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-asm-surface); padding: 10px 14px; margin-bottom: 10px; }
.ui-asm__mark { display: grid; grid-template-columns: repeat(4, 5px); grid-auto-rows: 5px; gap: 1px; flex: none; }
.ui-asm__markcell { border-radius: 1.5px; background: color-mix(in srgb, var(--ui-asm-blue) 85%, transparent); }
.ui-asm__markcell--off { background: color-mix(in srgb, var(--ui-asm-muted) 16%, transparent); }
.ui-asm__headname { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asm__headmodel { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-asm-muted); margin-left: auto; white-space: nowrap; }
.ui-asm__headmodel svg { width: 12px; height: 12px; }
.ui-asm__stage { position: relative; border: 1px solid var(--ui-asm-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-asm-surface); overflow: auto; }
.ui-asm__canvas { position: relative; }
.ui-asm__svg { position: absolute; inset: 0; pointer-events: none; }
.ui-asm__svg path { fill: none; stroke: color-mix(in srgb, var(--ui-asm-muted) 55%, transparent); stroke-width: 1.5; }
.ui-asm__svg marker path { fill: context-stroke; stroke: none; }
.ui-asm__badge > span { max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asm__svg .ui-asm__svgpath--sel { stroke: var(--ui-asm-blue); stroke-width: 2; }
.ui-asm__svg .ui-asm__svgpath--lit { stroke: var(--ui-asm-blue); stroke-dasharray: 1; animation: ui-asm-run 0.9s ease-out; }
@keyframes ui-asm-run { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.ui-asm .ui-asm__pick { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 3px; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.ui-asm .ui-asm__pick:focus-visible { outline: none; }
.ui-asm .ui-asm__card:has(.ui-asm__pick:focus-visible) { outline: 2px solid var(--ui-asm-blue); outline-offset: 2px; }
.ui-asm__card { position: absolute; width: ${CARD_W}px; height: ${CARD_H}px; border: 1.5px solid var(--ui-asm-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-asm-soft); padding: 8px 10px; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 3px; }
.ui-asm__card:hover { border-color: color-mix(in srgb, var(--ui-asm-muted) 50%, transparent); }
.ui-asm__card--sel { border-color: var(--ui-asm-blue); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-asm-blue) 20%, transparent); }
.ui-asm__card--current { box-shadow: 0 0 0 3px color-mix(in srgb, var(--s-color, var(--ui-asm-blue)) 22%, transparent); }
.ui-asm__card--waiting { border-color: color-mix(in srgb, var(--ui-asm-amber-fill) 55%, transparent); background: var(--ui-asm-amber-soft); }
.ui-asm__card--error { border-color: color-mix(in srgb, var(--ui-asm-red-fill) 55%, transparent); background: var(--ui-asm-red-soft); }
.ui-asm__card--final { border-color: color-mix(in srgb, var(--ui-asm-green-fill) 45%, transparent); }
.ui-asm__card--finalreached { border-color: var(--ui-asm-green-fill); background: var(--ui-asm-green-soft); }
.ui-asm__cardtitle { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); font-weight: 700; min-width: 0; }
.ui-asm__cardtitle span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asm__dot { width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); background: var(--s-color, var(--ui-asm-blue)); flex: none; }
.ui-asm__kindicon { margin-left: auto; display: inline-flex; color: var(--ui-asm-muted); }
.ui-asm__card--waiting .ui-asm__kindicon { color: var(--ui-asm-amber); }
.ui-asm__card--error .ui-asm__kindicon { color: var(--ui-asm-red); }
.ui-asm__card--final .ui-asm__kindicon { color: var(--ui-asm-green); }
.ui-asm__cardmeta { display: flex; gap: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-asm-muted); font-variant-numeric: tabular-nums; }
.ui-asm__tools { display: flex; margin-top: auto; }
.ui-asm__tool { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 5px; border: 1px solid var(--ui-asm-border); background: var(--ui-asm-surface); margin-right: -5px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-asm-muted); }
.ui-asm__tool svg { width: 11px; height: 11px; }
.ui-asm__desc { font-size: var(--jk-text-caption, 11px); color: var(--ui-asm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asm__approve { display: flex; gap: 5px; margin-top: auto; }
.ui-asm .ui-asm__approvebtn { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 3px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-asm-border); background: var(--ui-asm-surface); font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 0; cursor: pointer; color: inherit; min-height: 24px; }
.ui-asm .ui-asm__approvebtn--ok { border-color: var(--ui-asm-primary); color: var(--ui-asm-on-primary); background: var(--ui-asm-primary); }
.ui-asm .ui-asm__approvebtn--no {  color: var(--ui-asm-red); }
.ui-asm__approvebtn svg { width: 9px; height: 9px; }
.ui-asm .ui-asm__badge { position: absolute; transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 3px; border: 1px solid var(--ui-asm-border); border-radius: var(--jk-radius-pill, 999px); background: var(--ui-asm-surface); padding: 1px 6px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-asm-muted); cursor: pointer; pointer-events: auto; white-space: nowrap; }
.ui-asm .ui-asm__badge--count { border-color: transparent; color: var(--ui-asm-blue); background: var(--ui-asm-blue-tint); }
.ui-asm .ui-asm__badge--sel { border-color: var(--ui-asm-blue); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-asm-blue) 20%, transparent); }
@media (prefers-reduced-motion: reduce) {
  .ui-asm__svg .ui-asm__svgpath--lit { animation: none; }
  .ui-asm * { transition: none !important; }
}
`;

type Edge = {
  t: MachineTransition;
  d: string;
  bx: number;
  by: number;
  back: boolean;
  self: boolean;
};

/** Every text the component writes itself. */
export type StateFlowLabels = {
  approve: string;
  reject: string;
  time: (ms: number) => string;
  visits: (n: number) => string;
  times: (n: number) => string;
};

const LABELS: StateFlowLabels = {
  approve: "Approve",
  reject: "Reject",
  time: fmtStateTime,
  visits: (n) => `×${n}`,
  times: (n) => `${n}×`,
};

function kindIcon(kind: MachineState["kind"]) {
  if (kind === "waiting") return <User size={10} />;
  if (kind === "error") return <TriangleAlert size={10} />;
  if (kind === "final") return <Target size={10} />;
  return null;
}

export function StateFlow({
  states,
  transitions = [],
  current,
  agent,
  onApprove,
  onReject,
  onSelect,
  title,
  labels,
  className,
}: StateFlowProps) {
  const words = { ...LABELS, ...labels };
  const [sel, setSel] = useState<{ kind: "state"; id: string } | { kind: "trans"; id: string; idx: number } | null>(null);
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [lit, setLit] = useState<{ key: string; n: number } | null>(null);
  const prevCurrent = useRef<string | undefined>(undefined);
  const litN = useRef(0);

  const pos = useMemo(() => autoLayout(states), [states]);
  const idxOf = useMemo(() => new Map(states.map((s, i) => [s.id, i])), [states]);

  const markerId = useId();

  const edges = useMemo<Edge[]>(() => {
    const center = (id: string) => {
      const c = pos.get(id);
      if (!c) return { x: PAD_X + CARD_W / 2, y: PAD + CARD_H / 2 };
      return { x: PAD_X + c.col * CELL_W + CARD_W / 2, y: PAD + c.row * CELL_H + CARD_H / 2 };
    };
    const lane: Record<string, number> = {};
    return transitions.filter((t) => pos.has(t.from) && pos.has(t.to)).map((t) => {
      const a = center(t.from);
      const b = center(t.to);
      const self = t.from === t.to;
      const back = !self && idxOf.get(t.to)! < idxOf.get(t.from)!;
      const key = self ? `s:${t.from}` : `${t.from}>${t.to}`;
      const n = lane[key] ?? 0;
      lane[key] = n + 1;
      let d: string;
      let bx: number;
      let by: number;
      if (self) {
        const r = CARD_W / 2 + 22 + n * 10;
        d = `M ${a.x + CARD_W / 2} ${a.y - 14} C ${a.x + CARD_W / 2 + r} ${a.y - 34 - n * 8}, ${a.x + CARD_W / 2 + r} ${a.y + 34 + n * 8}, ${a.x + CARD_W / 2} ${a.y + 14}`;
        bx = a.x + CARD_W / 2 + r * 0.78;
        by = a.y;
      } else if (a.y !== b.y && (back || b.x <= a.x)) {
        const down = b.y >= a.y ? 1 : -1;
        const y1 = a.y + (down * CARD_H) / 2;
        const y2 = b.y - (down * CARD_H) / 2;
        const side = back ? -28 - n * 14 : n * 14;
        d = `M ${a.x + side} ${y1} C ${a.x + side} ${y1 + down * 24}, ${b.x + side} ${y2 - down * 24}, ${b.x + side} ${y2}`;
        bx = (a.x + b.x) / 2 + side;
        by = (y1 + y2) / 2;
      } else if (!back && b.x > a.x) {
        const x1 = a.x + CARD_W / 2;
        const x2 = b.x - CARD_W / 2;
        const bend = (n % 2 === 0 ? 1 : -1) * Math.ceil((n + 1) / 2) * 14;
        d = `M ${x1} ${a.y} C ${x1 + 40 + bend} ${a.y + bend}, ${x2 - 40 + bend} ${b.y + bend}, ${x2} ${b.y}`;
        bx = cubicMid(x1, x1 + 40 + bend, x2 - 40 + bend, x2);
        by = cubicMid(a.y, a.y + bend, b.y + bend, b.y) + (a.y === b.y ? Math.sign(bend) * 15 : 0);
      } else {
        const lift = 26 + n * 16;
        const topY = Math.min(a.y - CARD_H / 2, b.y - CARD_H / 2) - lift;
        d = `M ${a.x} ${a.y - CARD_H / 2} C ${a.x - 30} ${topY}, ${b.x + 30} ${topY}, ${b.x} ${b.y - CARD_H / 2}`;
        bx = cubicMid(a.x, a.x - 30, b.x + 30, b.x);
        by = cubicMid(a.y - CARD_H / 2, topY, topY, b.y - CARD_H / 2);
      }
      return { t, d, bx, by, back, self };
    });
  }, [transitions, pos, idxOf]);

  useEffect(() => {
    const prev = prevCurrent.current;
    prevCurrent.current = current;
    if (prev !== current) setClosed(new Set());
    if (!current || prev === undefined || prev === current) return;
    const hit = edges.findIndex((e) => e.t.from === prev && e.t.to === current);
    if (hit >= 0) {
      litN.current += 1;
      setLit({ key: `${prev}>${current}`, n: litN.current });
    }
  }, [current, edges]);

  const maxRow = states.reduce((m, s) => Math.max(m, pos.get(s.id)?.row ?? 0), 0);
  const maxCol = states.reduce((m, s) => Math.max(m, pos.get(s.id)?.col ?? 0), 0);
  const lift = Math.max(0, ...edges.map((e) => 16 - e.by));
  const canvasW = Math.max(PAD_X * 2 + maxCol * CELL_W + CARD_W, ...edges.map((e) => e.bx + 56));
  const canvasH = PAD * 2 + maxRow * CELL_H + CARD_H + lift;
  const reached = new Set<string>();
  for (const e of edges) if (e.t.count) reached.add(e.t.to);
  const mark = agentMark(agent.name);

  const selectState = (s: MachineState) => {
    const next = sel && sel.kind === "state" && sel.id === s.id ? null : { kind: "state" as const, id: s.id };
    setSel(next);
    onSelect?.(next ? { state: s } : null);
  };

  const selectTrans = (e: Edge, i: number) => {
    const next = sel && sel.kind === "trans" && sel.id === e.t.id && sel.idx === i ? null : { kind: "trans" as const, id: e.t.id ?? "", idx: i };
    setSel(next);
    onSelect?.(next ? { transition: e.t } : null);
  };

  const closeApprove = (s: MachineState) => {
    setClosed((prev) => new Set(prev).add(s.id));
  };

  return (
    <div className={cn("ui-asm", className)}>
      <style href="ui-asm" precedence="default">
        {ASM_CSS}
      </style>
      <div className="ui-asm__head">
        <span className="ui-asm__mark" aria-hidden>
          {mark.map((on, i) => (
            <span key={i} className={cn("ui-asm__markcell", !on && "ui-asm__markcell--off")} />
          ))}
        </span>
        <span className="ui-asm__headname">{title ?? agent.name}</span>
        {agent.model ? (
          <span className="ui-asm__headmodel">
            {agent.logo ?? <Target size={12} />}
            {agent.model}
          </span>
        ) : null}
      </div>
      <div className="ui-asm__stage">
        <div className="ui-asm__canvas" style={{ width: canvasW, height: canvasH }}>
        <div style={{ position: "absolute", inset: 0, top: lift }}>
          <svg className="ui-asm__svg" width={canvasW} height={canvasH} aria-hidden>
            <defs>
              <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 8 4 L 0 8 z" fill="context-stroke" stroke="none" />
              </marker>
            </defs>
            {edges.map((e, i) => {
              const litThis =
                lit && e.t.from === lit.key.split(">")[0] && e.t.to === lit.key.split(">")[1];
              return (
                <path
                  key={`${e.t.id ?? i}-${litThis ? lit?.n : 0}`}
                  d={e.d}
                  pathLength={1}
                  markerEnd={`url(#${markerId})`}
                  className={cn(
                    litThis && "ui-asm__svgpath--lit",
                    sel && sel.kind === "trans" && sel.id === (e.t.id ?? "") && sel.idx === i && "ui-asm__svgpath--sel",
                  )}
                />
              );
            })}
          </svg>
          {states.map((s) => {
            const c = pos.get(s.id)!;
            const isCurrent = current === s.id;
            const isFinalReached = (s.kind === "final" && isCurrent) || (s.kind === "final" && reached.has(s.id));
            const color = s.color ?? PALETTE[(idxOf.get(s.id) ?? 0) % PALETTE.length];
            const canApprove =
              s.kind === "waiting" && isCurrent && (onApprove || onReject) && !closed.has(s.id);
            return (
              <div
                key={s.id}
                className={cn(
                  "ui-asm__card",
                  s.kind === "waiting" && "ui-asm__card--waiting",
                  s.kind === "error" && "ui-asm__card--error",
                  s.kind === "final" && "ui-asm__card--final",
                  isFinalReached && "ui-asm__card--finalreached",
                  isCurrent && "ui-asm__card--current",
                  sel && sel.kind === "state" && sel.id === s.id && "ui-asm__card--sel",
                )}
                style={{ left: PAD_X + c.col * CELL_W, top: PAD + c.row * CELL_H, "--s-color": color } as CSSProperties}
              >
                <button
                  type="button"
                  className="ui-asm__pick"
                  title={s.description}
                  aria-pressed={sel?.kind === "state" && sel.id === s.id}
                  onClick={() => selectState(s)}
                >
                <span className="ui-asm__cardtitle">
                  <span className="ui-asm__dot" />
                  <span>{s.label}</span>
                  {kindIcon(s.kind) ? <span className="ui-asm__kindicon">{kindIcon(s.kind)}</span> : null}
                </span>
                {s.time != null || s.visits != null ? (
                  <span className="ui-asm__cardmeta">
                    {s.time != null ? <span>{words.time(s.time)}</span> : null}
                    {s.visits != null ? <span>{words.visits(s.visits)}</span> : null}
                  </span>
                ) : null}
                {s.description ? <span className="ui-asm__desc">{s.description}</span> : null}
                {s.tools?.length ? (
                  <span className="ui-asm__tools">
                    {s.tools.map((tool) => (
                      <span key={tool.name} className="ui-asm__tool" title={tool.name}>
                        {tool.logo ?? tool.name.slice(0, 2)}
                      </span>
                    ))}
                  </span>
                ) : null}
                </button>
                {canApprove ? (
                  <span className="ui-asm__approve">
                    {onApprove ? (
                      <button
                        type="button"
                        className="ui-asm__approvebtn ui-asm__approvebtn--ok"
                        onClick={() => {
                          onApprove(s);
                          closeApprove(s);
                        }}
                      >
                        <Check /> {words.approve}
                      </button>
                    ) : null}
                    {onReject ? (
                      <button
                        type="button"
                        className="ui-asm__approvebtn ui-asm__approvebtn--no"
                        onClick={() => {
                          onReject(s);
                          closeApprove(s);
                        }}
                      >
                        <Ban /> {words.reject}
                      </button>
                    ) : null}
                  </span>
                ) : null}
              </div>
            );
          })}
          {edges.map((e, i) => {
            const count = e.t.count;
            const label = e.t.label;
            if (count == null && !label) return null;
            const isSel = sel && sel.kind === "trans" && sel.id === (e.t.id ?? "") && sel.idx === i;
            return (
              <button
                key={e.t.id ?? `b${i}`}
                type="button"
                className={cn("ui-asm__badge", count != null && "ui-asm__badge--count", isSel && "ui-asm__badge--sel")}
                style={{ left: e.bx, top: e.by }}
                title={[label, e.t.detail].filter(Boolean).join(" · ")}
                onClick={() => selectTrans(e, i)}
              >
                {count != null ? (
                  <span>
                    {label ? `${label} · ` : ""}
                    {words.times(count)}
                  </span>
                ) : (
                  <span>{label}</span>
                )}
              </button>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
}
