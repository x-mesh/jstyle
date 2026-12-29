"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ThumbsDown = (props: IconProps) => <Icon {...props}><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88" /><path d="M17 14V2" /></Icon>;
const ThumbsUp = (props: IconProps) => <Icon {...props}><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88" /><path d="M7 10v12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type SwimLane = {
  id: string;
  name: string;
  kind?: "person" | "agent" | "tool";
  role?: string;
  logo?: ReactNode;
  color?: string;
  description?: string;
};

export type SwimTask = {
  id: string;
  lane: string;
  title: string;
  status?: "queued" | "active" | "waiting" | "done" | "failed" | "skipped";
  kind?: "task" | "gate" | "start" | "end";
  after?: string[];
  duration?: string;
  detail?: string;
};

export type HandoverLanesProps = {
  lanes: SwimLane[];
  tasks: SwimTask[];
  title?: string;
  onSelect?: (task: SwimTask | null) => void;
  onApprove?: (task: SwimTask) => void;
  onReject?: (task: SwimTask) => void;
  laneHeight?: number;
  fitHeight?: number;
  labels?: Partial<HandoverLanesLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type HandoverLanesLabels = {
  status: Record<NonNullable<SwimTask["status"]>, string>;
  approve: string;
  reject: string;
  selected: (title: string) => string;
};

const LABELS: HandoverLanesLabels = {
  status: { queued: "Queued", active: "In progress", waiting: "Waiting", done: "Done", failed: "Failed", skipped: "Skipped" },
  approve: "Approve",
  reject: "Reject",
  selected: (title) => `${title} selected`,
};

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const HSW_PALETTE = [
  "#3b82f6",
  "#8b5cf6",
  "#f97316",
  "#22c55e",
  "#ec4899",
  "#06b6d4",
];

function hswColor(lane: SwimLane, index: number): string {
  if (lane.color !== undefined) return lane.color;
  if (lane.kind === "person") return "var(--ui-hsw-ink)";
  if (lane.kind === "tool") return "var(--ui-hsw-muted)";
  return HSW_PALETTE[index % HSW_PALETTE.length];
}

function pixelRows(seed: string, n: number): boolean[] {
  let h = hashId(seed);
  const out: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    out.push((h & 3) !== 0);
  }
  return out;
}

const HSW_BOX_W = 104;
const HSW_BOX_H = 32;
const HSW_PAD_X = 14;
const HSW_PAD_Y = 12;
const HSW_LANE_W = 108;
const HSW_CAPTION_H = 15;

function hswColumns(tasks: SwimTask[]): Map<string, number> {
  const cols = new Map<string, number>();
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const visit = (id: string, seen: Set<string>): number => {
    if (cols.has(id)) return cols.get(id) ?? 0;
    if (seen.has(id)) return 0;
    seen.add(id);
    const t = byId.get(id);
    let col = 0;
    if (t !== undefined) {
      const idx = tasks.indexOf(t);
      const afters = t.after ?? (idx > 0 ? [tasks[idx - 1].id] : []);
      for (const a of afters) {
        if (a === id) continue;
        col = Math.max(col, visit(a, seen) + 1);
      }
    }
    cols.set(id, col);
    return col;
  };
  for (const t of tasks) visit(t.id, new Set());
  return cols;
}

