"use client";

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const MicOff = (props: IconProps) => <Icon {...props}><path d="M12 19v3" /><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" /><path d="M16.95 16.95A7 7 0 0 1 5 12v-2" /><path d="M18.89 13.23A7 7 0 0 0 19 12v-2" /><path d="m2 2 20 20" /><path d="M9 9v3a3 3 0 0 0 5.12 2.12" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const Settings2 = (props: IconProps) => <Icon {...props}><path d="M14 17H5" /><path d="M19 7h-9" /><circle cx="17" cy="17" r="3" /><circle cx="7" cy="7" r="3" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type VoiceTurn = {
  id: string;
  speaker: "person" | "agent";
  text: string;
  spoken?: boolean;
  interrupted?: boolean;
  responseMs?: number;
  latency?: number;
};

export type VoiceLevels = { person?: number; agent?: number };

export type VoiceSettingsSection = {
  title?: string;
  items: {
    id: string;
    label: string;
    icon?: ReactNode;
    checked?: boolean;
    onSelect?: () => void;
  }[];
};

export type VoiceCallProps = {
  agent: { id: string; name: string; color?: string };
  title?: string;
  subtitle?: string;
  /** Defaults to the `you` label. */
  personName?: string;
  personAvatar?: string;
  status?:
    | "connecting"
    | "listening"
    | "thinking"
    | "speaking"
    | "ended";
  turns: VoiceTurn[];
  levels?: VoiceLevels;
  initialLevels?: VoiceLevels[];
  startedAt?: number;
  budgetMs?: number;
  paused?: boolean;
  onPauseChange?: (paused: boolean) => void;
  onBargeIn?: () => void;
  settings?: VoiceSettingsSection[];
  showTranscript?: boolean;
  labels?: Partial<VoiceCallLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type VoiceCallLabels = {
  you: string;
  states: Record<NonNullable<VoiceCallProps["status"]>, string>;
  interrupted: string;
  settings: string;
  response: string;
  median: string;
  overBudget: string;
  budget: (ms: number) => string;
  bargeIn: string;
  pause: string;
  resume: string;
};

const LABELS: VoiceCallLabels = {
  you: "You",
  states: { connecting: "Connecting", listening: "Listening", thinking: "Thinking", speaking: "Speaking", ended: "Ended" },
  interrupted: "interrupted",
  settings: "Settings",
  response: "response time",
  median: "median",
  overBudget: "over budget",
  budget: (ms) => `budget ${ms}ms`,
  bargeIn: "Interrupt",
  pause: "Pause",
  resume: "Resume",
};

const VS_SAMPLE_MS = 90;
const VS_BARS = 48;

const VS_STATUS: Record<
  NonNullable<VoiceCallProps["status"]>,
  string
> = {
  connecting: "var(--ui-vs-muted)",
  listening: "var(--ui-vs-green)",
  thinking: "var(--ui-vs-amber)",
  speaking: "var(--ui-vs-blue)",
  ended: "var(--ui-vs-muted)",
};

function vsHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function vsPixelRows(id: string, n = 4): string[] {
  const h = vsHash(id);
  const rows: string[] = [];
  for (let y = 0; y < n; y++) {
    let row = "";
    for (let x = 0; x < n; x++) {
      const bit = (h >> ((y * n + x) % 30)) & 1;
      row += bit ? "1" : "0";
    }
    rows.push(row);
  }
  return rows;
}

function vsFmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function vsP50(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

const VS_CSS = `
.ui-vs, .ui-vs * { box-sizing: border-box; }
:where(.ui-vs :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-vs {
  width: 100%;
  --ui-vs-surface: var(--jk-surface, #ffffff);
  --ui-vs-border: var(--jk-line-strong, #e4e4e7);
  --ui-vs-ink: var(--jk-ink, #18181b);
  --ui-vs-muted: var(--jk-sub, #71717a);
  --ui-vs-focus: var(--jk-focus, #2563eb);
  --ui-vs-blue: var(--jk-blue, #2563eb);
  --ui-vs-green: var(--jk-green-text, #15803d);
  --ui-vs-amber: var(--jk-warm-text, #b45309);
  --ui-vs-red: var(--jk-red-text, #c81e1e);
  --ui-vs-primary: var(--jk-primary, #18181b);
  --ui-vs-on-primary: var(--jk-on-primary, #ffffff);
  --ui-vs-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-vs {
  --ui-vs-surface: var(--jk-surface, #18181b);
  --ui-vs-border: var(--jk-line-strong, #3f3f46);
  --ui-vs-ink: var(--jk-ink, #fafafa);
  --ui-vs-muted: var(--jk-sub, #a1a1aa);
  --ui-vs-focus: var(--jk-focus, #60a5fa);
  --ui-vs-blue: var(--jk-blue, #60a5fa);
  --ui-vs-green: var(--jk-green-text, #4ade80);
  --ui-vs-amber: var(--jk-warm-text, #fbbf24);
  --ui-vs-red: var(--jk-red-text, #f87171);
  --ui-vs-primary: var(--jk-primary, #fafafa);
  --ui-vs-on-primary: var(--jk-on-primary, #18181b);
  --ui-vs-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-vs {
  border: 1px solid var(--ui-vs-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-vs-surface);
  color: var(--ui-vs-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.ui-vs__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border-bottom: 1px solid var(--ui-vs-border);
}
.ui-vs__av {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  background: color-mix(in srgb, var(--ui-vs-muted) 14%, transparent);
  color: var(--ui-vs-muted);
  overflow: hidden;
}
.ui-vs__av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.ui-vs__px {
  display: grid;
  flex-shrink: 0;
  border-radius: var(--jk-radius-xs, 6px);
  overflow: hidden;
  width: 24px;
  height: 24px;
}
.ui-vs__pxrow { display: contents; }
.ui-vs__pxcell { aspect-ratio: 1; }
.ui-vs__titles {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  margin-right: auto;
}
.ui-vs__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-vs__sub {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-vs-muted);
}
.ui-vs__badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 3px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  flex-shrink: 0;
}
.ui-vs__bdot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.ui-vs__setwrap { position: relative; flex-shrink: 0; }
.ui-vs .ui-vs__setbtn {
  border: 1px solid var(--ui-vs-border);
  background: transparent;
  color: var(--ui-vs-muted);
  border-radius: var(--jk-radius-xs, 6px);
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.ui-vs .ui-vs__setbtn:hover { color: var(--ui-vs-ink); }
.ui-vs__menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 20;
  min-width: 180px;
  border: 1px solid var(--ui-vs-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-vs-surface);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.16);
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ui-vs__msec {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ui-vs-muted);
  padding: 4px 7px 2px;
}
.ui-vs .ui-vs__mitem {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--ui-vs-ink);
  font-size: var(--jk-text-caption, 11px);
  padding: 4px 7px;
  border-radius: var(--jk-radius-xs, 6px);
  cursor: pointer;
  text-align: left;
}
.ui-vs .ui-vs__mitem:hover { background: color-mix(in srgb, var(--ui-vs-muted) 10%, transparent); }
.ui-vs__mcheck { margin-left: auto; color: var(--ui-vs-focus); display: inline-flex; }
.ui-vs__transcript {
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-vs-border);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ui-vs__twho {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ui-vs-muted);
}
.ui-vs__ttext {
  margin: 0;
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1.5;
}
.ui-vs__cursor {
  display: inline-block;
  width: 7px;
  height: 13px;
  background: var(--ui-vs-primary);
  vertical-align: text-bottom;
  animation: vsblink 1s steps(1) infinite;
}
@keyframes vsblink { 50% { opacity: 0; } }
.ui-vs__lanes {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
}
.ui-vs__lane {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ui-vs__lname {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  width: 68px;
  flex-shrink: 0;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--ui-vs-muted);
}
.ui-vs__bars {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
  height: 24px;
  min-width: 0;
}
.ui-vs__bar {
  flex: 1;
  min-width: 1px;
  border-radius: 2px;
  background: color-mix(in srgb, var(--ui-vs-muted) 30%, transparent);
  transition: height 0.09s linear;
}
.ui-vs__stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 14px;
  padding: 7px 12px;
  border-top: 1px solid var(--ui-vs-border);
}
.ui-vs__big {
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.ui-vs__bignum {
  font-size: 19px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
.ui-vs__bigunit, .ui-vs__budget { white-space: nowrap; }
.ui-vs__bigunit { font-size: var(--jk-text-caption, 11px); color: var(--ui-vs-muted); }
.ui-vs__statlabel {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-vs-muted);
}
.ui-vs__budget {
  margin-left: auto;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  padding: 3px 7px;
  border-radius: var(--jk-radius-pill, 999px);
}
.ui-vs__foot {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-top: 1px solid var(--ui-vs-border);
}
.ui-vs__time {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  margin-right: auto;
}
.ui-vs .ui-vs__fbtn {
  border: 1px solid var(--ui-vs-border);
  background: transparent;
  color: var(--ui-vs-ink);
  border-radius: var(--jk-radius-xs, 6px);
  height: 24px;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 550;
  cursor: pointer;
}
.ui-vs .ui-vs__fbtn:hover { background: color-mix(in srgb, var(--ui-vs-muted) 10%, transparent); }
.ui-vs .ui-vs__fbtn[data-barge] {
  border-color: color-mix(in srgb, var(--ui-vs-amber-fill) 45%, var(--ui-vs-border));
  color: var(--ui-vs-amber);
}
@media (prefers-reduced-motion: reduce) {
  .ui-vs__cursor { animation: none; }
  .ui-vs__bar { transition: none; }
}
`;

export function VoiceCall({
  agent,
  title,
  subtitle,
  personName: givenName,
  personAvatar,
  status = "listening",
  turns,
  levels,
  initialLevels = [],
  startedAt,
  budgetMs = 800,
  paused: pausedProp,
  onPauseChange,
  onBargeIn,
  settings,
  showTranscript = true,
  labels,
  className,
}: VoiceCallProps) {
  const words = { ...LABELS, ...labels };
  const personName = givenName ?? words.you;
  const [hist, setHist] = useState<VoiceLevels[]>(() => [
    ...initialLevels,
  ]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pausedState, setPausedState] = useState(false);
  const [tick, setTick] = useState(0);
  const pausedRef = useRef(pausedState);
  const pauseStartRef = useRef<number | null>(null);
  const pausedTotalRef = useRef(0);
  const levelsRef = useRef(levels);
  levelsRef.current = levels;
  const paused = pausedProp ?? pausedState;
  pausedRef.current = paused;
  const held = paused || status === "ended";

  useEffect(() => {
    if (status === "ended") return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      const lv = levelsRef.current;
      setHist((h) => {
        const next = [...h, { person: lv?.person, agent: lv?.agent }];
        return next.length > VS_BARS ? next.slice(next.length - VS_BARS) : next;
      });
    }, VS_SAMPLE_MS);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (startedAt === undefined || held) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [startedAt, held]);

  // The host may pause on its own, so the time spent held is counted here and not in the button.
  useEffect(() => {
    if (!held) return;
    const from = Date.now();
    pauseStartRef.current = from;
    return () => {
      pausedTotalRef.current += Date.now() - from;
      pauseStartRef.current = null;
    };
  }, [held]);

  const elapsed =
    startedAt !== undefined
      ? Math.max(
          0,
          (held
            ? (pauseStartRef.current ?? Date.now())
            : Date.now()) - startedAt - pausedTotalRef.current,
        )
      : 0;
  void tick;

  const menuRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menuOpen]);

  const togglePause = () => {
    const next = !paused;
    if (pausedProp === undefined) setPausedState(next);
    onPauseChange?.(next);
  };

  const lastTurn = turns.length ? turns[turns.length - 1] : undefined;
  const agentTurns = turns.filter(
    (t) => t.speaker === "agent" && (t.responseMs ?? t.latency) !== undefined,
  );
  const lastAgentTurn = agentTurns[agentTurns.length - 1];
  const lastMs = lastAgentTurn?.responseMs ?? lastAgentTurn?.latency;
  const p50 = vsP50(
    agentTurns.map((t) => t.responseMs ?? t.latency ?? 0),
  );
  const overBudget = lastMs !== undefined && lastMs > budgetMs;
  const statusColor = VS_STATUS[status];
  const agentColor = agent.color ?? "var(--ui-vs-blue)";
  const bars =
    hist.length >= VS_BARS
      ? hist
      : [
          ...Array<VoiceLevels>(VS_BARS - hist.length).fill({}),
          ...hist,
        ];

  const personBar = (lv: VoiceLevels) =>
    Math.max(2, Math.min(1, lv.person ?? 0) * 26);
  const agentBar = (lv: VoiceLevels) =>
    Math.max(2, Math.min(1, lv.agent ?? 0) * 26);

  return (
    <div className={cn("ui-vs", className)}>
      <style href="ui-vs" precedence="default">
        {VS_CSS}
      </style>
      <div className="ui-vs__head">
        {personAvatar ? (
          <span className="ui-vs__av">
            <img src={personAvatar} alt={personName} />
          </span>
        ) : (
          <span className="ui-vs__av">
            {personName.trim().charAt(0).toUpperCase() || "?"}
          </span>
        )}
        <span
          className="ui-vs__px"
          style={{
            gridTemplateColumns: "repeat(4, 1fr)",
            background: `color-mix(in srgb, ${agentColor} 12%, transparent)`,
          }}
        >
          {vsPixelRows(agent.id).flatMap((row, y) =>
            row.split("").map((bit, x) => (
              <span
                key={`${y}-${x}`}
                className="ui-vs__pxcell"
                style={{ background: bit === "1" ? agentColor : "transparent" }}
              />
            )),
          )}
        </span>
        <span className="ui-vs__titles">
          <span className="ui-vs__title">{title ?? agent.name}</span>
          {subtitle ? (
            <span className="ui-vs__sub">{subtitle}</span>
          ) : null}
        </span>
        <span
          className="ui-vs__badge"
          style={{
            background: `color-mix(in srgb, ${statusColor} 13%, transparent)`,
            color: statusColor,
          }}
        >
          <span className="ui-vs__bdot" style={{ background: statusColor }} />
          {words.states[status]}
        </span>
        {settings?.length ? (
          <span
            className="ui-vs__setwrap"
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !menuOpen) return;
              event.stopPropagation();
              setMenuOpen(false);
              event.currentTarget.querySelector("button")?.focus();
            }}
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
            }}
            ref={menuRef}
          >
            <button
              type="button"
              className="ui-vs__setbtn"
              aria-label={words.settings}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <Settings2 size={13} />
            </button>
            {menuOpen ? (
              <div className="ui-vs__menu">
                {settings.map((sec, si) => (
                  <div key={si} style={{ display: "contents" }}>
                    {sec.title ? (
                      <span className="ui-vs__msec">{sec.title}</span>
                    ) : null}
                    {sec.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="ui-vs__mitem"
                        aria-pressed={item.checked}
                        onClick={() => {
                          item.onSelect?.();
                          setMenuOpen(false);
                        }}
                      >
                        {item.icon}
                        {item.label}
                        {item.checked ? (
                          <span className="ui-vs__mcheck">
                            <Check size={12} />
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ) : null}
          </span>
        ) : null}
      </div>
      {showTranscript && lastTurn ? (
        <div className="ui-vs__transcript">
          <span className="ui-vs__twho">
            {lastTurn.speaker === "agent" ? agent.name : personName}
            {lastTurn.interrupted ? ` · ${words.interrupted}` : ""}
          </span>
          <p className="ui-vs__ttext">
            {lastTurn.text}
            {status === "speaking" && lastTurn.speaker === "agent" ? (
              <span className="ui-vs__cursor" />
            ) : null}
          </p>
        </div>
      ) : null}
      <div className="ui-vs__lanes">
        <div className="ui-vs__lane">
          <span className="ui-vs__lname">{personName}</span>
          <span className="ui-vs__bars">
            {bars.map((lv, i) => (
              <span
                key={i}
                className="ui-vs__bar"
                style={{
                  height: `${personBar(lv)}px`,
                  background:
                    status === "listening"
                      ? "color-mix(in srgb, var(--ui-vs-green) 55%, transparent)"
                      : undefined,
                }}
              />
            ))}
          </span>
        </div>
        <div className="ui-vs__lane">
          <span className="ui-vs__lname" style={{ color: agentColor }}>
            {agent.name}
          </span>
          <span className="ui-vs__bars">
            {bars.map((lv, i) => (
              <span
                key={i}
                className="ui-vs__bar"
                style={{
                  height: `${agentBar(lv)}px`,
                  background:
                    status === "speaking" || status === "thinking"
                      ? `color-mix(in srgb, ${agentColor} 55%, transparent)`
                      : undefined,
                }}
              />
            ))}
          </span>
        </div>
      </div>
      <div className="ui-vs__stats">
        <span className="ui-vs__big">
          <span
            className="ui-vs__bignum"
            style={overBudget ? { color: "var(--ui-vs-red)" } : undefined}
          >
            {lastMs !== undefined ? Math.round(lastMs) : "–"}
          </span>
          <span className="ui-vs__bigunit">ms</span>
        </span>
        <span className="ui-vs__statlabel">{words.response}</span>
        <span className="ui-vs__big">
          <span className="ui-vs__bignum" style={{ fontSize: 16 }}>
            {p50 !== null ? p50 : "–"}
          </span>
          <span className="ui-vs__bigunit">ms {words.median}</span>
        </span>
        <span
          className="ui-vs__budget"
          style={
            overBudget
              ? {
                  background: "color-mix(in srgb, var(--ui-vs-red) 13%, transparent)",
                  color: "var(--ui-vs-red)",
                }
              : {
                  background: "color-mix(in srgb, var(--ui-vs-muted) 12%, transparent)",
                  color: "var(--ui-vs-muted)",
                }
          }
        >
          {overBudget ? words.overBudget : words.budget(budgetMs)}
        </span>
      </div>
      <div className="ui-vs__foot">
        <span className="ui-vs__time">
          {startedAt !== undefined ? vsFmt(elapsed) : "00:00"}
        </span>
        {status === "speaking" && onBargeIn ? (
          <button
            type="button"
            className="ui-vs__fbtn"
            data-barge=""
            onClick={onBargeIn}
          >
            <MicOff size={12} />
            {words.bargeIn}
          </button>
        ) : null}
        <button
          type="button"
          className="ui-vs__fbtn"
          onClick={togglePause}
          disabled={status === "ended"}
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
          {paused ? words.resume : words.pause}
        </button>
      </div>
    </div>
  );
}
