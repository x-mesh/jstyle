"use client";

import { useMemo, useRef, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowUpRight = (props: IconProps) => <Icon {...props}><path d="M7 7h10v10" /><path d="M7 17 17 7" /></Icon>;
const CalendarDays = (props: IconProps) => <Icon {...props}><path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M8 13h.01" /><path d="M12 13h.01" /><path d="M16 13h.01" /><path d="M8 17h.01" /><path d="M12 17h.01" /><path d="M16 17h.01" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RunHoursProps {
  /** The ruler, in minutes from midnight — e.g. [510, 690] for 08:30 to 11:30. */
  range: [number, number];
  /** The window, in minutes from midnight; kept inside the ruler and at least two steps long. */
  start: number;
  end: number;
  /** Now, in minutes — a thin line; before the window it says when it starts, inside it the part behind now is strong. */
  now?: number;
  /** Makes the window movable — drag it, drag its grips, or use the arrow keys. */
  onChange?: (start: number, end: number) => void;
  /** What the window snaps to, in minutes. */
  step?: number;
  /** The agent that runs in it — its pixel mark and name sit in the window. */
  agent?: { id: string; name: string };
  /** What runs — under the ruler, with the window's length. */
  label?: string;
  /** Heading on the frame. */
  title?: string;
  /** A small mark before the title — defaults to a calendar, in red. */
  icon?: ReactNode;
  /** Label on the top-right button; it shows when onAction is given. */
  actionLabel?: string;
  onAction?: () => void;
  labels?: Partial<RunHoursLabels>;
  className?: string;
}

function rwHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rwPixelRows(seed: string): boolean[] {
  let h = rwHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

function rwClock(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

function rwLen(mins: number): string {
  const total = Math.max(0, Math.round(mins));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

const RNW_CSS = `
.ui-rw, .ui-rw * { box-sizing: border-box; }
:where(.ui-rw :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rw {
  width: 100%;
  --ui-rw-surface: var(--jk-surface, #ffffff);
  --ui-rw-border: var(--jk-line-strong, #e4e4e7);
  --ui-rw-ink: var(--jk-ink, #18181b);
  --ui-rw-muted: var(--jk-sub, #71717a);
  --ui-rw-focus: var(--jk-focus, #2563eb);
  --ui-rw-red: var(--jk-red-text, #c81e1e);
  --ui-rw-primary: var(--jk-primary, #18181b);
  --ui-rw-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rw-blue: var(--jk-blue, #1a6cbd);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rw {
  --ui-rw-surface: var(--jk-surface, #18181b);
  --ui-rw-border: var(--jk-line-strong, #3f3f46);
  --ui-rw-ink: var(--jk-ink, #fafafa);
  --ui-rw-muted: var(--jk-sub, #a1a1aa);
  --ui-rw-focus: var(--jk-focus, #60a5fa);
  --ui-rw-red: var(--jk-red-text, #f87171);
  --ui-rw-primary: var(--jk-primary, #fafafa);
  --ui-rw-on-primary: var(--jk-on-primary, #18181b);
  --ui-rw-blue: var(--jk-blue, #5eabff);
}
.ui-rw { position: relative; border: 1px solid var(--ui-rw-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-rw-surface); color: var(--ui-rw-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);  }
.ui-rw__head { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-bottom: 1px solid var(--ui-rw-border); }
.ui-rw__icon { display: inline-flex; color: var(--ui-rw-red); }
.ui-rw__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rw .ui-rw__act { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rw-border); background: var(--ui-rw-surface); color: var(--ui-rw-ink); cursor: pointer; }
.ui-rw .ui-rw__act:hover { border-color: var(--ui-rw-primary); }
.ui-rw .ui-rw__act:focus-visible { outline: 2px solid var(--ui-rw-focus); outline-offset: 1px; }
.ui-rw__ruler { position: relative; height: 30px; margin: 12px 22px 0; }
.ui-rw__tick { position: absolute; top: 0; height: 100%; }
.ui-rw__tick::before { content: ""; position: absolute; left: 0; top: 29px; width: 1px; height: 5px; background: var(--ui-rw-border); }
.ui-rw__tick span { position: absolute; top: 0; left: 0; transform: translateX(-50%); font-size: var(--jk-text-caption, 11px); color: var(--ui-rw-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-rw__band { position: relative; height: 28px; margin: 2px 22px 0; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-rw-muted) 10%, transparent); }
.ui-rw__win { position: absolute; top: 0; bottom: 0; border-radius: var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-rw-blue) 14%, var(--ui-rw-surface)); border: 1px solid color-mix(in srgb, var(--ui-rw-blue) 40%, var(--ui-rw-surface)); touch-action: none; cursor: grab; }
.ui-rw__win:active { cursor: grabbing; }
.ui-rw__win--fixed { cursor: default; touch-action: auto; }
.ui-rw__who { position: absolute; inset: 0 8px; display: flex; align-items: center; gap: 4px; overflow: hidden; }
.ui-rw__win:focus-visible { outline: 2px solid var(--ui-rw-focus); outline-offset: 1px; }
.ui-rw__past { position: absolute; top: 0; bottom: 0; left: 0; border-radius: var(--jk-radius-xs, 6px) 0 0 var(--jk-radius-xs, 6px); background: color-mix(in srgb, var(--ui-rw-ink) 18%, transparent); }
.ui-rw__grip { position: absolute; top: 50%; width: 12px; height: 20px; transform: translate(-50%, -50%); display: grid; place-items: center; cursor: ew-resize; touch-action: none; }
.ui-rw__grip::before { content: ""; width: 3px; height: 12px; border-radius: 2px; background: var(--ui-rw-muted); }
.ui-rw__grip:hover::before { background: var(--ui-rw-ink); }
.ui-rw__grip--s { left: 0; }
.ui-rw__grip--e { left: 100%; }
.ui-rw__mark { flex: none; display: grid; grid-template-columns: repeat(5, 1fr); gap: 1px; width: 16px; height: 16px; padding: 2px; border-radius: 4px; background: var(--ui-rw-surface); border: 1px solid var(--ui-rw-border); }
.ui-rw__mark i { border-radius: .5px; background: color-mix(in srgb, var(--ui-rw-muted) 16%, transparent); }
.ui-rw__mark i.i--on { background: var(--ui-rw-ink); }
.ui-rw__agent { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: var(--jk-text-caption, 11px); font-weight: 600; white-space: nowrap; }
.ui-rw__now { position: absolute; top: -6px; bottom: -6px; width: 0; border-left: 1.5px solid var(--ui-rw-red); pointer-events: none; }
.ui-rw__now span { position: absolute; top: -13px; left: 50%; transform: translateX(-50%); font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-rw-red); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-rw__foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px 8px; }
.ui-rw__label { font-size: var(--jk-text-small, 12.5px); color: var(--ui-rw-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rw__when { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rw-muted); white-space: nowrap; }
.ui-rw__len { font-size: var(--jk-text-caption, 11px); font-weight: 600; font-variant-numeric: tabular-nums; padding: 2px 7px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-rw-border); white-space: nowrap; }
`;

const RW_MIN_LEN_STEPS = 2;

/** Every text the component writes itself. */
export type RunHoursLabels = {
  title: string;
  run: string;
  open: string;
  window: (name: string) => string;
  range: (from: string, to: string) => string;
  length: (minutes: number) => string;
  startsIn: (minutes: number) => string;
  left: (minutes: number) => string;
  over: string;
};

const LABELS: RunHoursLabels = {
  title: "Run window",
  run: "Run",
  open: "Open",
  window: (name) => `${name} window`,
  range: (from, to) => `${from} to ${to}`,
  length: (minutes) => rwLen(minutes),
  startsIn: (minutes) => `Starts in ${rwLen(minutes)}`,
  left: (minutes) => `${rwLen(minutes)} left`,
  over: "Window over",
};

export function RunHours({
  range,
  start,
  end,
  now,
  onChange,
  step = 5,
  agent,
  label,
  title,
  icon,
  actionLabel,
  onAction,
  labels,
  className,
}: RunHoursProps) {
  const words = { ...LABELS, ...labels };
  const name = label ?? words.run;
  const bandRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: "move" | "s" | "e";
    x0: number;
    start0: number;
    end0: number;
  } | null>(null);

  const [lo, hi] = [Math.min(range[0], range[1]), Math.max(range[0], range[1])];
  const span = Math.max(1, hi - lo);
  const minLen = step * RW_MIN_LEN_STEPS;

  const clampPair = (s: number, e: number): [number, number] => {
    let a = Math.round(s / step) * step;
    let b = Math.round(e / step) * step;
    if (b - a < minLen) b = a + minLen;
    if (a < lo) {
      a = lo;
      if (b - a < minLen) b = a + minLen;
    }
    if (b > hi) {
      b = hi;
      if (b - a < minLen) a = b - minLen;
    }
    return [a, b];
  };

  const commit = (s: number, e: number) => {
    const [a, b] = clampPair(s, e);
    if (a !== start || b !== end) onChange?.(a, b);
  };

  const shift = (s: number, e: number) => {
    const back = s < lo ? lo - s : Math.min(0, hi - e);
    commit(s + back, e + back);
  };

  const pxToMin = (dx: number) => {
    const w = bandRef.current?.getBoundingClientRect().width ?? 1;
    return (dx / w) * span;
  };

  const onPointerDown =
    (mode: "move" | "s" | "e") =>
    (ev: RPointerEvent<HTMLElement>) => {
      if (!onChange) return;
      ev.preventDefault();
      ev.stopPropagation();
      (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
      dragRef.current = { mode, x0: ev.clientX, start0: start, end0: end };
    };
  const onPointerMove = (ev: RPointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dm = pxToMin(ev.clientX - d.x0);
    if (d.mode === "move") shift(d.start0 + dm, d.end0 + dm);
    else if (d.mode === "s") commit(d.start0 + dm, d.end0);
    else commit(d.start0, d.end0 + dm);
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const onKeyDown = (ev: RKeyboardEvent<HTMLElement>) => {
    if (!onChange) return;
    const big = ev.shiftKey ? 2 : 1;
    if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      shift(start - step * big, end - step * big);
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      shift(start + step * big, end + step * big);
    } else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      ev.preventDefault();
      const d = (ev.key === "ArrowUp" ? 1 : -1) * step * big;
      commit(start, end + d);
    }
  };

  const spanMin = hi - lo;
  const rawTick = spanMin / 5;
  const tickStep =
    rawTick >= 120 ? 120 : rawTick >= 60 ? 60 : rawTick >= 30 ? 30 : 15;
  const ticks: number[] = [];
  for (let m = Math.ceil(lo / tickStep) * tickStep; m <= hi; m += tickStep) {
    ticks.push(m);
  }

  const pos = (m: number) => `${((m - lo) / span) * 100}%`;
  const at = (m: number) => ((Math.min(hi, Math.max(lo, m)) - lo) / span) * 100;
  const winLeft = at(start);
  const winWidth = at(Math.max(end, start)) - winLeft;
  const nowPct =
    now != null && now >= lo && now <= hi ? ((now - lo) / span) * 100 : null;
  const pastPct =
    now != null && nowPct != null && now >= start && now <= end
      ? ((now - start) / Math.max(1, end - start)) * 100
      : null;
  const when = now == null ? null : now < start ? words.startsIn(start - now) : now < end ? words.left(end - now) : words.over;
  const pixels = useMemo(
    () => rwPixelRows(agent?.id ?? "run-hours"),
    [agent?.id],
  );

  return (
    <div className={cn("ui-rw", className)}>
      <style href="ui-rw" precedence="default">{RNW_CSS}</style>
      <div className="ui-rw__head">
        <span className="ui-rw__icon">{icon ?? <CalendarDays size={13} />}</span>
        <span className="ui-rw__title">{title ?? words.title}</span>
        {onAction && (
          <button type="button" className="ui-rw__act" onClick={onAction}>
            {actionLabel ?? words.open} <ArrowUpRight size={11} />
          </button>
        )}
      </div>
      <div className="ui-rw__ruler">
        {ticks.map((m) => (
          <span key={m} className="ui-rw__tick" style={{ left: pos(m) }}>
            <span>{rwClock(m)}</span>
          </span>
        ))}
      </div>
      <div className="ui-rw__band" ref={bandRef}>
        <div
          className={cn("ui-rw__win", !onChange && "ui-rw__win--fixed")}
          style={{ left: `${winLeft}%`, width: `${winWidth}%` }}
          onPointerDown={onPointerDown("move")}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onChange ? onKeyDown : undefined}
          tabIndex={onChange ? 0 : undefined}
          role={onChange ? "slider" : undefined}
          aria-label={onChange ? words.window(name) : undefined}
          aria-valuetext={onChange ? words.range(rwClock(start), rwClock(end)) : undefined}
          aria-valuemin={onChange ? lo : undefined}
          aria-valuemax={onChange ? hi : undefined}
          aria-valuenow={onChange ? start : undefined}
        >
          {pastPct != null && (
            <span className="ui-rw__past" style={{ width: `${pastPct}%` }} />
          )}
          {agent && (
            <span className="ui-rw__who">
              <span className="ui-rw__mark" aria-hidden>
                {pixels.map((on, i) => (
                  <i key={i} className={cn(on && "i--on")} />
                ))}
              </span>
              <span className="ui-rw__agent">{agent.name}</span>
            </span>
          )}
          {onChange && (
            <>
              <span
                className="ui-rw__grip ui-rw__grip--s"
                onPointerDown={onPointerDown("s")}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
              <span
                className="ui-rw__grip ui-rw__grip--e"
                onPointerDown={onPointerDown("e")}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
            </>
          )}
        </div>
        {nowPct != null && now != null && (
          <span className="ui-rw__now" style={{ left: `${nowPct}%` }}>
            <span>{rwClock(now)}</span>
          </span>
        )}
      </div>
      <div className="ui-rw__foot">
        <span className="ui-rw__label">{name}</span>
        {when !== null && <span className="ui-rw__when">{when}</span>}
        <span className="ui-rw__len">{words.length(end - start)}</span>
      </div>
    </div>
  );
}
