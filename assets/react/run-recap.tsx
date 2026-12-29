"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RecapKind = "needs" | "failed" | "done";

export type RecapEvent = {
  id: string;
  at: Date | string | number;
  kind: RecapKind;
  title: string;
  detail?: string;
  logo?: ReactNode;
  /** For done events, e.g. 38 tickets. */
  count?: number;
  /** Label of the primary button, e.g. "Approve". */
  action?: string;
  /** Shown after the action settles, e.g. "Approved". */
  doneLabel?: string;
};

export type RecapAction = "primary" | "review";

export interface RunRecapProps {
  /** Everything that happened, any order. */
  events: RecapEvent[];
  /** When the person left; the chart runs from here. */
  since: Date | string | number;
  /** Now; defaults to render time. */
  until?: Date | string | number;
  /**
   * The main action or Review. A promise keeps the row busy until it
   * settles; a rejection puts the row back.
   */
  onAction?: (event: RecapEvent, action: RecapAction) => void | Promise<unknown>;
  /** Undo on an acted or done card. */
  onUndo?: (event: RecapEvent) => void;
  /** Redo after undo. */
  onRedo?: (event: RecapEvent) => void;
  /** Cards per lane at most. */
  limit?: number;
  /** Replay length in ms when the board opens; 0 shows everything at once. */
  replay?: number;
  title?: string;
  /** For the times and counts. */
  locale?: string;
  labels?: Partial<RunRecapLabels>;
  className?: string;
}

function toMs(v: Date | string | number): number {
  return v instanceof Date ? v.getTime() : new Date(v).getTime();
}

