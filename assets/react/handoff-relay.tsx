"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RelayAgent = {
  id: string;
  name: string;
  role?: string;
  model?: string;
  doing?: string;
  color?: string;
};

export type RelayEvent = {
  at: number;
  agent: string;
  text: string;
  to?: string;
  end?: "approved" | "failed";
  note?: string;
  logo?: ReactNode;
  cost?: number;
  logoFill?: boolean;
};

export type HandoffRelayProps = {
  agents: RelayAgent[];
  events: RelayEvent[];
  task?: string;
  time?: number;
  autoPlay?: boolean;
  speed?: number;
  formatCost?: (amount: number) => string;
  onHandoff?: (from: string, to: string) => void;
  onFinish?: () => void;
  labels?: Partial<HandoffRelayLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type HandoffRelayLabels = {
  title: string;
  time: (ms: number) => string;
  log: string;
  ready: string;
  play: string;
  pause: string;
  replay: string;
  speed: string;
};

const LABELS: HandoffRelayLabels = {
  title: "Handoff relay",
  time: hlrTime,
  log: "Run log",
  ready: "Ready",
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  speed: "Playback speed",
};

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const HLR_PALETTE = [
  "#3b82f6",
  "#8b5cf6",
  "#f97316",
  "#22c55e",
  "#ec4899",
  "#06b6d4",
];

function hlrColor(index: number, given?: string) {
  if (given !== undefined) return given;
  return HLR_PALETTE[index % HLR_PALETTE.length];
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

function hlrTime(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function hlrCost(n: number): string {
  return `$${n.toFixed(2)}`;
}

const HLR_CSS = `
.ui-hlr, .ui-hlr * { box-sizing: border-box; }
:where(.ui-hlr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-hlr {
  width: 100%;
  --ui-hlr-surface: var(--jk-surface, #ffffff);
  --ui-hlr-border: var(--jk-line-strong, #e4e4e7);
  --ui-hlr-ink: var(--jk-ink, #18181b);
  --ui-hlr-muted: var(--jk-sub, #71717a);
  --ui-hlr-focus: var(--jk-focus, #2563eb);
  --ui-hlr-blue: var(--jk-blue, #2563eb);
  --ui-hlr-green: var(--jk-green-text, #15803d);
  --ui-hlr-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-hlr {
  --ui-hlr-surface: var(--jk-surface, #18181b);
  --ui-hlr-border: var(--jk-line-strong, #3f3f46);
  --ui-hlr-ink: var(--jk-ink, #fafafa);
  --ui-hlr-muted: var(--jk-sub, #a1a1aa);
  --ui-hlr-focus: var(--jk-focus, #60a5fa);
  --ui-hlr-blue: var(--jk-blue, #60a5fa);
  --ui-hlr-green: var(--jk-green-text, #4ade80);
  --ui-hlr-red: var(--jk-red-text, #f87171);
}
.ui-hlr {
  display: flex; flex-direction: column;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-hlr-ink);
  border: 1px solid var(--ui-hlr-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-hlr-surface); overflow: hidden;
}

.ui-hlr__bar {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 12px 14px 10px; border-bottom: 1px solid var(--ui-hlr-border);
}
.ui-hlr__heading { min-width: 0; }
.ui-hlr__title { font-size: 13px; font-weight: 600; }
.ui-hlr__task { font-size: 11.5px; color: var(--ui-hlr-muted); margin-top: 2px; }
.ui-hlr__meta {
  margin-left: auto; display: inline-flex; gap: 10px; align-items: baseline;
  font-size: 11px; color: var(--ui-hlr-muted); white-space: nowrap;
}
.ui-hlr__cost { font-weight: 600; color: var(--ui-hlr-ink); }

.ui-hlr__relay {
  display: flex; align-items: center; gap: 0;
  padding: 14px; overflow-x: auto;
}
.ui-hlr__tile {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  min-width: 92px; flex: 0 0 auto; text-align: center;
}
.ui-hlr__tilebox {
  display: grid; place-items: center;
  width: 44px; height: 44px; border-radius: var(--jk-radius, 10px);
  border: 1px solid var(--ui-hlr-border);
  background: color-mix(in srgb, var(--ui-hlr-accent, var(--ui-hlr-blue)) 6%, var(--ui-hlr-surface));
}
.ui-hlr__tile--held .ui-hlr__tilebox {
  border-color: color-mix(in srgb, var(--ui-hlr-accent, var(--ui-hlr-blue)) 55%, var(--ui-hlr-border));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-hlr-accent, var(--ui-hlr-blue)) 18%, transparent);
}
.ui-hlr__mark {
  display: inline-grid; grid-template-columns: repeat(5, 4px); gap: 1px;
}
.ui-hlr__mark--twinkle { animation: hlr-twinkle 1.8s ease-in-out infinite; }
.ui-hlr__px { width: 4px; height: 4px; border-radius: 0.5px; }
.ui-hlr__name { font-size: 11.5px; font-weight: 600; }
.ui-hlr__role { font-size: 10px; color: var(--ui-hlr-muted); }
.ui-hlr__link {
  flex: 1 1 auto; min-width: 26px; height: 2px; align-self: flex-start;
  margin-top: 22px; border-radius: 1px;
  background: color-mix(in srgb, var(--ui-hlr-ink) 10%, transparent);
}
.ui-hlr__link--filled {
  background: color-mix(in srgb, var(--ui-hlr-accent, var(--ui-hlr-blue)) 55%, var(--ui-hlr-border));
}

.ui-hlr__log {
  display: flex; flex-direction: column;
  border-top: 1px solid var(--ui-hlr-border);
  max-height: 220px; overflow-y: auto;
}
.ui-hlr__step {
  display: flex; align-items: baseline; gap: 8px;
  padding: 6px 14px; font-size: 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-hlr-border) 55%, transparent);
}
.ui-hlr__step:last-child { border-bottom: 0; }
.ui-hlr__steplogo { display: inline-flex; align-self: center; flex: 0 0 auto; }
.ui-hlr__steptile {
  display: grid; place-items: center; width: 18px; height: 18px;
  border: 1px solid var(--ui-hlr-border); border-radius: 4px; overflow: hidden;
}
.ui-hlr__steptile--fill { border-radius: 0; width: 18px; height: 18px; }
.ui-hlr__steptime {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px; color: var(--ui-hlr-muted); min-width: 40px;
}
.ui-hlr__steptext { min-width: 0; }
.ui-hlr__stepnote { color: var(--ui-hlr-muted); }
.ui-hlr__stepcost { margin-left: auto; font-size: 10.5px; color: var(--ui-hlr-muted); }
.ui-hlr__step--end-ok .ui-hlr__steptext { color: var(--ui-hlr-green); }
.ui-hlr__step--end-bad .ui-hlr__steptext { color: var(--ui-hlr-red); }

.ui-hlr__footer {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 14px; border-top: 1px solid var(--ui-hlr-border);
  font-size: 11.5px; color: var(--ui-hlr-muted); min-height: 34px;
}
.ui-hlr__footername { font-weight: 600; color: var(--ui-hlr-ink); }
.ui-hlr__ctrl { display: inline-flex; gap: 4px; margin-left: auto; }
.ui-hlr .ui-hlr__btn {
  display: inline-flex; align-items: center; gap: 4px;
  border: 1px solid var(--ui-hlr-border); border-radius: var(--jk-radius-xs, 6px); cursor: pointer;
  padding: 3px 8px; font: inherit; font-size: 11px; color: var(--ui-hlr-ink);
  background: var(--ui-hlr-surface);
}
.ui-hlr .ui-hlr__btn:hover { border-color: var(--ui-hlr-focus); color: var(--ui-hlr-focus); }
.ui-hlr .ui-hlr__btn:focus-visible { outline: 2px solid var(--ui-hlr-focus); outline-offset: 1px; }
.ui-hlr .ui-hlr__speed { font-variant-numeric: tabular-nums; min-width: 34px; justify-content: center; }

.ui-hlr__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@keyframes hlr-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) {
  .ui-hlr__mark--twinkle { animation: none; }
}
`;

function RelayMark({
  seed,
  color,
  filled,
  twinkle,
}: {
  seed: string;
  color: string;
  filled: boolean;
  twinkle?: boolean;
}) {
  const px = pixelRows(seed, 5);
  return (
    <span
      className={cn("ui-hlr__mark", twinkle && filled && "ui-hlr__mark--twinkle")}
      aria-hidden="true"
    >
      {px.map((on, i) => (
        <span
          key={i}
          className="ui-hlr__px"
          style={{
            background: on
              ? filled
                ? color
                : `color-mix(in srgb, ${color} 30%, transparent)`
              : "transparent",
          }}
        />
      ))}
    </span>
  );
}

const HLR_SPEEDS = [1, 1.5, 2, 4];

export function HandoffRelay({
  agents,
  events,
  task,
  time,
  autoPlay = true,
  speed = 1,
  formatCost = hlrCost,
  onHandoff,
  onFinish,
  labels,
  className,
}: HandoffRelayProps) {
  const words = { ...LABELS, ...labels };
  const driven = time !== undefined;
  const [clock, setClock] = useState(0);
  const stopAt = events.find((e) => e.end !== undefined)?.at ?? Math.max(0, ...events.map((e) => e.at));
  const now = driven ? time : clock;
  const [playing, setPlaying] = useState(autoPlay);
  const [innerSpeed, setInnerSpeed] = useState(speed);
  const effSpeed = driven ? 1 : innerSpeed;
  const rafRef = useRef<number | null>(null);
  const notifiedRef = useRef<Set<string>>(new Set());
  const cbRef = useRef({ onHandoff, onFinish });
  cbRef.current = { onHandoff, onFinish };

  useEffect(() => {
    if (driven) return;
    if (!playing) return;
    let start: number | null = null;
    const base = clock;
    const tick = (t: number) => {
      if (start === null) start = t;
      const delta = t - start;
      const next = Math.min(stopAt, base + delta * effSpeed);
      setClock(next);
      if (next >= stopAt) {
        setPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, driven, effSpeed, stopAt]);

  const visible = events.filter((e) => e.at <= now);
  const lastVisible = visible[visible.length - 1];
  const holderId =
    lastVisible !== undefined ? lastVisible.to ?? lastVisible.agent : undefined;

  const cost = visible.reduce((sum, e) => sum + (e.cost ?? 0), 0);
  const reached = new Set<string>();
  for (const e of visible) {
    reached.add(e.agent);
    if (e.to !== undefined) reached.add(e.to);
  }
  const handoffs = new Set<string>();
  for (const e of visible) {
    if (e.to !== undefined) handoffs.add(e.to);
  }

  useEffect(() => {
    for (const [i, e] of visible.entries()) {
      const key = `${i}:${e.at}:${e.agent}:${e.to ?? ""}`;
      if (notifiedRef.current.has(key)) continue;
      notifiedRef.current.add(key);
      if (e.to !== undefined) cbRef.current.onHandoff?.(e.agent, e.to);
      if (e.end !== undefined) cbRef.current.onFinish?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, events]);

  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [visible.length]);

  const holder = agents.find((a) => a.id === holderId);
  const holderDoing =
    holder !== undefined
      ? holder.doing ??
        [...visible].reverse().find((e) => e.agent === holder.id)?.text
      : undefined;
  const showControls = !driven;
  const finished = clock >= stopAt;

  const togglePlay = () => {
    if (finished) {
      notifiedRef.current = new Set();
      setClock(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const replay = () => {
    notifiedRef.current = new Set();
    setClock(0);
    setPlaying(true);
  };

  const cycleSpeed = () => {
    const i = HLR_SPEEDS.indexOf(effSpeed);
    setInnerSpeed(HLR_SPEEDS[(i + 1) % HLR_SPEEDS.length]);
  };

  return (
    <div className={cn("ui-hlr", className)}>
      <style href="ui-hlr" precedence="default">{HLR_CSS}</style>
      <header className="ui-hlr__bar">
        <div className="ui-hlr__heading">
          <span className="ui-hlr__title">{words.title}</span>
          {task !== undefined && <div className="ui-hlr__task">{task}</div>}
        </div>
        <div className="ui-hlr__meta">
          <span className="ui-hlr__cost">{formatCost(cost)}</span>
          <span>{words.time(now)}</span>
        </div>
      </header>
      <div className="ui-hlr__relay">
        {agents.map((a, i) => {
          const color = hlrColor(i, a.color);
          const filled = reached.has(a.id);
          return (
            <span key={a.id} style={{ display: "contents" }}>
              {i > 0 && (
                <span
                  className={cn(
                    "ui-hlr__link",
                    handoffs.has(a.id) && "ui-hlr__link--filled",
                  )}
                  style={{ "--ui-hlr-accent": color } as CSSProperties}
                  aria-hidden="true"
                />
              )}
              <span
                className={cn(
                  "ui-hlr__tile",
                  holderId === a.id && "ui-hlr__tile--held",
                )}
                style={{ "--ui-hlr-accent": color } as CSSProperties}
              >
                <span className="ui-hlr__tilebox">
                  <RelayMark
                    seed={a.id}
                    color={color}
                    filled={filled}
                    twinkle={holderId === a.id}
                  />
                </span>
                <span className="ui-hlr__name">{a.name}</span>
                {a.role !== undefined && (
                  <span className="ui-hlr__role">{a.role}</span>
                )}
              </span>
            </span>
          );
        })}
      </div>
      <div ref={logRef} className="ui-hlr__log" role="log" aria-label={words.log}>
        {visible.map((e, i) => (
          <div
            key={i}
            className={cn(
              "ui-hlr__step",
              e.end === "approved" && "ui-hlr__step--end-ok",
              e.end === "failed" && "ui-hlr__step--end-bad",
            )}
          >
            <span className="ui-hlr__steptime">{words.time(e.at)}</span>
            <span className="ui-hlr__steplogo">
              {e.logo !== undefined ? (
                e.logoFill ? (
                  <span className="ui-hlr__steptile ui-hlr__steptile--fill">
                    {e.logo}
                  </span>
                ) : (
                  <span className="ui-hlr__steptile">{e.logo}</span>
                )
              ) : (
                <RelayMark
                  seed={e.agent}
                  color={hlrColor(
                    Math.max(0, agents.findIndex((a) => a.id === e.agent)),
                    agents.find((a) => a.id === e.agent)?.color,
                  )}
                  filled
                />
              )}
            </span>
            <span className="ui-hlr__steptext">
              {e.text}
              {e.note !== undefined && (
                <span className="ui-hlr__stepnote"> · {e.note}</span>
              )}
            </span>
            {e.cost !== undefined && (
              <span className="ui-hlr__stepcost">{formatCost(e.cost)}</span>
            )}
          </div>
        ))}
      </div>
      <footer className="ui-hlr__footer">
        {holder !== undefined ? (
          <>
            <span className="ui-hlr__footername">{holder.name}</span>
            <span>{holderDoing}</span>
          </>
        ) : (
          <span>{words.ready}</span>
        )}
        {showControls && (
          <span className="ui-hlr__ctrl">
            <button
              type="button"
              className="ui-hlr__btn"
              onClick={togglePlay}
              aria-label={playing ? words.pause : words.play}
            >
              {playing ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              className="ui-hlr__btn"
              onClick={replay}
              aria-label={words.replay}
            >
              <RotateCcw size={12} />
            </button>
            <button
              type="button"
              className="ui-hlr__btn ui-hlr__speed"
              onClick={cycleSpeed}
              aria-label={words.speed}
            >
              {effSpeed}×
            </button>
          </span>
        )}
      </footer>
    </div>
  );
}
