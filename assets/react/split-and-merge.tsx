"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type BranchAgent = {
  id: string;
  name: string;
  /** Id of the agent that forked this one. Absent on the lead. */
  parent?: string;
  /** Seconds into the run when the lane forks out and joins back. */
  start?: number;
  end?: number;
  tone?: BranchTone;
  /** Tokens the agent already carries when it forks. */
  base?: number;
  /** Tokens it hands back when it joins. */
  summary?: number;
};

export type BranchTask = {
  id: string;
  agent: string;
  label: string;
  start: number;
  end: number;
  failed?: boolean;
  tool?: string;
  tokens?: number;
};

export type BranchTone =
  | "orange"
  | "blue"
  | "teal"
  | "purple"
  | "pink"
  | "green"
  | "amber"
  | "slate";

/** Every text the component writes itself. */
export type SplitAndMergeLabels = {
  time: (seconds: number) => string;
  lead: string;
  context: (used: string, limit: string) => string;
  tokens: (tokens: string) => string;
  play: string;
  pause: string;
  clock: string;
};

const LABELS: SplitAndMergeLabels = {
  time: (seconds) => fmtSeconds(seconds),
  lead: "Lead",
  context: (used, limit) => `${used} of ${limit} token context`,
  tokens: (tokens) => `${tokens} tokens`,
  play: "Play",
  pause: "Pause",
  clock: "Time",
};

const TONES: Record<BranchTone, string> = {
  orange: "#ea580c",
  blue: "#2563eb",
  teal: "#0d9488",
  purple: "#7c3aed",
  pink: "#db2777",
  green: "#16a34a",
  amber: "#d97706",
  slate: "#64748b",
};

const TONE_KEYS = Object.keys(TONES) as BranchTone[];

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return `${n}`;
}

function fmtSeconds(n: number): string {
  return n >= 100 ? `${Math.round(n)}s` : `${n.toFixed(1)}s`;
}

type Geometry = {
  /** Track left edge and width inside the canvas, in px. */
  trackX: number;
  trackW: number;
  /** Lane row centers, keyed by agent id, in px. */
  rows: Record<string, number>;
};

type LaneProps = {
  agent: BranchAgent;
  color: string;
  tasks: BranchTask[];
  /** Visible seconds. */
  from: number;
  now: number;
  span: number;
  contextLimit: number;
  isLead: boolean;
  /** Dashed wait segment on the lead lane, in seconds. */
  waiting: { from: number; to: number } | null;
  words: SplitAndMergeLabels;
  trackRef: (el: HTMLDivElement | null) => void;
  rowRef: (el: HTMLDivElement | null) => void;
};

function pct(t: number, from: number, span: number): number {
  return ((t - from) / span) * 100;
}