function fmtTime(ms: number, locale?: string, dated = false): string {
  return new Intl.DateTimeFormat(locale, {
    ...(dated && { month: "short", day: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

function fmtCount(n: number, locale?: string): string {
  return new Intl.NumberFormat(locale).format(n);
}

const LANES: RecapKind[] = ["needs", "failed", "done"];

/** Every text the component writes itself. */
export type RunRecapLabels = {
  needs: string;
  failed: string;
  done: string;
  review: string;
  retry: string;
  undo: string;
  undone: string;
  redo: string;
  error: string;
  empty: string;
  more: (count: number) => string;
  fewer: string;
};

const LABELS: RunRecapLabels = {
  needs: "Needs you",
  failed: "Failed",
  done: "Done",
  review: "Review",
  retry: "Retry",
  undo: "Undo",
  undone: "Undone",
  redo: "Redo",
  error: "Didn't go through",
  empty: "Nothing here",
  more: (count) => `${count} more`,
  fewer: "Show fewer",
};

const BARS = 48;
const BAR_RANK: Record<RecapKind, number> = { done: 0, needs: 1, failed: 2 };

const AGR_CSS = `
.ui-arcp, .ui-arcp * { box-sizing: border-box; }
:where(.ui-arcp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-arcp {
  width: 100%;
  --ui-arcp-surface: var(--jk-surface, #ffffff);
  --ui-arcp-border: var(--jk-line-strong, #e4e4e7);
  --ui-arcp-ink: var(--jk-ink, #18181b);
  --ui-arcp-muted: var(--jk-sub, #71717a);
  --ui-arcp-focus: var(--jk-focus, #2563eb);
  --ui-arcp-needs: var(--jk-warm-text, #8a5a00);
  --ui-arcp-needs-fill: var(--jk-yellow, #f9b000);
  --ui-arcp-green: var(--jk-green-text, #15803d);
  --ui-arcp-green-fill: var(--jk-green, #0abe3a);
  --ui-arcp-red: var(--jk-red-text, #c81e1e);
  --ui-arcp-red-fill: var(--jk-red, #f44712);
  --ui-arcp-primary: var(--jk-primary, #18181b);
  --ui-arcp-on-primary: var(--jk-on-primary, #ffffff);
  --ui-arcp-tray: var(--jk-fill, #f6f6f7);
  --ui-arcp-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-arcp {
  --ui-arcp-surface: var(--jk-surface, #18181b);
  --ui-arcp-border: var(--jk-line-strong, #3f3f46);
  --ui-arcp-ink: var(--jk-ink, #fafafa);
  --ui-arcp-muted: var(--jk-sub, #a1a1aa);
  --ui-arcp-focus: var(--jk-focus, #60a5fa);
  --ui-arcp-needs: var(--jk-warm-text, #d6a25b);
  --ui-arcp-needs-fill: var(--jk-yellow, #f9b000);
  --ui-arcp-green: var(--jk-green-text, #4ade80);
  --ui-arcp-green-fill: var(--jk-green, #0abe3a);
  --ui-arcp-red: var(--jk-red-text, #f87171);
  --ui-arcp-red-fill: var(--jk-red, #f44712);
  --ui-arcp-primary: var(--jk-primary, #fafafa);
  --ui-arcp-on-primary: var(--jk-on-primary, #18181b);
  --ui-arcp-tray: var(--jk-fill, #282829);
  --ui-arcp-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-arcp {
  border: 1px solid var(--ui-arcp-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-arcp-surface);
  color: var(--ui-arcp-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
}
.ui-arcp__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 8px 12px;
}
.ui-arcp__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-arcp__range { font-size: var(--jk-text-caption, 11px); color: var(--ui-arcp-muted); }
.ui-arcp__chart {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 36px;
  padding: 0 12px 7px;
}
.ui-arcp__bar {
  flex: 1;
  min-height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--ui-arcp-border);
  transition: height 240ms ease;
}
.ui-arcp__bar--needs { background: var(--ui-arcp-needs-fill); }
.ui-arcp__bar--failed { background: var(--ui-arcp-red-fill); }
.ui-arcp__bar--done { background: var(--ui-arcp-green-fill); opacity: 0.55; }
.ui-arcp__board {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
  gap: 8px;
  padding: 4px 12px 12px;
}
.ui-arcp__lane {
  border: 0;
  border-radius: var(--jk-radius, 10px);
  display: flex;
  flex-direction: column;
  overflow: hidden; background: var(--ui-arcp-tray);
}
.ui-arcp__lanehead {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 10px 2px;
  border-bottom: 0;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
}
.ui-arcp__lanecount {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  color: var(--ui-arcp-muted);
  border: 0;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 0 0;
}
.ui-arcp__lane--needs .ui-arcp__lanecount { color: var(--ui-arcp-needs); }
.ui-arcp__lane--failed .ui-arcp__lanecount { color: var(--ui-arcp-red);  }
.ui-arcp__cards {
  list-style: none;
  margin: 0;
  padding: 6px 7px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ui-arcp__card {
  border: 1px solid var(--ui-arcp-border);
  border-radius: var(--jk-radius-s, 8px);
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px; background: var(--ui-arcp-surface);
}
.ui-arcp__card--enter { animation: ui-arcp-in 240ms ease both; }
@keyframes ui-arcp-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
}
.ui-arcp__cardhead { display: flex; align-items: center; gap: 5px; }
.ui-arcp__logo { flex: none; display: inline-flex; width: 14px; height: 14px; }
.ui-arcp__ctitle {
  flex: 1;
  min-width: 0;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  overflow-wrap: anywhere;
}
.ui-arcp__count {
  flex: none;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-arcp-muted);
  font-variant-numeric: tabular-nums;
}
.ui-arcp__detail { font-size: var(--jk-text-caption, 11px); color: var(--ui-arcp-muted); }
.ui-arcp__foot { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 2px; }
.ui-arcp__error { flex-basis: 100%; font-size: var(--jk-text-caption, 11px); color: var(--ui-arcp-red); }
.ui-arcp__empty { padding: 4px 2px; font-size: var(--jk-text-caption, 11px); color: var(--ui-arcp-muted); }
.ui-arcp__time { font-size: var(--jk-text-caption, 11px); color: var(--ui-arcp-muted); }
.ui-arcp__acted {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-arcp-green);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ui-arcp .ui-arcp__btn {
  margin-left: auto;
  border: 1px solid var(--ui-arcp-border);
  background: none;
  border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px;
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  cursor: pointer;
  color: inherit;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ui-arcp .ui-arcp__btn:hover:not(:disabled) { border-color: var(--ui-arcp-muted); }
.ui-arcp .ui-arcp__btn:disabled { opacity: 0.55; cursor: default; }
.ui-arcp .ui-arcp__btn--primary { border-color: var(--ui-arcp-primary); font-weight: 600; background: var(--ui-arcp-primary); color: var(--ui-arcp-on-primary); }
.ui-arcp .ui-arcp__btn--retry {  color: var(--ui-arcp-red); }
.ui-arcp__spin {
  width: 9px;
  height: 9px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1.5px solid var(--ui-arcp-border);
  border-top-color: var(--ui-arcp-muted);
  animation: ui-arcp-spin 0.8s linear infinite;
}
@keyframes ui-arcp-spin { to { transform: rotate(360deg); } }
.ui-arcp .ui-arcp__mini {
  border: 0;
  background: none;
  padding: 2px 4px;
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-arcp-muted);
  cursor: pointer;
  border-radius: 4px;
}
.ui-arcp .ui-arcp__mini:hover:not(:disabled) { color: var(--ui-arcp-ink); }
.ui-arcp .ui-arcp__mini:disabled { opacity: 0.4; cursor: default; }
.ui-arcp .ui-arcp__more {
  align-self: flex-start;
  margin: 0 6px 6px;
  border: 0;
  border-radius: 4px;
  padding: 2px 4px;
  background: none;
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-arcp-muted);
  cursor: pointer;
}
.ui-arcp .ui-arcp__more:hover { color: var(--ui-arcp-ink); }
.ui-arcp .ui-arcp__btn:focus-visible, .ui-arcp .ui-arcp__mini:focus-visible, .ui-arcp .ui-arcp__more:focus-visible { outline: 2px solid var(--ui-arcp-focus); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .ui-arcp__bar { transition: none; }
  .ui-arcp__card--enter { animation: none; }
  .ui-arcp__spin { animation: none; }
}
`;

type CardState = "busy" | "acted" | "undone" | "error";

export function RunRecap({
  events,
  since,
  until,
  onAction,
  onUndo,
  onRedo,
  limit = 3,
  replay = 1800,
  title = "While you were away",
  locale,
  labels,
  className,
}: RunRecapProps) {
  const [mountedAt] = useState(() => Date.now());
  const from = toMs(since);
  const to = until !== undefined ? toMs(until) : mountedAt;
  const span = Math.max(1, to - from);

  const ordered = useMemo(
    () => [...events].sort((a, b) => toMs(a.at) - toMs(b.at)),
    [events],
  );

  const words = { ...LABELS, ...labels };
  const [revealed, setRevealed] = useState(replay > 0 ? 0 : Infinity);
  const total = useRef(ordered.length);
  useEffect(() => {
    total.current = ordered.length;
  }, [ordered.length]);
  useEffect(() => {
    if (replay <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(Infinity);
      return;
    }
    const start = Date.now();
    const t = window.setInterval(() => {
      const p = (Date.now() - start) / replay;
      setRevealed(p >= 1 ? Infinity : Math.ceil(p * total.current));
      if (p >= 1) window.clearInterval(t);
    }, 60);
    return () => window.clearInterval(t);
  }, [replay]);

  const [cards, setCards] = useState<Record<string, CardState | undefined>>({});
  const [openLanes, setOpenLanes] = useState<Partial<Record<RecapKind, boolean>>>({});
  const mark = (id: string, state?: CardState) => setCards((c) => ({ ...c, [id]: state }));

  const runAction = (ev: RecapEvent) => {
    if (onAction === undefined || cards[ev.id] === "busy") return;
    if (ev.kind === "needs" && ev.action === undefined) {
      onAction(ev, "review");
      return;
    }
    mark(ev.id, "busy");
    let out: void | Promise<unknown>;
    try {
      out = onAction(ev, "primary");
    } catch (error) {
      mark(ev.id, "error");
      throw error;
    }
    Promise.resolve(out).then(
      () => mark(ev.id, "acted"),
      () => mark(ev.id, "error"),
    );
  };

  const bars = useMemo(() => {
    const out: { h: number; kind: RecapKind | null }[] = Array.from({ length: BARS }, () => ({ h: 0, kind: null }));
    for (const ev of ordered) {
      const t = toMs(ev.at);
      const kind = cards[ev.id] === "acted" ? "done" : ev.kind;
      if (t < from || t > to) continue;
      const bar = out[Math.min(BARS - 1, Math.floor(((t - from) / span) * BARS))];
      bar.h += 1;
      if (bar.kind === null || BAR_RANK[kind] > BAR_RANK[bar.kind]) bar.kind = kind;
    }
    return out;
  }, [ordered, cards, from, to, span]);
  const maxBar = Math.max(1, ...bars.map((b) => b.h));
  const dated = new Date(from).toDateString() !== new Date(to).toDateString();
  const visible = ordered.slice(0, revealed);

  return (
    <div className={cn("ui-arcp", className)} role="group" aria-label={title}>
      <style href="ui-arcp" precedence="default">
        {AGR_CSS}
      </style>
      <div className="ui-arcp__head">
        <span className="ui-arcp__title">{title}</span>
        <span className="ui-arcp__range">
          {fmtTime(from, locale, dated)} – {fmtTime(to, locale, dated)}
        </span>
      </div>
      <div className="ui-arcp__chart" aria-hidden>
        {bars.map((b, i) => (
          <span
            key={i}
            className={cn("ui-arcp__bar", b.kind !== null && `ui-arcp__bar--${b.kind}`)}
            style={{ height: `${(b.h / maxBar) * 100}%` }}
          />
        ))}
      </div>
      <div className="ui-arcp__board">
        {LANES.map((kind) => {
          const laneEvents = visible.filter((e) => e.kind === kind);
          const all = openLanes[kind] === true;
          const shown = all ? laneEvents : laneEvents.slice(0, limit);
          return (
            <div key={kind} className={cn("ui-arcp__lane", `ui-arcp__lane--${kind}`)}>
              <div className="ui-arcp__lanehead">
                {words[kind]}
                <span className="ui-arcp__lanecount">{laneEvents.filter((e) => cards[e.id] !== "acted").length}</span>
              </div>
              <ul className="ui-arcp__cards">
                {laneEvents.length === 0 && <li className="ui-arcp__empty">{words.empty}</li>}
                {shown.map((ev) => {
                  const state = cards[ev.id];
                  const busy = state === "busy";
                  const acted = state === "acted";
                  const undone = state === "undone";
                  return (
                    <li key={ev.id} className={cn("ui-arcp__card", replay > 0 && "ui-arcp__card--enter")}>
                      <div className="ui-arcp__cardhead">
                        {ev.logo !== undefined && <span className="ui-arcp__logo">{ev.logo}</span>}
                        <span className="ui-arcp__ctitle">{ev.title}</span>
                        {ev.count !== undefined && <span className="ui-arcp__count">{fmtCount(ev.count, locale)}</span>}
                      </div>
                      {ev.detail !== undefined && <span className="ui-arcp__detail">{ev.detail}</span>}
                      <div className="ui-arcp__foot" aria-live="polite">
                        <span className="ui-arcp__time">{fmtTime(toMs(ev.at), locale, dated)}</span>
                        {acted && <span className="ui-arcp__acted">✓ {ev.doneLabel ?? ev.action ?? words.done}</span>}
                        {undone && <span className="ui-arcp__time">{words.undone}</span>}
                        {onUndo !== undefined && (acted || (ev.kind === "done" && !undone)) && (
                          <button
                            type="button"
                            className="ui-arcp__mini"
                            onClick={() => {
                              onUndo(ev);
                              mark(ev.id, "undone");
                            }}
                          >
                            {words.undo}
                          </button>
                        )}
                        {undone && onRedo !== undefined && (
                          <button
                            type="button"
                            className="ui-arcp__mini"
                            onClick={() => {
                              onRedo(ev);
                              mark(ev.id, ev.kind === "done" ? undefined : "acted");
                            }}
                          >
                            {words.redo}
                          </button>
                        )}
                        {ev.kind !== "done" && onAction !== undefined && !acted && !(undone && onRedo !== undefined) && (
                          <button
                            type="button"
                            className={cn("ui-arcp__btn", ev.kind === "failed" ? "ui-arcp__btn--retry" : "ui-arcp__btn--primary")}
                            disabled={busy}
                            onClick={() => runAction(ev)}
                          >
                            {busy && <span className="ui-arcp__spin" />}
                            {ev.action ?? (ev.kind === "failed" ? words.retry : words.review)}
                          </button>
                        )}
                        {state === "error" && <span className="ui-arcp__error">{words.error}</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {laneEvents.length > limit && (
                <button type="button" className="ui-arcp__more" aria-expanded={all} onClick={() => setOpenLanes((o) => ({ ...o, [kind]: !all }))}>
                  {all ? words.fewer : words.more(laneEvents.length - limit)}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
