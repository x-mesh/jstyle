"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface CriticalLane {
  id: string;
  name: string;
  model?: string;
  logo?: ReactNode;
  color?: string;
  person?: string;
}

export type CriticalKind = "llm" | "tool" | "agent";

export interface CriticalSpan {
  id: string;
  name: string;
  lane: string;
  kind: CriticalKind;
  duration: number;
  start?: number;
  deps?: string[];
  logo?: ReactNode;
  detail?: string;
  failed?: boolean;
}

export interface CriticalWhatIf {
  durations: Record<string, number>;
  lanes: CriticalLane[];
  end: number;
  baseEnd: number;
  critical: Set<string>;
}

export interface LongestPathProps {
  lanes: CriticalLane[];
  spans: CriticalSpan[];
  step?: number;
  hint?: ReactNode | false;
  onChange?: (whatIf: CriticalWhatIf) => void;
  labels?: Partial<LongestPathLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type LongestPathLabels = {
  title: string;
  time: (ms: number) => string;
  end: (time: string) => string;
  reset: string;
  kind: Record<CriticalKind, string>;
  slack: string;
};

const LABELS: LongestPathLabels = {
  title: "Critical path",
  time: defaultFmtDur,
  end: (time) => `ends in ${time}`,
  reset: "Reset",
  kind: { llm: "Model", tool: "Tool", agent: "Agent" },
  slack: "Slack",
};

const KIND_TINT: Record<CriticalKind, string> = {
  llm: "#6366f1",
  tool: "#14b8a6",
  agent: "#64748b",
};

function defaultFmtDur(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${Math.round(s * 10) / 10} s`;
  const m = Math.floor(s / 60);
  return `${m}m ${Math.round(s % 60)}s`;
}

interface Schedule {
  starts: Record<string, number>;
  ends: Record<string, number>;
  end: number;
}

function dependencyOrder(spans: CriticalSpan[]): CriticalSpan[] {
  const byId = new Map(spans.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const out: CriticalSpan[] = [];
  const visit = (s: CriticalSpan) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    for (const d of s.deps ?? []) {
      const dep = byId.get(d);
      if (dep !== undefined) visit(dep);
    }
    out.push(s);
  };
  spans.forEach(visit);
  return out;
}

function schedule(
  spans: CriticalSpan[],
  durOv: Record<string, number>,
  laneOv: Record<string, string>,
): Schedule {
  const starts: Record<string, number> = {};
  const ends: Record<string, number> = {};
  const laneEnd: Record<string, number> = {};
  let end = 0;
  for (const s of dependencyOrder(spans)) {
    const depEnd = (s.deps ?? []).reduce((m, d) => Math.max(m, ends[d] ?? 0), 0);
    const laneId = laneOv[s.id] ?? s.lane;
    const st = Math.max(depEnd, laneEnd[laneId] ?? 0, s.start ?? 0);
    const dur = durOv[s.id] ?? s.duration;
    starts[s.id] = st;
    ends[s.id] = st + dur;
    laneEnd[laneId] = Math.max(laneEnd[laneId] ?? 0, st + dur);
    end = Math.max(end, st + dur);
  }
  return { starts, ends, end };
}

function criticalIds(spans: CriticalSpan[], sch: Schedule, laneOv: Record<string, string>): Set<string> {
  const laneOf = (s: CriticalSpan) => laneOv[s.id] ?? s.lane;
  const out = new Set<string>();
  const byId = new Map(spans.map((s) => [s.id, s]));
  const queue = spans.filter((s) => sch.ends[s.id] === sch.end).map((s) => s.id);
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    const s = byId.get(id);
    if (s === undefined) continue;
    for (const p of spans) {
      const holds = (s.deps ?? []).includes(p.id) || laneOf(p) === laneOf(s);
      if (p.id !== id && holds && sch.ends[p.id] === sch.starts[id]) queue.push(p.id);
    }
  }
  return out;
}

function niceTicks(end: number): number[] {
  if (end <= 0) return [0];
  const raw = end / 6;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const mult = [1, 2, 5, 10].find((m) => m * pow >= raw) ?? 10;
  const stepMs = mult * pow;
  const out: number[] = [];
  for (let t = 0; t <= end; t += stepMs) out.push(t);
  return out;
}

const CPT_CSS = `
.ui-cpt, .ui-cpt * { box-sizing: border-box; }
:where(.ui-cpt :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cpt {
  width: 100%;
  --ui-cpt-surface: var(--jk-surface, #ffffff);
  --ui-cpt-border: var(--jk-line-strong, #e4e4e7);
  --ui-cpt-ink: var(--jk-ink, #18181b);
  --ui-cpt-muted: var(--jk-sub, #71717a);
  --ui-cpt-focus: var(--jk-focus, #2563eb);
  --ui-cpt-green: var(--jk-green-text, #15803d);
  --ui-cpt-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cpt {
  --ui-cpt-surface: var(--jk-surface, #18181b);
  --ui-cpt-border: var(--jk-line-strong, #3f3f46);
  --ui-cpt-ink: var(--jk-ink, #fafafa);
  --ui-cpt-muted: var(--jk-sub, #a1a1aa);
  --ui-cpt-focus: var(--jk-focus, #60a5fa);
  --ui-cpt-green: var(--jk-green-text, #4ade80);
  --ui-cpt-red: var(--jk-red-text, #f87171);
}
.ui-cpt {
  border: 1px solid var(--ui-cpt-border); border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-cpt-surface); padding: 10px 12px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-cpt-ink);
}
.ui-cpt__tray { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 10px; }
.ui-cpt__title { min-width: 0; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; letter-spacing: -0.01em; }
.ui-cpt__end { margin-left: auto; white-space: nowrap; font-size: var(--jk-text-caption, 11px); color: var(--ui-cpt-muted); font-variant-numeric: tabular-nums; }
.ui-cpt .ui-cpt__reset {
  border: 1px solid var(--ui-cpt-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cpt-surface);
  font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 550; min-height: 24px; padding: 0 8px; cursor: pointer; color: var(--ui-cpt-ink); white-space: nowrap;
}
.ui-cpt .ui-cpt__reset:hover { background: var(--ui-cpt-border); }
.ui-cpt__grid { --ui-cpt-lane: 150px; margin-top: 18px; position: relative; }
.ui-cpt[data-resizing] { overflow: hidden; }
.ui-cpt__ticks { position: absolute; inset: 0 0 0 var(--ui-cpt-lane); pointer-events: none; }
.ui-cpt__tick { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--ui-cpt-border); }
.ui-cpt__tick-label { position: absolute; top: -14px; transform: translateX(-50%); white-space: nowrap; font-size: var(--jk-text-caption, 11px); color: var(--ui-cpt-muted); font-variant-numeric: tabular-nums; }
.ui-cpt__lane { display: flex; align-items: stretch; min-height: 32px; }
.ui-cpt__lane-label {
  width: var(--ui-cpt-lane); flex: none; display: flex; align-items: center; gap: 5px;
  padding-right: 10px; font-size: var(--jk-text-caption, 11px); border-top: 1px solid var(--ui-cpt-border);
}
.ui-cpt__lane-logo { width: 16px; height: 16px; flex: none; display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); }
.ui-cpt__lane-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cpt__lane-model { font-size: var(--jk-text-caption, 11px); color: var(--ui-cpt-muted); }
.ui-cpt__track { position: relative; flex: 1; border-top: 1px solid var(--ui-cpt-border); }
.ui-cpt__span {
  position: absolute; top: 6px; height: 26px; border-radius: var(--jk-radius-xs, 6px); display: flex; align-items: center;
  container-type: inline-size; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-cpt-ink); cursor: grab; user-select: none;
  overflow: hidden; white-space: nowrap; touch-action: none; background: color-mix(in srgb, var(--tone) 30%, var(--ui-cpt-surface)); border: 1px solid color-mix(in srgb, var(--tone) 70%, var(--ui-cpt-surface));
}
.ui-cpt__span:focus-visible { outline: 2px solid var(--ui-cpt-focus); outline-offset: 1px; }
.ui-cpt__span-in { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; padding: 0 7px; overflow: hidden; }
.ui-cpt__span-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* A name that does not fit a short bar wraps to a second line that is clipped, so no half letters show. */
@container (max-width: 64px) { .ui-cpt__span-in { padding: 0 2px 0 3px; } }
@container (max-width: 34px) {
  .ui-cpt__span-in { flex-wrap: wrap; align-content: flex-start; line-height: 20px; }
  .ui-cpt__span-in::before { content: ""; width: 0; height: 24px; }
  .ui-cpt__span-name { flex: none; }
}
.ui-cpt__span--crit {  }
.ui-cpt__span--slack { background: color-mix(in srgb, var(--tone) 8%, var(--ui-cpt-surface)); border: 1px dashed color-mix(in srgb, var(--tone) 45%, var(--ui-cpt-surface)); color: var(--ui-cpt-muted); font-weight: 500;  }
.ui-cpt__span--failed { border-style: solid;  }
.ui-cpt__span-grip {
  position: absolute; right: 0; top: 0; bottom: 0; width: 7px; cursor: ew-resize;
  border-radius: 0 var(--jk-radius-xs, 6px) var(--jk-radius-xs, 6px) 0; background: color-mix(in srgb, var(--tone) 40%, transparent);
}
.ui-cpt__span-logo { width: 13px; height: 13px; flex: none; margin-right: 4px; display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); }
.ui-cpt__hint { margin-top: 10px; font-size: var(--jk-text-caption, 11px); color: var(--ui-cpt-muted); }
.ui-cpt__legend { display: flex; gap: 8px; margin-top: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-cpt-muted); }
.ui-cpt__legend-item { display: inline-flex; align-items: center; gap: 4px; }
.ui-cpt__legend-dot { width: 8px; height: 8px; border-radius: 3px; }
@media (max-width: 520px) { .ui-cpt__grid { --ui-cpt-lane: 80px; } }
`;

interface DragState {
  spanId: string;
  mode: "resize" | "move";
  startX: number;
  startY: number;
  baseDur: number;
  baseLane: string;
  pxPerMs: number;
  laneTops: { id: string; top: number; bottom: number }[];
}

export function LongestPath({
  lanes,
  spans,
  step = 100,
  hint,
  onChange,
  labels,
  className,
}: LongestPathProps) {
  const words = { ...LABELS, ...labels };
  const fmtDur = words.time;
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [durOv, setDurOv] = useState<Record<string, number>>({});
  const [laneOv, setLaneOv] = useState<Record<string, string>>({});
  const [dragging, setDragging] = useState<string | null>(null);
  /** The scale from before a resize, held until release so the edge stays under the pointer */
  const [heldScale, setHeldScale] = useState<number | null>(null);

  const sch = useMemo(() => schedule(spans, durOv, laneOv), [spans, durOv, laneOv]);
  const baseSch = useMemo(() => schedule(spans, {}, {}), [spans]);
  const critical = useMemo(() => criticalIds(spans, sch, laneOv), [spans, sch, laneOv]);
  const ticks = niceTicks(sch.end);
  const endScale = heldScale ?? Math.max(sch.end, baseSch.end, 1);

  const hasEdits = spans.some(
    (s) => (durOv[s.id] ?? s.duration) !== s.duration || (laneOv[s.id] ?? s.lane) !== s.lane,
  );
  const delta = sch.end - baseSch.end;

  const told = useRef({ durOv, laneOv });
  useEffect(() => {
    if (told.current.durOv === durOv && told.current.laneOv === laneOv) return;
    told.current = { durOv, laneOv };
    const movedBy = new Map<string, string>();
    for (const s of spans) {
      const eff = laneOv[s.id];
      if (eff !== undefined && eff !== s.lane) movedBy.set(s.id, eff);
    }
    const effLanes = lanes.map((l) =>
      movedBy.size === 0
        ? l
        : { ...l, spans: spans.filter((s) => (laneOv[s.id] ?? s.lane) === l.id).map((s) => s.id) },
    );
    onChange?.({
      durations: { ...durOv },
      lanes: effLanes,
      end: sch.end,
      baseEnd: baseSch.end,
      critical,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sch.end, durOv, laneOv]);

  const onPointerDown = (e: PointerEvent<HTMLElement>, span: CriticalSpan, mode: "resize" | "move") => {
    e.preventDefault();
    e.stopPropagation();
    const grid = gridRef.current;
    if (grid === null) return;
    const trackW = grid.querySelector(".ui-cpt__track")?.getBoundingClientRect().width ?? 0;
    if (trackW === 0) return;
    const pxPerMs = trackW / endScale;
    const laneTops = Array.from(grid.querySelectorAll<HTMLElement>(".ui-cpt__track")).map((el, i) => {
      const r = el.getBoundingClientRect();
      return { id: lanes[i]?.id ?? "", top: r.top, bottom: r.bottom };
    });
    dragRef.current = {
      spanId: span.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      baseDur: durOv[span.id] ?? span.duration,
      baseLane: laneOv[span.id] ?? span.lane,
      pxPerMs,
      laneTops,
    };
    setDragging(span.id);
    if (mode === "resize") setHeldScale(endScale);
    const onMove = (ev: globalThis.PointerEvent) => {
      const d = dragRef.current;
      if (d === null) return;
      if (d.mode === "resize") {
        const dx = ev.clientX - d.startX;
        const next = Math.max(200, Math.round(d.baseDur + dx / d.pxPerMs));
        setDurOv((prev) => ({ ...prev, [d.spanId]: next }));
      } else {
        const y = ev.clientY;
        const hit = d.laneTops.find((l) => y >= l.top && y <= l.bottom);
        const laneId = hit?.id ?? d.baseLane;
        setLaneOv((prev) => ({ ...prev, [d.spanId]: laneId }));
      }
    };
    const onUp = () => {
      dragRef.current = null;
      setDragging(null);
      setHeldScale(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const onSpanKey = (e: KeyboardEvent<HTMLElement>, span: CriticalSpan) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const by = e.key === "ArrowRight" ? step : -step;
      setDurOv((prev) => ({ ...prev, [span.id]: Math.max(step, (prev[span.id] ?? span.duration) + by) }));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const at = lanes.findIndex((l) => l.id === (laneOv[span.id] ?? span.lane));
      const to = lanes[at + (e.key === "ArrowDown" ? 1 : -1)];
      if (to !== undefined) {
        refocus.current = span.id;
        setLaneOv((prev) => ({ ...prev, [span.id]: to.id }));
      }
    } else return;
    e.preventDefault();
  };
  const refocus = useRef<string | null>(null);
  useEffect(() => {
    if (refocus.current === null) return;
    const id = refocus.current;
    refocus.current = null;
    [...(gridRef.current?.querySelectorAll<HTMLElement>("[data-span]") ?? [])].find((el) => el.dataset.span === id)?.focus();
  }, [laneOv]);

  const reset = () => {
    setDurOv({});
    setLaneOv({});
  };

  return (
    <div className={cn("ui-cpt", className)} data-resizing={heldScale !== null || undefined} role="group" aria-label={words.title}>
      <style href="ui-cpt" precedence="default">{CPT_CSS}</style>
      <div className="ui-cpt__tray">
        <span className="ui-cpt__title">{words.title}</span>
        {hasEdits && (
          <button type="button" className="ui-cpt__reset" onClick={reset}>
            {words.reset}
          </button>
        )}
        <span className="ui-cpt__end">
          {hasEdits && delta !== 0 && (
            <span style={{ color: delta < 0 ? "var(--ui-cpt-green)" : "var(--ui-cpt-red)", marginRight: 8 }}>
              {delta < 0 ? `−${fmtDur(-delta)}` : `+${fmtDur(delta)}`}
            </span>
          )}
          {words.end(fmtDur(sch.end))}
        </span>
      </div>
      <div className="ui-cpt__grid" ref={gridRef}>
        <div className="ui-cpt__ticks">
          {ticks.map((t) => (
            <span key={t} className="ui-cpt__tick" style={{ left: `${(t / endScale) * 100}%` }} />
          ))}
          {ticks.map((t) => (
            <span key={`l${t}`} className="ui-cpt__tick-label" style={{ left: `${(t / endScale) * 100}%` }}>
              {fmtDur(t)}
            </span>
          ))}
        </div>
        {lanes.map((lane) => (
          <div key={lane.id} className="ui-cpt__lane">
            <div className="ui-cpt__lane-label">
              {lane.logo !== undefined ? (
                <span className="ui-cpt__lane-logo">{lane.logo}</span>
              ) : (
                <span className="ui-cpt__lane-logo" style={{ background: lane.color ?? "#64748b", borderRadius: 5 }} />
              )}
              <span style={{ minWidth: 0 }}>
                <span className="ui-cpt__lane-name">{lane.name}</span>
                {(lane.model ?? lane.person) !== undefined && <div className="ui-cpt__lane-model">{lane.model ?? lane.person}</div>}
              </span>
            </div>
            <div className="ui-cpt__track">
              {spans
                .filter((s) => (laneOv[s.id] ?? s.lane) === lane.id)
                .map((s) => {
                  const st = sch.starts[s.id] ?? 0;
                  const dur = durOv[s.id] ?? s.duration;
                  const isCrit = critical.has(s.id);
                  return (
                    <div
                      key={s.id}
                      className={cn(
                        "ui-cpt__span",
                        isCrit && "ui-cpt__span--crit",
                        !isCrit && "ui-cpt__span--slack",
                        s.failed && "ui-cpt__span--failed",
                        dragging === s.id && "ui-cpt__span--dragging",
                      )}
                      style={{
                        left: `${(st / endScale) * 100}%`,
                        width: `${Math.max(1.5, (dur / endScale) * 100)}%`,
                        ["--tone" as string]: s.failed ? "#f44712" : KIND_TINT[s.kind],
                      }}
                      title={`${s.name} · ${fmtDur(dur)}${s.detail !== undefined ? ` · ${s.detail}` : ""}`}
                      tabIndex={0}
                      data-span={s.id}
                      role="slider"
                      aria-label={`${s.name}, ${lane.name}`}
                      aria-valuemin={0}
                      aria-valuenow={dur}
                      aria-valuetext={fmtDur(dur)}
                      onKeyDown={(e) => onSpanKey(e, s)}
                      onPointerDown={(e) => {
                        if ((e.target as HTMLElement).closest(".ui-cpt__span-grip") !== null) return;
                        onPointerDown(e, s, "move");
                      }}
                    >
                      <span className="ui-cpt__span-in">
                        {s.logo !== undefined && <span className="ui-cpt__span-logo">{s.logo}</span>}
                        <span className="ui-cpt__span-name">{s.name}</span>
                      </span>
                      <span
                        className="ui-cpt__span-grip"
                        onPointerDown={(e) => onPointerDown(e, s, "resize")}
                      />
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
      {hint !== false && hint !== undefined && <div className="ui-cpt__hint">{hint}</div>}
      <div className="ui-cpt__legend">
        {(["llm", "tool", "agent"] as const).map((k) => (
          <span key={k} className="ui-cpt__legend-item">
            <span className="ui-cpt__legend-dot" style={{ background: KIND_TINT[k] }} />
            {words.kind[k]}
          </span>
        ))}
        <span className="ui-cpt__legend-item">
          <span className="ui-cpt__legend-dot" style={{ background: "var(--ui-cpt-border)" }} />
          {words.slack}
        </span>
      </div>
    </div>
  );
}