function Lane({
  agent,
  color,
  tasks,
  from,
  now,
  span,
  contextLimit,
  isLead,
  waiting,
  words,
  trackRef,
  rowRef,
}: LaneProps) {
  const to = from + span;
  const base = agent.base ?? 0;
  const fill = contextLimit > 0 ? Math.min(100, (base / contextLimit) * 100) : 0;
  return (
    <div className="ui-abr__lane" ref={rowRef} data-abr-agent={agent.id}>
      <div className="ui-abr__label">
        <span className="ui-abr__dot" style={{ background: color }} aria-hidden="true" />
        <span className="ui-abr__name" title={agent.name}>
          {agent.name}
        </span>
        {base > 0 ? (
          <span
            className="ui-abr__ctx"
            title={words.context(fmtTokens(base), fmtTokens(contextLimit))}
          >
            <span className="ui-abr__ctx-bar" aria-hidden="true">
              <span className="ui-abr__ctx-fill" style={{ width: `${fill}%` }} />
            </span>
          </span>
        ) : null}
        {isLead ? <span className="ui-abr__lead-tag">{words.lead}</span> : null}
      </div>
      <div className="ui-abr__track" ref={trackRef}>
        {waiting ? (
          <span
            className="ui-abr__wait"
            style={{
              left: `${Math.max(0, pct(waiting.from, from, span))}%`,
              width: `${Math.max(
                0,
                Math.min(100, pct(waiting.to, from, span)) - Math.max(0, pct(waiting.from, from, span))
              )}%`,
            }}
            aria-hidden="true"
          />
        ) : null}
        {tasks.map((task) => {
          if (task.end <= from || task.start >= to) return null;
          const left = Math.max(0, pct(task.start, from, span));
          const right = Math.min(100, pct(task.end, from, span));
          return (
            <span
              key={task.id}
              className={cn(
                "ui-abr__bar",
                task.failed && "ui-abr__bar--failed",
                task.start <= now && now < task.end && "ui-abr__bar--live",
                task.start > now && "ui-abr__bar--ahead"
              )}
              style={{ left: `${left}%`, width: `${Math.max(0.5, right - left)}%` }}
              title={`${task.label} · ${words.time(task.start)}–${words.time(task.end)}${
                task.tokens ? ` · ${words.tokens(fmtTokens(task.tokens))}` : ""
              }`}
            >
              <span className="ui-abr__bar-label">{task.label}</span>
              {task.tool ? <span className="ui-abr__bar-tool">{task.tool}</span> : null}
              {task.failed ? (
                <svg
                  className="ui-abr__bar-fail"
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export type SplitAndMergeProps = {
  /** The run's name, in the bar. */
  title?: string;
  agents: BranchAgent[];
  tasks: BranchTask[];
  /** The run's length in seconds; the last task's end when left out. */
  duration?: number;
  /** How many seconds the card shows; three quarters of the run by default. */
  window?: number;
  /** Where it opens; halfway into the first fork by default. */
  startAt?: number;
  /** Every agent's context window in tokens. @default 200000 */
  contextLimit?: number;
  /** How much faster than real time it plays. @default 4 */
  speed?: number;
  /** Where the run is, as the clock moves. */
  onTime?: (seconds: number) => void;
  /** Plays the run again and again. @default true */
  autoPlay?: boolean;
  labels?: Partial<SplitAndMergeLabels>;
  className?: string;
};

const CSS = `
.ui-abr, .ui-abr * { box-sizing: border-box; }
:where(.ui-abr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-abr {
  width: 100%;
  --ui-abr-surface: var(--jk-surface, #ffffff);
  --ui-abr-border: var(--jk-line-strong, #e4e4e7);
  --ui-abr-ink: var(--jk-ink, #18181b);
  --ui-abr-muted: var(--jk-sub, #71717a);
  --ui-abr-red: var(--jk-red-text, #c81e1e);
  --ui-abr-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-abr-primary: var(--jk-primary, #18181b);
  --ui-abr-on-primary: var(--jk-on-primary, #ffffff);
  --ui-abr-focus: var(--jk-focus, #137b17);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-abr {
  --ui-abr-surface: var(--jk-surface, #18181b);
  --ui-abr-border: var(--jk-line-strong, #3f3f46);
  --ui-abr-ink: var(--jk-ink, #fafafa);
  --ui-abr-muted: var(--jk-sub, #a1a1aa);
  --ui-abr-red: var(--jk-red-text, #f87171);
  --ui-abr-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-abr-primary: var(--jk-primary, #fafafa);
  --ui-abr-on-primary: var(--jk-on-primary, #18181b);
  --ui-abr-focus: var(--jk-focus, #60c25e);
}
.ui-abr{font-family:var(--jk-font, ui-sans-serif, system-ui, sans-serif);background:var(--ui-abr-surface);border:1px solid var(--ui-abr-border);border-radius:var(--jk-radius-l, 12px);overflow:hidden}
.ui-abr__head{display:flex;align-items:center;gap: 6px;padding: 7px 12px;border-bottom:1px solid var(--ui-abr-border)}
.ui-abr__title{font-size: var(--jk-text-ui, 13.5px);font-weight: 700;color:var(--ui-abr-ink) }
.ui-abr__time{margin-left:auto;font-size: var(--jk-text-small, 12.5px);color:var(--ui-abr-muted);font-variant-numeric:tabular-nums}
.ui-abr .ui-abr__toggle{display:inline-flex;align-items:center;justify-content:center;width: 24px;height: 24px;border-radius: var(--jk-radius-xs, 6px);border:1px solid var(--ui-abr-border);background:transparent;color:var(--ui-abr-muted);cursor:pointer}
.ui-abr .ui-abr__toggle:hover{color:var(--ui-abr-ink);background:color-mix(in srgb,var(--ui-abr-ink) 5%,transparent)}
.ui-abr__canvas{position:relative;padding: 7px 12px 4px}
.ui-abr__svg{position:absolute;top:0;height:100%;pointer-events:none;overflow:hidden}
.ui-abr__bar.ui-abr__bar--ahead{color:var(--ui-abr-muted)}
.ui-abr__now{stroke:var(--ui-abr-ink);stroke-width:1;stroke-opacity:.5}
.ui-abr .ui-abr__seek{display:block;width:calc(100% - 188px);margin: 4px 14px 10px 174px;height: 16px; appearance: none; background: linear-gradient(var(--ui-abr-border), var(--ui-abr-border)) center / 100% 4px no-repeat; cursor: pointer;}
.ui-abr__lane{display:flex;align-items:center;gap: 6px;padding: 4px 0;position:relative}
.ui-abr__label{display:flex;align-items:center;gap: 5px;width:152px;flex-shrink:0}
.ui-abr__dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.ui-abr__name{font-size: var(--jk-text-small, 12.5px);color:var(--ui-abr-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis; flex: 1 1 auto; min-width: 0; }
.ui-abr__ctx{display:flex;align-items:center}
.ui-abr__ctx-bar{width: 20px;height:4px;border-radius:2px;background:color-mix(in srgb,var(--ui-abr-ink) 10%,transparent);overflow:hidden;display:block}
.ui-abr__ctx-fill{height:100%;display:block;background:var(--ui-abr-muted);border-radius:2px}
.ui-abr__lead-tag{font-size: var(--jk-text-caption, 11px);color:var(--ui-abr-muted);border:1px solid var(--ui-abr-border);border-radius:4px;padding: 0 4px; white-space: nowrap; flex-shrink: 0; }
.ui-abr__track{position:relative;flex:1;height: 24px;border-radius:var(--jk-radius-xs, 6px)}
.ui-abr__wait{position:absolute;top:50%;height:2px;margin-top:-1px;border-top:2px dashed color-mix(in srgb,var(--ui-abr-muted) 55%,transparent)}
.ui-abr__bar{position:absolute;top:4px;height:18px;border-radius:5px;display:flex;align-items:center;gap: 4px;padding: 0 6px;background:color-mix(in srgb,var(--ui-abr-ink) 8%,var(--ui-abr-surface));color:var(--ui-abr-ink);overflow:hidden;white-space:nowrap}
.ui-abr__bar--live{box-shadow: inset 0 0 0 1px color-mix(in srgb,var(--ui-abr-ink) 35%,transparent);}
.ui-abr__bar--failed{background: var(--ui-abr-red-tint)}
.ui-abr__bar--failed .ui-abr__bar-label{text-decoration:line-through}
.ui-abr__bar-label{font-size: var(--jk-text-caption, 11px);font-weight:500;overflow:hidden;text-overflow:ellipsis}
.ui-abr__bar-tool{font-size: var(--jk-text-caption, 11px);color:var(--ui-abr-muted);border:1px solid var(--ui-abr-border);border-radius:3px;padding: 0 3px;flex-shrink:0}
.ui-abr__bar-fail{color:var(--ui-abr-red);flex-shrink:0}
.ui-abr__scale{position:relative;height:18px;margin: 2px 14px 0 174px}
.ui-abr__tick{position:absolute;top:0;font-size: var(--jk-text-caption, 11px);color:var(--ui-abr-muted);transform:translateX(-50%);font-variant-numeric:tabular-nums}
.ui-abr__tick::before{content:"";position:absolute;top:-4px;left:50%;width:1px;height:4px;background:var(--ui-abr-border)}
@media (max-width:640px){.ui-abr__label{width:88px}.ui-abr__ctx,.ui-abr__lead-tag{display:none}.ui-abr__scale{margin-left:110px}.ui-abr .ui-abr__seek{width:calc(100% - 124px);margin-left:110px}}
.ui-abr .ui-abr__seek::-webkit-slider-thumb { appearance: none; width: 16px; height: 16px; border: 3px solid var(--ui-abr-surface); border-radius: 50%; background: var(--ui-abr-primary); box-shadow: 0 0 0 1px var(--ui-abr-border); }
.ui-abr .ui-abr__seek::-moz-range-thumb { box-sizing: border-box; width: 16px; height: 16px; border: 3px solid var(--ui-abr-surface); border-radius: 50%; background: var(--ui-abr-primary); box-shadow: 0 0 0 1px var(--ui-abr-border); }
.ui-abr .ui-abr__seek:focus-visible { outline: 2px solid var(--ui-abr-focus); outline-offset: 2px; }
@media (prefers-reduced-motion:reduce){.ui-abr__bar--live{box-shadow:none}}
`;

export function SplitAndMerge({
  title,
  agents,
  tasks,
  duration,
  window: windowProp,
  startAt: startAtProp,
  contextLimit = 200_000,
  speed = 4,
  onTime,
  autoPlay = true,
  labels,
  className,
}: SplitAndMergeProps) {
  const words = { ...LABELS, ...labels };
  const canvasRef = useRef<HTMLDivElement>(null);
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const trackEl = useRef<HTMLDivElement | null>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [playing, setPlaying] = useState(autoPlay);

  const total = useMemo(
    () => duration ?? Math.max(0, ...tasks.map((k) => k.end)),
    [duration, tasks]
  );
  const span = useMemo(
    () => (total > 0 ? Math.min(Math.max(windowProp ?? total * 0.75, 0.1), total) : 1),
    [windowProp, total]
  );
  const firstFork = useMemo(
    () =>
      Math.min(
        ...agents.filter((a) => a.parent).map((a) => a.start ?? 0),
        Infinity
      ),
    [agents]
  );
  const home = Math.min(total, Math.max(0, startAtProp ?? (Number.isFinite(firstFork) ? firstFork / 2 : 0)));
  const [clock, setClock] = useState(home);
  const now = Math.min(clock, total);
  const nowRef = useRef(now);
  nowRef.current = now;
  const from = Math.max(0, Math.min(now - span / 2, total - span));

  const lead = agents.find((a) => !a.parent);
  const leadId = lead?.id;
  const order = useMemo(() => {
    const kids = agents
      .filter((a) => a.parent)
      .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
    return [...agents.filter((a) => !a.parent), ...kids];
  }, [agents]);
  const colorOf = (agent: BranchAgent) => TONES[agent.tone ?? TONE_KEYS[order.indexOf(agent) % TONE_KEYS.length]];

  const tasksByAgent = useMemo(() => {
    const m = new Map<string, BranchTask[]>();
    for (const k of tasks) m.set(k.agent, [...(m.get(k.agent) ?? []), k]);
    return m;
  }, [tasks]);

  const waiting = useMemo(() => {
    if (!leadId) return null;
    const kids = agents.filter((a) => a.parent && a.parent === leadId);
    const from = Math.min(...kids.map((a) => a.start ?? 0), Infinity);
    const ends = kids.map(
      (a) =>
        a.end ??
        Math.max(0, ...(tasksByAgent.get(a.id) ?? []).map((k) => k.end), 0)
    );
    const to = Math.max(...ends, 0);
    if (!Number.isFinite(from) || to <= from) return null;
    return { from, to };
  }, [agents, leadId, tasksByAgent]);

  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const tr = trackEl.current?.getBoundingClientRect();
      if (!tr) return;
      const zoom = el.currentCSSZoom ?? 1;
      const rows: Record<string, number> = {};
      for (const [id, node] of rowEls.current) {
        const r = node.getBoundingClientRect();
        rows[id] = (r.top - base.top + r.height / 2) / zoom;
      }
      setGeo({ trackX: (tr.left - base.left) / zoom, trackW: tr.width / zoom, rows });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [order]);

  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || total <= 0) return;
    let raf = 0;
    let prev: number | null = null;
    const step = (at: number) => {
      if (prev !== null) {
        const next = nowRef.current + ((at - prev) / 1000) * speed;
        nowRef.current = next >= total ? home : next;
        setClock(nowRef.current);
        onTimeRef.current?.(nowRef.current);
      }
      prev = at;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total, home]);

  const lines = useMemo(() => {
    if (!geo) return null;
    const x = (time: number) =>
      ((time - from) / span) * geo.trackW;
    const paths: { d: string; color: string; key: string; dash?: boolean }[] = [];
    for (const agent of order) {
      const y = geo.rows[agent.id];
      if (y === undefined) continue;
      const color = TONES[agent.tone ?? TONE_KEYS[order.indexOf(agent) % TONE_KEYS.length]];
      const start = agent.parent ? agent.start ?? 0 : 0;
      const end = agent.end ?? total;
      if (end > start) {
        paths.push({ key: `lane-${agent.id}`, d: `M ${x(start)} ${y} L ${x(end)} ${y}`, color });
      }
      if (!agent.parent) continue;
      const parent = order.find((a) => a.id === agent.parent);
      const py = parent ? geo.rows[parent.id] : undefined;
      if (py === undefined) continue;
      paths.push({
        key: `fork-${agent.id}`,
        d: `M ${x(start)} ${py} C ${x(start) + 18} ${py}, ${x(start) + 18} ${y}, ${
          x(start) + 36
        } ${y}`,
        color,
      });
      paths.push({
        key: `join-${agent.id}`,
        d: `M ${x(end)} ${y} C ${x(end) + 18} ${y}, ${x(end) + 18} ${py}, ${
          x(end) + 36
        } ${py}`,
        color,
      });
    }
    return paths;
  }, [geo, order, from, span, total]);

  const ticks = useMemo(() => {
    const step = Math.max(1, Math.ceil(span / 5));
    const out: number[] = [];
    for (let s = Math.ceil(from / step) * step; s <= from + span; s += step) out.push(s);
    return out;
  }, [from, span]);

  return (
    <div className={cn("ui-abr", className)}>
      <style href="ui-abr" precedence="default">{CSS}</style>
      <div className="ui-abr__head">
        {title ? <span className="ui-abr__title">{title}</span> : null}
        <span className="ui-abr__time">
          {words.time(now)} / {words.time(total)}
        </span>
        <button
          type="button"
          className="ui-abr__toggle"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? words.pause : words.play}
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
        </button>
      </div>
      <div className="ui-abr__canvas" ref={canvasRef}>
        {lines ? (
          <svg className="ui-abr__svg" style={{ left: geo?.trackX, width: geo?.trackW }} aria-hidden="true">
            <line className="ui-abr__now" x1={`${pct(now, from, span)}%`} x2={`${pct(now, from, span)}%`} y1="0" y2="100%" />
            {lines.map((ln) => (
              <path
                key={ln.key}
                d={ln.d}
                fill="none"
                stroke={ln.color}
                strokeWidth={1.5}
                strokeOpacity={0.55}
                strokeDasharray={ln.dash ? "4 4" : undefined}
                strokeLinecap="round"
              />
            ))}
          </svg>
        ) : null}
        {order.map((agent) => (
          <Lane
            key={agent.id}
            agent={agent}
            color={colorOf(agent)}
            tasks={tasksByAgent.get(agent.id) ?? []}
            from={from}
            now={now}
            span={span}
            contextLimit={contextLimit}
            isLead={!agent.parent}
            waiting={agent.id === leadId ? waiting : null}
            words={words}
            trackRef={(el) => {
              trackEl.current = el;
            }}
            rowRef={(el) => {
              if (el) rowEls.current.set(agent.id, el);
              else rowEls.current.delete(agent.id);
            }}
          />
        ))}
      </div>
      <div className="ui-abr__scale">
        {ticks.map((s) => (
          <span key={s} className="ui-abr__tick" style={{ left: `${pct(s, from, span)}%` }}>
            {words.time(s)}
          </span>
        ))}
      </div>
      <input
        type="range"
        className="ui-abr__seek"
        aria-label={words.clock}
        aria-valuetext={words.time(now)}
        min={0}
        max={total}
        step="any"
        value={now}
        onChange={(e) => {
          const next = Number(e.target.value);
          setPlaying(false);
          setClock(next);
          onTime?.(next);
        }}
      />
    </div>
  );
}