const HSW_CSS = `
.ui-hsw, .ui-hsw * { box-sizing: border-box; }
:where(.ui-hsw :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-hsw {
  width: 100%;
  --ui-hsw-surface: var(--jk-surface, #ffffff);
  --ui-hsw-border: var(--jk-line-strong, #e4e4e7);
  --ui-hsw-ink: var(--jk-ink, #18181b);
  --ui-hsw-muted: var(--jk-sub, #71717a);
  --ui-hsw-focus: var(--jk-focus, #2563eb);
  --ui-hsw-blue: var(--jk-blue, #2563eb);
  --ui-hsw-green: var(--jk-green-text, #15803d);
  --ui-hsw-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-hsw-amber: var(--jk-warm-text, #b45309);
  --ui-hsw-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-hsw-red: var(--jk-red-text, #c81e1e);
  --ui-hsw-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-hsw-amber-fill: var(--jk-yellow, #f9b000);
  --ui-hsw-green-fill: var(--jk-green, #0abe3a);
  --ui-hsw-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-hsw {
  --ui-hsw-surface: var(--jk-surface, #18181b);
  --ui-hsw-border: var(--jk-line-strong, #3f3f46);
  --ui-hsw-ink: var(--jk-ink, #fafafa);
  --ui-hsw-muted: var(--jk-sub, #a1a1aa);
  --ui-hsw-focus: var(--jk-focus, #60a5fa);
  --ui-hsw-blue: var(--jk-blue, #60a5fa);
  --ui-hsw-green: var(--jk-green-text, #4ade80);
  --ui-hsw-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-hsw-amber: var(--jk-warm-text, #fbbf24);
  --ui-hsw-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-hsw-red: var(--jk-red-text, #f87171);
  --ui-hsw-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-hsw-amber-fill: var(--jk-yellow, #f9b000);
  --ui-hsw-green-fill: var(--jk-green, #0abe3a);
  --ui-hsw-red-fill: var(--jk-red, #f44712);
}
.ui-hsw {
  display: flex; flex-direction: column;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-hsw-ink);
  border: 1px solid var(--ui-hsw-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-hsw-surface); overflow: hidden;
}

.ui-hsw__bar {
  padding: 7px 12px; border-bottom: 1px solid var(--ui-hsw-border);
  font-size: var(--jk-text-ui, 13.5px); font-weight: 700;
}

.ui-hsw__scroll { overflow-x: auto; position: relative; }
.ui-hsw__canvas { position: relative; transform-origin: top left; }
.ui-hsw__lane {
  display: flex; align-items: stretch;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-hsw-border) 60%, transparent);
}
.ui-hsw__lane:last-of-type { border-bottom: 0; }
.ui-hsw__lanehead {
  position: sticky; left: 0; z-index: 3;
  display: flex; align-items: center; gap: 6px; flex: 0 0 auto;
  padding: 0 6px 0 8px; width: var(--ui-hsw-lanew, 120px);
  background: var(--ui-hsw-surface);
  border-right: 1px solid color-mix(in srgb, var(--ui-hsw-border) 60%, transparent);
}
.ui-hsw__lane:last-of-type .ui-hsw__lanehead::after { content: ""; position: absolute; top: 100%; right: -1px; width: 1px; height: var(--ui-hsw-foot, 0px); background: color-mix(in srgb, var(--ui-hsw-border) 60%, transparent); }
.ui-hsw__laneavatar {
  display: grid; place-items: center; width: 24px; height: 24px; flex: 0 0 auto;
  border: 1px solid var(--ui-hsw-border); border-radius: var(--jk-radius-xs, 6px);
}
.ui-hsw__mark { display: inline-grid; grid-template-columns: repeat(4, 4px); gap: 1px; }
.ui-hsw__px { width: 4px; height: 4px; border-radius: 0.5px; }
.ui-hsw__lanename { display: block; font-size: var(--jk-text-small, 12.5px); font-weight: 600; line-height: 1.2; }
.ui-hsw__lanerole { display: block; font-size: var(--jk-text-caption, 11px); color: var(--ui-hsw-muted); white-space: nowrap; }

.ui-hsw__area { position: relative; }
.ui-hsw__wires { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
.ui-hsw__wire { fill: none; stroke: color-mix(in srgb, var(--ui-hsw-ink) 28%, transparent); stroke-width: 1.5; }
.ui-hsw__wiredot { fill: color-mix(in srgb, var(--ui-hsw-ink) 45%, transparent); }

.ui-hsw .ui-hsw__task {
  position: absolute; display: flex; flex-direction: column;
  align-items: center; gap: 3px; cursor: pointer; text-align: center;
  padding: 0 0; border: 0; background: none; color: inherit; font: inherit;
}
.ui-hsw__shape {
  display: grid; place-items: center; width: var(--ui-hsw-boxw, 104px); min-height: 32px;
  border: 1px solid var(--ui-hsw-border); border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-hsw-surface);
  font-size: var(--jk-text-caption, 11px); line-height: 1.25; padding: 4px 7px; overflow-wrap: anywhere;
}
.ui-hsw__shape--circle { width: 32px; height: 32px; min-height: 0; border-radius: 50%; padding: 0 0; font-size: var(--jk-text-caption, 11px); }
.ui-hsw__shape--diamond {
  width: 54px; height: 54px; min-height: 0; padding: 0 0;
  transform: rotate(45deg); border-radius: var(--jk-radius-s, 8px);
}
.ui-hsw__diamondtext { transform: rotate(-45deg); font-size: var(--jk-text-caption, 11px); max-width: 70px; }
.ui-hsw__shape--queued { color: var(--ui-hsw-muted); }
.ui-hsw__shape--active {
  border-color: color-mix(in srgb, var(--ui-hsw-accent, var(--ui-hsw-blue)) 60%, var(--ui-hsw-border));
  animation: hsw-shimmer 1.6s ease-in-out infinite;
}
.ui-hsw__shape--waiting {
  border-color: color-mix(in srgb, var(--ui-hsw-amber-fill) 60%, var(--ui-hsw-border));
  background: var(--ui-hsw-amber-tint);
}
.ui-hsw__shape--done { border-color: color-mix(in srgb, var(--ui-hsw-green-fill) 45%, var(--ui-hsw-border)); }
.ui-hsw__shape--failed {
  border-color: color-mix(in srgb, var(--ui-hsw-red-fill) 60%, var(--ui-hsw-border));
  background: var(--ui-hsw-red-tint);
}
.ui-hsw__shape--skipped { color: var(--ui-hsw-muted); text-decoration: line-through; opacity: 0.7; }
.ui-hsw__shape--diamond + .ui-hsw__dur { margin-top: 10px; }
.ui-hsw__dur { font-size: var(--jk-text-caption, 11px); color: var(--ui-hsw-muted); }
.ui-hsw .ui-hsw__task:focus-visible { outline: 2px solid var(--ui-hsw-focus); outline-offset: 2px; border-radius: var(--jk-radius-s, 8px); }

.ui-hsw__card {
  position: absolute; z-index: 5; width: 200px;
  border: 1px solid var(--ui-hsw-border); border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-hsw-surface); box-shadow: 0 6px 18px color-mix(in srgb, black 14%, transparent);
  padding: 7px 8px; font-size: var(--jk-text-caption, 11px); text-align: left;
}
.ui-hsw__cardtitle { font-weight: 600; font-size: var(--jk-text-small, 12.5px); margin-bottom: 2px; }
.ui-hsw__carddetail { color: var(--ui-hsw-muted); margin-bottom: 6px; }
.ui-hsw__cardmeta { display: flex; gap: 6px; color: var(--ui-hsw-muted); font-size: var(--jk-text-caption, 11px); margin-bottom: 6px; }
.ui-hsw__cardbtns { display: flex; gap: 5px; }
.ui-hsw .ui-hsw__approve {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--ui-hsw-green-fill) 50%, var(--ui-hsw-border));
  border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px);
  color: var(--ui-hsw-green); background: var(--ui-hsw-surface);
}
.ui-hsw .ui-hsw__reject {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid var(--ui-hsw-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-hsw-muted); background: var(--ui-hsw-surface);
}
.ui-hsw .ui-hsw__approve:hover { background: var(--ui-hsw-green-tint); }
.ui-hsw .ui-hsw__reject:hover { background: color-mix(in srgb, var(--ui-hsw-ink) 6%, transparent); }

.ui-hsw__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@keyframes hsw-shimmer { 0%, 100% { opacity: 1; } 50% { opacity: 0.72; } }
@media (prefers-reduced-motion: reduce) {
  .ui-hsw__shape--active { animation: none; }
}
`;

