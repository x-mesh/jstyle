"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ActivityAgent = { id: string; name: string; color?: string; person?: boolean };

export type ActivityChip = { label: string; icon?: ReactNode; href?: string };

export type ActivityKind =
  | "read"
  | "edit"
  | "tool"
  | "message"
  | "test"
  | "ask"
  | "done"
  | "error";

export type ActivityStatus = "running" | "done" | "failed";

export type ActivityEntry = {
  id: string;
  kind: ActivityKind;
  agent?: string;
  action: ReactNode;
  chip?: ActivityChip;
  after?: string;
  quote?: ReactNode;
  badge?: ReactNode;
  status?: ActivityStatus;
  answer?: "approved" | "denied";
  at?: number;
  group?: string;
  /** Sub-agent lane this entry belongs to; leave out for the main run. */
  thread?: string;
  /** Main entry whose merge closes the listed threads. */
  merges?: string[];
};

export type ActivityLogLabels = {
  approve: string;
  notNow: string;
  approved: string;
  replay: string;
  entries: string;
  count: (shown: number) => string;
};

const LABELS: ActivityLogLabels = {
  approve: "Approve",
  notNow: "Not now",
  approved: "Approved",
  replay: "Replay",
  entries: "Activity entries",
  count: (shown) => `${shown} ${shown === 1 ? "event" : "events"}`,
};

const DEFAULT_TIME = (at: Date) =>
  at.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** 3×3 pixel marks, row by row; agents take them in list order so neighbours never look alike */
const PIXEL_MARKS = [
  { cells: "111010101", color: "#4a80e8" },
  { cells: "101111000", color: "#8f5ae8" },
  { cells: "101101111", color: "#e0508c" },
  { cells: "010111010", color: "#0d9488" },
  { cells: "110011110", color: "#d97706" },
  { cells: "101010101", color: "#16a34a" },
];

const LANE_GAP = 14;
const LANE_LEFT = 5;
const CURVE = 18;
/** Longest a line takes to reach the next dot, in ms */
const DRAW = 480;
const laneX = (lane: number) => LANE_LEFT + lane * LANE_GAP;

type Mark = { agent: ActivityAgent; index: number };

function AgentMark({ agent, index }: Mark) {
  if (agent.person)
    return (
      <span className="ui-aal__person" style={agent.color ? { background: agent.color } : undefined} aria-hidden="true">
        {agent.name[0]?.toUpperCase()}
      </span>
    );
  const { cells, color } = PIXEL_MARKS[index % PIXEL_MARKS.length];
  return (
    <svg className="ui-aal__mark" width="14" height="14" viewBox="0 0 14 14" fill={agent.color ?? color} aria-hidden="true">
      {[...cells].map((on, i) =>
        on === "1" ? <rect key={i} x={1 + (i % 3) * 4.5} y={1 + Math.floor(i / 3) * 4.5} width="3" height="3" rx="0.4" /> : null
      )}
    </svg>
  );
}

function Chip({ chip }: { chip: ActivityChip }) {
  const inner = (
    <>
      {chip.icon ? <span className="ui-aal__chip-icon" aria-hidden="true">{chip.icon}</span> : null}
      <span className="ui-aal__chip-label">{chip.label}</span>
    </>
  );
  if (chip.href)
    return (
      <a className="ui-aal__chip" href={chip.href} target="_blank" rel="noreferrer">
        {inner}
      </a>
    );
  return <span className="ui-aal__chip">{inner}</span>;
}

function withMentions(text: string) {
  return text
    .split(/((?<!\S)@[\w-]+)/)
    .map((part, i) => (i % 2 ? <span key={i} className="ui-aal__mention">{part}</span> : part));
}

/** One run of a lane: its own rows, plus the main rows where it leaves (`fork`) and rejoins (`merge`) */
type Span = { lane: number; rows: number[]; fork?: number; merge?: number };

const spanFrom = (span: Span) => span.fork ?? span.rows[0];
const spanTo = (span: Span) => span.merge ?? span.rows[span.rows.length - 1];

/** Rows the line connects, in order; each pair of neighbours is one stroke */
const stopsOf = ({ fork, rows, merge }: Span) => [
  ...(fork === undefined ? [] : [fork]),
  ...rows,
  ...(merge === undefined ? [] : [merge]),
];