type HswPlacement = {
  task: SwimTask;
  lane: number;
  left: number;
  top: number;
  w: number;
  h: number;
};

function hswPlace(
  tasks: SwimTask[],
  cols: Map<string, number>,
  laneIdx: Map<string, number>,
  laneH: number,
  boxW: number,
): { place: HswPlacement[]; colCount: number } {
  const place: HswPlacement[] = [];
  let colCount = 0;
  const cellOf = (t: SwimTask) => `${laneIdx.get(t.lane) ?? 0}:${cols.get(t.id) ?? 0}`;
  const cellSize = new Map<string, number>();
  for (const t of tasks) cellSize.set(cellOf(t), (cellSize.get(cellOf(t)) ?? 0) + 1);
  const cellUsed = new Map<string, number>();
  const gap = boxW + HSW_PAD_X;
  for (const task of tasks) {
    const col = cols.get(task.id) ?? 0;
    const lane = laneIdx.get(task.lane) ?? 0;
    const w = task.kind === "start" || task.kind === "end" ? 32 : task.kind === "gate" ? 54 : boxW;
    const h = task.kind === "start" || task.kind === "end" ? 32 : task.kind === "gate" ? 54 : HSW_BOX_H;
    const cell = cellOf(task);
    const count = cellSize.get(cell) ?? 1;
    const nth = cellUsed.get(cell) ?? 0;
    cellUsed.set(cell, nth + 1);
    const captionH = count > 1 && task.duration !== undefined ? HSW_CAPTION_H : 0;
    const left = HSW_LANE_W + HSW_PAD_X + col * gap + (boxW - w) / 2;
    const top = lane * laneH + ((nth + 0.5) * laneH) / count - (h + captionH) / 2;
    colCount = Math.max(colCount, col + 1);
    place.push({ task, lane, left, top, w, h });
  }
  return { place, colCount };
}

function hswCenter(p: HswPlacement): { cx: number; cy: number } {
  return { cx: p.left + p.w / 2, cy: p.top + p.h / 2 };
}

export function HandoverLanes({
  lanes,
  tasks,
  title,
  onSelect,
  onApprove,
  onReject,
  laneHeight = 108,
  fitHeight,
  labels,
  className,
}: HandoverLanesProps) {
  const words = { ...LABELS, ...labels };
  const cols = useMemo(() => hswColumns(tasks), [tasks]);
  const laneIdx = useMemo(
    () => new Map(lanes.map((l, i) => [l.id, i])),
    [lanes],
  );
  const canvasW = useMemo(() => {
    const { colCount } = hswPlace(tasks, cols, laneIdx, laneHeight, HSW_BOX_W);
    return HSW_LANE_W + HSW_PAD_X * 2 + (HSW_BOX_W + HSW_PAD_X) * Math.max(colCount - 1, 0) + HSW_BOX_W;
  }, [tasks, cols, laneIdx, laneHeight]);
  const canvasH = HSW_PAD_Y * 2 + laneHeight * lanes.length;

  const { place } = useMemo(
    () => hswPlace(tasks, cols, laneIdx, laneHeight, HSW_BOX_W),
    [tasks, cols, laneIdx, laneHeight],
  );
  const byId = useMemo(
    () => new Map(place.map((p) => [p.task.id, p])),
    [place],
  );

  const [selId, setSelId] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (fitHeight === undefined) return;
    const el = scrollRef.current;
    if (el === null) return;
    const measure = () => {
      const avail = el.clientWidth;
      setScale(Math.min(1, avail / canvasW, fitHeight / canvasH));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitHeight, canvasW, canvasH]);

  const select = (task: SwimTask | null) => {
    setSelId(task === null ? null : task.id);
    cbSelect.current?.(task);
  };
  const cbSelect = useRef(onSelect);
  cbSelect.current = onSelect;

  const sel = selId !== null ? byId.get(selId) : undefined;
  const selLane = sel !== undefined ? lanes[sel.lane] : undefined;
  const selIsGate = sel !== undefined && sel.task.kind === "gate" && (sel.task.status ?? "waiting") === "waiting";

  const wirePaths = useMemo(() => {
    const out: { d: string; key: string }[] = [];
    for (const p of place) {
      const idx = tasks.indexOf(p.task);
      const afters =
        p.task.after ?? (idx > 0 ? [tasks[idx - 1].id] : []);
      const from = hswCenter(p);
      for (const aid of afters) {
        const src = byId.get(aid);
        if (src === undefined) continue;
        const to = hswCenter(src);
        const sx = to.cx + src.w / 2;
        const sy = to.cy;
        const tx = from.cx - p.w / 2;
        const ty = from.cy;
        const mx = (sx + tx) / 2;
        out.push({
          key: `${aid}->${p.task.id}`,
          d: `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`,
        });
      }
    }
    return out;
  }, [place, byId, tasks]);

  return (
    <div
      className={cn("ui-hsw", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && selId !== null) select(null);
      }}
    >
      <style href="ui-hsw" precedence="default">{HSW_CSS}</style>
      {title !== undefined && <div className="ui-hsw__bar">{title}</div>}
      <div className="ui-hsw__scroll" ref={scrollRef}>
        <div
          className="ui-hsw__canvas"
          style={
            {
              width: canvasW * scale,
              minWidth: scale < 1 ? undefined : "100%",
              height: fitHeight !== undefined ? canvasH * scale : canvasH,
            } as CSSProperties
          }
        >
          <div style={{ position: "relative", width: canvasW, minWidth: scale < 1 ? undefined : "100%", height: canvasH, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "top left" }}>
            {lanes.map((lane, li) => (
              <div
                key={lane.id}
                className="ui-hsw__lane"
                style={{ height: laneHeight }}
              >
                <div
                  className="ui-hsw__lanehead"
                  style={{ "--ui-hsw-lanew": `${HSW_LANE_W}px`, "--ui-hsw-foot": `${HSW_PAD_Y * 2}px` } as CSSProperties}
                >
                  <span
                    className="ui-hsw__laneavatar"
                    style={{
                      "--ui-hsw-accent": hswColor(lane, li),
                    } as CSSProperties}
                  >
                    {lane.logo !== undefined ? (
                      lane.logo
                    ) : (
                      <span
                        className="ui-hsw__mark"
                        aria-hidden="true"
                      >
                        {pixelRows(lane.id, 4).map((on, i) => (
                          <span
                            key={i}
                            className="ui-hsw__px"
                            style={{
                              background: on
                                ? `color-mix(in srgb, ${hswColor(lane, li)} 70%, transparent)`
                                : "transparent",
                            }}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                  <span>
                    <span className="ui-hsw__lanename">{lane.name}</span>
                    {lane.role !== undefined && (
                      <span className="ui-hsw__lanerole">{lane.role}</span>
                    )}
                  </span>
                </div>
                <div
                  className="ui-hsw__area"
                  style={{ width: canvasW - HSW_LANE_W, height: laneHeight }}
                >
                  {li === 0 && (
                    <svg
                      className="ui-hsw__wires"
                      width={canvasW - HSW_LANE_W}
                      height={laneHeight * lanes.length}
                      style={{ top: 0, left: 0 }}
                      aria-hidden="true"
                    >
                      <g transform={`translate(${-HSW_LANE_W}, 0)`}>
                        {wirePaths.map((w) => (
                          <path key={w.key} className="ui-hsw__wire" d={w.d} />
                        ))}
                      </g>
                    </svg>
                  )}
                  {place
                    .filter((p) => p.lane === li)
                    .map((p) => {
                      const lane2 = lanes[li];
                      const accent = hswColor(lane2, li);
                      return (
                        <button
                          key={p.task.id}
                          type="button"
                          className="ui-hsw__task"
                          style={
                            {
                              left: p.left - HSW_LANE_W,
                              top: p.top - li * laneHeight,
                              "--ui-hsw-accent": accent,
                            } as CSSProperties
                          }
                          aria-pressed={selId === p.task.id}
                          aria-label={[p.task.title, p.task.status && words.status[p.task.status], p.task.duration].filter(Boolean).join(", ")}
                          onClick={() =>
                            select(selId === p.task.id ? null : p.task)
                          }
                        >
                          <span
                            className={cn(
                              "ui-hsw__shape",
                              (p.task.kind === "start" || p.task.kind === "end") &&
                                "ui-hsw__shape--circle",
                              p.task.kind === "gate" && "ui-hsw__shape--diamond",
                              p.task.status !== undefined &&
                                `ui-hsw__shape--${p.task.status}`,
                            )}
                          >
                            {p.task.kind === "gate" ? (
                              <span className="ui-hsw__diamondtext">
                                {p.task.title}
                              </span>
                            ) : (
                              p.task.title
                            )}
                          </span>
                          {p.task.duration !== undefined && (
                            <span className="ui-hsw__dur">{p.task.duration}</span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
            {sel !== undefined && (
              <div
                className="ui-hsw__card"
                style={{
                  left: Math.min(sel.left + sel.w / 2 - 100, canvasW - 208),
                  ...(sel.lane > 0 ? { bottom: canvasH - sel.top + 8 } : { top: sel.top + sel.h + 8 }),
                }}
                role="dialog"
                aria-label={sel.task.title}
              >
                <div className="ui-hsw__cardtitle">{sel.task.title}</div>
                {sel.task.detail !== undefined && (
                  <div className="ui-hsw__carddetail">{sel.task.detail}</div>
                )}
                <div className="ui-hsw__cardmeta">
                  <span>{selLane?.name}</span>
                  {sel.task.status !== undefined && <span>{words.status[sel.task.status]}</span>}
                  {sel.task.duration !== undefined && (
                    <span>{sel.task.duration}</span>
                  )}
                </div>
                {selIsGate && (onApprove !== undefined || onReject !== undefined) && (
                  <div className="ui-hsw__cardbtns">
                    {onApprove !== undefined && (
                      <button
                        type="button"
                        className="ui-hsw__approve"
                        onClick={() => {
                          onApprove(sel.task);
                          select(null);
                        }}
                      >
                        <ThumbsUp size={11} /> {words.approve}
                      </button>
                    )}
                    {onReject !== undefined && (
                      <button
                        type="button"
                        className="ui-hsw__reject"
                        onClick={() => {
                          onReject(sel.task);
                          select(null);
                        }}
                      >
                        <ThumbsDown size={11} /> {words.reject}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {sel !== undefined && (
        <span className="ui-hsw__sr" aria-live="polite">
          {words.selected(sel.task.title)}
        </span>
      )}
    </div>
  );
}