function layoutLanes(entries: ActivityEntry[]) {
  const spans: Span[] = [];
  const spanOf: Span[] = [];
  const open = new Map<string, Span>();
  let main: Span | undefined;

  entries.forEach((entry, row) => {
    if (entry.thread) {
      let span = open.get(entry.thread);
      if (!span) {
        span = { lane: 0, rows: [], fork: main?.rows[main.rows.length - 1] };
        open.set(entry.thread, span);
        spans.push(span);
      }
      span.rows.push(row);
      spanOf[row] = span;
      return;
    }
    main ??= { lane: 0, rows: [] };
    main.rows.push(row);
    spanOf[row] = main;
    for (const thread of entry.merges ?? []) {
      const span = open.get(thread);
      if (span) span.merge = row;
      open.delete(thread);
    }
  });

  const placed: Span[] = [];
  for (const span of spans) {
    let lane = 1;
    while (placed.some((p) => p.lane === lane && spanTo(p) > spanFrom(span) && spanFrom(p) < spanTo(span))) lane += 1;
    span.lane = lane;
    placed.push(span);
  }
  const all = main ? [main, ...spans] : spans;
  return { all, spanOf, lanes: Math.max(1, ...all.map((span) => span.lane + 1)) };
}

/** When a piece of a stroke draws, as shares of the stroke's whole duration */
const drawAt = (from: number, share: number, easing: string): CSSProperties => ({
  animationDelay: `calc(var(--ui-aal-draw) * ${from.toFixed(4)})`,
  animationDuration: `calc(var(--ui-aal-draw) * ${share.toFixed(4)})`,
  animationTimingFunction: easing,
});

function Strokes({ row, span, shown }: { row: number; span: Span; shown: number }) {
  const stops = stopsOf(span).filter((stop) => stop < shown);
  const x = laneX(span.lane);
  const at = stops.indexOf(row);

  if (at < 0) {
    const next = stops.findIndex((stop) => stop > row);
    if (next < 1) return null;
    const share = 1 / (stops[next] - stops[next - 1] + 1);
    return <span className="ui-aal__seg" style={{ left: x, top: 0, bottom: 0, ...drawAt((row - stops[next - 1]) * share, share, "linear") }} />;
  }

  const width = x - LANE_LEFT;
  const curve = (d: string, top: string, timing: CSSProperties) => (
    <svg className="ui-aal__curve" style={{ left: LANE_LEFT - 1, top }} width={width + 2} height={CURVE}>
      <path d={d} pathLength={1} style={timing} />
    </svg>
  );
  const inShare = at > 0 ? 1 / (row - stops[at - 1] + 1) : 0;
  const outShare = at < stops.length - 1 ? 1 / (stops[at + 1] - row + 1) : 0;
  const half = inShare / 2;

  return (
    <>
      {inShare && row === span.merge ? (
        <span key="in">
          <span className="ui-aal__seg" style={{ left: x, top: 0, height: `calc(var(--y) - ${CURVE + 6}px)`, ...drawAt(1 - inShare, half, "linear") }} />
          {curve(
            `M${width + 1} 0C${width + 1} ${CURVE * 0.7} 1 ${CURVE * 0.4} 1 ${CURVE}`,
            `calc(var(--y) - ${CURVE + 6}px)`,
            drawAt(1 - half, half, "ease-out")
          )}
        </span>
      ) : inShare ? (
        <span key="in" className="ui-aal__seg" style={{ left: x, top: 0, height: "var(--y)", ...drawAt(1 - inShare, inShare, "ease-out") }} />
      ) : null}
      {outShare && row === span.fork ? (
        <span key="out">
          {curve(
            `M1 0C1 ${CURVE * 0.6} ${width + 1} ${CURVE * 0.3} ${width + 1} ${CURVE}`,
            "calc(var(--y) + 6px)",
            drawAt(0, outShare / 2, "ease-in")
          )}
          <span className="ui-aal__seg" style={{ left: x, top: `calc(var(--y) + ${CURVE + 6}px)`, bottom: 0, ...drawAt(outShare / 2, outShare / 2, "linear") }} />
        </span>
      ) : outShare ? (
        <span key="out" className="ui-aal__seg" style={{ left: x, top: "var(--y)", bottom: 0, ...drawAt(0, outShare, "ease-in") }} />
      ) : null}
    </>
  );
}

function Rail({ row, spans, own, shown }: { row: number; spans: Span[]; own: Span; shown: number }) {
  return (
    <span className="ui-aal__rail" aria-hidden="true">
      {spans.map((span, i) => (
        <Strokes key={i} row={row} span={span} shown={shown} />
      ))}
      <span className="ui-aal__dot" style={{ left: laneX(own.lane) }} />
    </span>
  );
}

export type RunHistoryProps = {
  /** Agents that entries can name; a `person` renders as a round initial. */
  agents?: ActivityAgent[];
  /** The run's entries in order; `group` starts a new heading. */
  entries: ActivityEntry[];
  /** Heading of the card. */
  title?: ReactNode;
  /** What the run is about, next to the title. */
  subtitle?: ReactNode;
  /** Scrolls the entries past this height; the edges fade while there is more. */
  maxHeight?: number;
  /**
   * Plays the entries in one by one, this many ms apart, while the card is on screen.
   * With `maxHeight` the card holds that height during play. Reduced motion shows everything at once.
   */
  replay?: number;
  /** Formats the time of an entry; defaults to hour:minute in the locale. */
  formatTime?: (at: Date) => string;
  /** Called when Approve or Not now is pressed on a pending ask. */
  onAnswer?: (entry: ActivityEntry, answer: "approved" | "denied") => void;
  /** Replaces the built-in English text. */
  labels?: Partial<ActivityLogLabels>;
  className?: string;
};

export function RunHistory({
  agents,
  entries,
  title = "Activity",
  subtitle,
  maxHeight,
  replay = 0,
  formatTime = DEFAULT_TIME,
  onAnswer,
  labels,
  className,
}: RunHistoryProps) {
  const text = { ...LABELS, ...labels };
  const replays = replay > 0;
  const [answers, setAnswers] = useState<ReadonlyMap<string, "approved" | "denied">>(new Map());
  const [more, setMore] = useState({ above: false, below: false });
  const [played, setPlayed] = useState(entries.length);
  const [onScreen, setOnScreen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const lastTop = useRef(0);
  const shown = replays ? Math.min(played, entries.length) : entries.length;
  const visible = entries.slice(0, shown);
  const marks = new Map(agents?.map((agent, index) => [agent.id, { agent, index }] as const));
  const { all, spanOf, lanes } = layoutLanes(entries);

  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    const above = el.scrollTop > 1;
    const below = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    setMore((prev) => (prev.above === above && prev.below === below ? prev : { above, below }));
  };

  useEffect(() => {
    const el = scroller.current;
    if (!el || maxHeight === undefined) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [maxHeight]);

  useEffect(() => {
    if (!replays || !root.current) return;
    const observer = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "-15% 0px" });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [replays]);

  useEffect(() => {
    if (!replays || !onScreen || shown >= entries.length) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPlayed(still ? entries.length : shown + 1), still ? 0 : shown === 0 ? 200 : replay);
    return () => clearTimeout(timer);
  }, [replays, replay, onScreen, shown, entries.length]);

  useEffect(() => {
    const el = scroller.current;
    if (!replays || !el || !follow.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [replays, shown]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) follow.current = true;
    else if (el.scrollTop < lastTop.current) follow.current = false;
    lastTop.current = el.scrollTop;
    measure();
  };

  const restart = () => {
    follow.current = true;
    setPlayed(0);
  };

  const answer = (entry: ActivityEntry, value: "approved" | "denied") => {
    onAnswer?.(entry, value);
    setAnswers((prev) => new Map(prev).set(entry.id, value));
  };

  return (
    <div
      ref={root}
      className={cn("ui-aal", className)}
      data-replay={replays || undefined}
      style={{ "--ui-aal-gutter": `${laneX(lanes - 1) + 19}px`, "--ui-aal-draw": `${Math.min(DRAW, replay * 0.6)}ms` } as CSSProperties}
    >
      <style href="ui-agent-activity-log" precedence="default">{css}</style>
      <div className="ui-aal__head">
        <span className="ui-aal__title">{title}</span>
        {subtitle ? <span className="ui-aal__subtitle">{subtitle}</span> : null}
        <span className="ui-aal__count">
          {text.count(shown)}
        </span>
        {replays ? (
          <button type="button" className="ui-aal__replay" aria-label={text.replay} onClick={restart}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8" />
            </svg>
          </button>
        ) : null}
      </div>
      <div
        ref={scroller}
        className="ui-aal__scroll"
        style={maxHeight !== undefined ? { maxHeight, overflowY: "auto" } : undefined}
        data-above={more.above || undefined}
        data-below={more.below || undefined}
        onScroll={onScroll}
        {...(more.above || more.below ? { tabIndex: 0, role: "region", "aria-label": text.entries } : {})}
      >
        <ul className="ui-aal__list">
          {visible.map((entry, row) => {
            const mark = entry.agent ? marks.get(entry.agent) : undefined;
            const heading = entry.group && entry.group !== entries.slice(0, row).findLast((e) => e.group)?.group ? entry.group : null;
            const failed = entry.status === "failed" || entry.kind === "error";
            const given = entry.answer ?? answers.get(entry.id);
            return (
              <li
                key={entry.id}
                className="ui-aal__entry"
                data-joined={spanFrom(spanOf[row]) < row || undefined}
                data-heading={heading ? "true" : undefined}
                data-fork={all.some((span) => span.fork === row) || undefined}
                data-merge={all.some((span) => span.merge === row) || undefined}
                data-state={failed ? "failed" : entry.status === "running" ? "running" : row === shown - 1 ? "latest" : undefined}
              >
                <Rail row={row} spans={all} own={spanOf[row]} shown={shown} />
                {heading ? <p className="ui-aal__group">{heading}</p> : null}
                <div className="ui-aal__row">
                  <div className="ui-aal__body">
                    <p className="ui-aal__line">
                      {mark ? (
                        <>
                          <AgentMark {...mark} />
                          <span className="ui-aal__who">{mark.agent.name}</span>{" "}
                        </>
                      ) : null}
                      {entry.action}
                      {entry.chip ? <> <Chip chip={entry.chip} /></> : null}
                      {entry.after ? <> <span className="ui-aal__after">{entry.after}</span></> : null}
                      {entry.badge ? <> <span className="ui-aal__badge">{entry.badge}</span></> : null}
                      {given ? (
                        <> <span className="ui-aal__badge" data-answer={given}>{given === "approved" ? text.approved : text.notNow}</span></>
                      ) : null}
                    </p>
                    {entry.quote ? (
                      <blockquote className="ui-aal__quote">
                        {typeof entry.quote === "string" ? withMentions(entry.quote) : entry.quote}
                      </blockquote>
                    ) : null}
                    {entry.kind === "ask" && !given && onAnswer ? (
                      <div className="ui-aal__ask">
                        <button type="button" className="ui-aal__notnow" onClick={() => answer(entry, "denied")}>
                          {text.notNow}
                        </button>
                        <button type="button" className="ui-aal__approve" onClick={() => answer(entry, "approved")}>
                          {text.approve}
                        </button>
                      </div>
                    ) : null}
                  </div>
                  {entry.at !== undefined ? (
                    <time className="ui-aal__time" dateTime={new Date(entry.at).toISOString()}>
                      {formatTime(new Date(entry.at))}
                    </time>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const css = `
.ui-aal, .ui-aal * { box-sizing: border-box; }
.ui-aal {
  --ui-aal-bg: var(--jk-surface, #fff);
  --ui-aal-ink: var(--jk-ink, #1a1a1a);
  --ui-aal-text: var(--jk-sub, #61666a);
  --ui-aal-muted: var(--jk-sub, #61666a);
  --ui-aal-border: var(--jk-line-strong, #dfe1e3);
  --ui-aal-line: var(--jk-line, #ececed);
  --ui-aal-fill: var(--jk-fill, #f6f6f7);
  --ui-aal-fill-hover: var(--jk-fill-2, #efeff0);
  --ui-aal-accent: var(--jk-primary-text, #0a7d17);
  --ui-aal-focus: var(--jk-focus, #0a7d17);
  --ui-aal-rail: var(--jk-primary, #0abe3a);
  --ui-aal-failed: var(--jk-red, #f44712);
  --ui-aal-ok: var(--jk-green-text, #0a7d17);
  --ui-aal-ok-tint: var(--jk-green-tint, #e6f8e8);
  --ui-aal-primary: var(--jk-primary, #0abe3a);
  --ui-aal-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-aal-on-primary: var(--jk-on-primary, #fff);
  --ui-aal-danger: var(--jk-red-text, #c8360a);
  --ui-aal-danger-tint: var(--jk-pink-tint, #fde8ee);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px); line-height: 20px; color: var(--ui-aal-text);
  background: var(--ui-aal-bg); border: 1px solid var(--ui-aal-border);
  border-radius: var(--jk-radius-l, 12px); overflow: hidden;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aal {
  --ui-aal-bg: var(--jk-surface, #1b1c1f);
  --ui-aal-ink: var(--jk-ink, #ededed);
  --ui-aal-text: var(--jk-sub, #a6a6a6);
  --ui-aal-muted: var(--jk-sub, #a6a6a6);
  --ui-aal-border: var(--jk-line-strong, #393c40);
  --ui-aal-line: var(--jk-line, #2e2f33);
  --ui-aal-fill: var(--jk-fill, #242528);
  --ui-aal-fill-hover: var(--jk-fill-2, #2f3033);
  --ui-aal-accent: var(--jk-primary-text, #64c563);
  --ui-aal-focus: var(--jk-focus, #64c563);
  --ui-aal-rail: var(--jk-primary, #0abe3a);
  --ui-aal-ok: var(--jk-green-text, #64c563);
  --ui-aal-ok-tint: var(--jk-green-tint, #1f3322);
  --ui-aal-danger: var(--jk-red-text, #ff6c47);
  --ui-aal-danger-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-aal__head { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 6px 12px; border-bottom: 1px solid var(--ui-aal-line); }
.ui-aal__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 600; color: var(--ui-aal-ink); }
.ui-aal__subtitle { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--jk-text-small, 12.5px); color: var(--ui-aal-muted); }
.ui-aal__count { flex: none; margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-aal-muted); font-variant-numeric: tabular-nums; }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aal .ui-aal__replay {
  flex: none; align-self: center; display: grid; place-items: center; width: 24px; height: 24px; margin: 0 -4px 0 0; padding: 0;
  border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; color: var(--ui-aal-muted); cursor: pointer;
}
.ui-aal .ui-aal__replay:hover { color: var(--ui-aal-ink); background: var(--ui-aal-fill); }
.ui-aal .ui-aal__replay:focus-visible { outline: 2px solid var(--ui-aal-focus); outline-offset: 1px; }
.ui-aal__scroll { box-sizing: border-box; padding: 4px 12px 0; }
.ui-aal__scroll:focus-visible { outline: 2px solid var(--ui-aal-focus); outline-offset: -2px; }
.ui-aal__scroll[data-above] { mask-image: linear-gradient(transparent, black 16px); }
.ui-aal__scroll[data-below] { mask-image: linear-gradient(black calc(100% - 16px), transparent); }
.ui-aal__scroll[data-above][data-below] { mask-image: linear-gradient(transparent, black 16px, black calc(100% - 16px), transparent); }
.ui-aal__list { margin: 0; padding: 0 0 8px; list-style: none; }
.ui-aal__entry { --y: 14px; position: relative; padding: 4px 0 4px var(--ui-aal-gutter); }
.ui-aal__entry[data-heading] { --y: 46px; }
.ui-aal__entry[data-heading]:first-child { --y: 38px; }
.ui-aal__entry[data-merge]:not([data-heading]) { --y: 20px; padding-top: 10px; }
.ui-aal__entry[data-fork] { padding-bottom: 8px; }
.ui-aal__group { height: 20px; margin: 8px 0 4px; font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-aal-muted); }
.ui-aal__entry:first-child .ui-aal__group { margin-top: 0; }
.ui-aal__rail { position: absolute; inset: 0 auto 0 0; }
.ui-aal__seg { position: absolute; width: 1.5px; margin-left: -0.75px; background: var(--ui-aal-rail); opacity: .75; }
.ui-aal__curve { position: absolute; overflow: visible; fill: none; stroke: var(--ui-aal-rail); stroke-width: 1.5; opacity: .75; }
.ui-aal__dot {
  position: absolute; top: var(--y); width: 6px; height: 6px; margin: -3px 0 0 -3px;
  border-radius: 50%; background: var(--ui-aal-rail); box-shadow: 0 0 0 2.5px var(--ui-aal-bg);
}
[data-state="latest"] > .ui-aal__rail .ui-aal__dot { background: var(--ui-aal-rail); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-aal-rail) 20%, var(--ui-aal-bg)); }
[data-state="failed"] > .ui-aal__rail .ui-aal__dot { background: var(--ui-aal-failed); }
[data-state="running"] > .ui-aal__rail .ui-aal__dot { background: var(--ui-aal-rail); animation: ui-aal-pulse 1.4s ease-in-out infinite; }
.ui-aal__row { display: flex; align-items: flex-start; gap: 12px; }
.ui-aal__body { flex: 1; min-width: 0; }
.ui-aal__line { margin: 0; overflow-wrap: anywhere; }
.ui-aal__mark, .ui-aal__person { display: inline-block; margin: 0 7px 0 1px; vertical-align: -2px; }
.ui-aal__person {
  width: 16px; height: 16px; margin: 0 6px 0 0; border-radius: 50%; background: var(--ui-aal-text);
  color: var(--ui-aal-bg); font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 16px; text-align: center; vertical-align: 1px;
}
.ui-aal__who { font-weight: 600; color: var(--ui-aal-ink); }
.ui-aal__chip, .ui-aal__badge {
  display: inline-flex; align-items: center; gap: 5px; max-width: 100%; height: 18px; padding: 0 6px;
  border-radius: var(--jk-radius-xs, 6px); background: var(--ui-aal-fill); color: var(--ui-aal-ink); text-decoration: none; vertical-align: middle; position: relative; top: -1px; line-height: 18px;
}
.ui-aal__chip { margin-block: 1px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); }
.ui-aal__chip-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-aal__chip-icon { flex: none; display: grid; place-items: center; }
.ui-aal__chip-icon svg { width: 13px; height: 13px; }
a.ui-aal__chip:hover { background: var(--ui-aal-fill-hover); }
a.ui-aal__chip:focus-visible, .ui-aal .ui-aal__ask button:focus-visible { outline: 2px solid var(--ui-aal-focus); outline-offset: 1px; }
.ui-aal__after { font-variant-numeric: tabular-nums; }
.ui-aal__badge { font-size: var(--jk-text-caption, 11px); font-weight: 500; }
[data-state="failed"] .ui-aal__badge { color: var(--ui-aal-danger); background: var(--ui-aal-danger-tint); }
.ui-aal__badge[data-answer="approved"] { color: var(--ui-aal-ok); background: var(--ui-aal-ok-tint); }
.ui-aal__quote {
  width: fit-content; margin: 4px 0; padding: 0 12px;
  border-left: 2px solid var(--ui-aal-border);
  color: var(--ui-aal-ink); font-size: var(--jk-text-small, 12.5px); line-height: 18px;
}
.ui-aal__mention { color: var(--ui-aal-accent); }
.ui-aal__ask { display: flex; gap: 8px; margin: 4px 0 2px; }
.ui-aal .ui-aal__ask button { min-height: 24px; padding: 0 10px; border-radius: var(--jk-radius-xs, 6px); font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; line-height: 1; cursor: pointer; }
.ui-aal .ui-aal__approve { border: 1px solid transparent; background: var(--ui-aal-primary); color: var(--ui-aal-on-primary); }
.ui-aal .ui-aal__approve:hover { background: var(--ui-aal-primary-hover); }
.ui-aal .ui-aal__notnow { border: 1px solid var(--ui-aal-border); background: var(--ui-aal-bg); color: var(--ui-aal-ink); }
.ui-aal .ui-aal__notnow:hover { background: var(--ui-aal-fill); }
.ui-aal__time { flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-aal-muted); font-variant-numeric: tabular-nums; }
[data-replay] .ui-aal__seg { transform-origin: top; animation: ui-aal-grow both; }
[data-replay] .ui-aal__curve path { stroke-dasharray: 1; animation: ui-aal-trace both; }
[data-replay] .ui-aal__dot { transition: background-color 300ms; animation: ui-aal-pop 260ms cubic-bezier(0.34, 1.56, 0.64, 1) var(--ui-aal-wait, 0ms) both; }
[data-replay] [data-state="running"] > .ui-aal__rail .ui-aal__dot { animation: ui-aal-pop 260ms cubic-bezier(0.34, 1.56, 0.64, 1) var(--ui-aal-wait, 0ms) both, ui-aal-pulse 1.4s ease-in-out infinite; }
[data-replay] .ui-aal__row, [data-replay] .ui-aal__group { animation: ui-aal-enter 320ms cubic-bezier(0.22, 1, 0.36, 1) calc(var(--ui-aal-wait, 0ms) * 0.6) both; }
[data-replay] .ui-aal__entry[data-joined] { --ui-aal-wait: calc(var(--ui-aal-draw) * 0.85); }
@keyframes ui-aal-grow { from { transform: scaleY(0); } }
@keyframes ui-aal-trace { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ui-aal-pop { from { transform: scale(0); } }
@keyframes ui-aal-enter { from { opacity: 0; transform: translateY(8px); } }
@keyframes ui-aal-pulse { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) {
  .ui-aal__dot, [data-replay] .ui-aal__seg, [data-replay] .ui-aal__curve path, [data-replay] .ui-aal__row, [data-replay] .ui-aal__group { animation: none !important; }
  .ui-aal .ui-aal__replay { display: none; }
}
`;
