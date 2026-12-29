"use client";

import { useState, type KeyboardEvent, type SVGProps } from "react";
// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Lock = (props: IconProps) => <Icon {...props}><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Icon>;
const LockOpen = (props: IconProps) => <Icon {...props}><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type AutonomyLevel = 0 | 1 | 2;

export type ActionRisk = "safe" | "risky" | "destructive";

export type AgentAction = {
  id: string;
  label: string;
  detail?: string;
  /** Destructive actions ask at every level. */
  risk: ActionRisk;
  icon?: string;
};

export type AutonomyScaleProps = {
  actions: AgentAction[];
  level?: AutonomyLevel;
  defaultLevel?: AutonomyLevel;
  onLevelChange?: (level: AutonomyLevel) => void;
  pinned?: string[];
  defaultPinned?: string[];
  onPinnedChange?: (pinned: string[]) => void;
  labels?: Partial<AutonomyScaleLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type AutonomyScaleLabels = {
  title: string;
  subtitle: string;
  stops: [label: string, hint: string][];
  risks: Record<ActionRisk, string>;
  runs: string;
  asks: string;
  lock: (action: string) => string;
};

const LABELS: AutonomyScaleLabels = {
  title: "Agent permissions",
  subtitle: "What it may do without asking you",
  stops: [["Always ask", "Every action waits for you"], ["If risky", "Safe actions run, risky ones ask"], ["Full auto", "Everything runs but destructive actions"]],
  risks: { safe: "Safe", risky: "Risky", destructive: "Destructive" },
  runs: "Runs on its own",
  asks: "Asks you first",
  lock: (action) => `Always ask for ${action}`,
};

const LEVELS: AutonomyLevel[] = [0, 1, 2];
const RISKS: ActionRisk[] = ["safe", "risky", "destructive"];

/** Arrow keys, Home and End move the choice, as in any radio group. */
function moveChoice(event: KeyboardEvent<HTMLElement>) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
  const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key];
  const to = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : step ? (at + step + items.length) % items.length : -1;
  if (at < 0 || to < 0) return;
  event.preventDefault();
  items[to]!.focus();
  items[to]!.click();
}

const ADIAL_CSS = `
.ui-adial, .ui-adial * { box-sizing: border-box; }
:where(.ui-adial :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-adial {
  width: 100%;
  --ui-adial-surface: var(--jk-surface, #ffffff);
  --ui-adial-soft: var(--jk-fill, #f4f4f5);
  --ui-adial-border: var(--jk-line-strong, #e4e4e7);
  --ui-adial-ink: var(--jk-ink, #18181b);
  --ui-adial-muted: var(--jk-sub, #71717a);
  --ui-adial-green: var(--jk-green-text, #15803d);
  --ui-adial-green-fill: var(--jk-green, #0abe3a);
  --ui-adial-amber: var(--jk-warm-text, #b45309);
  --ui-adial-amber-fill: var(--jk-yellow, #f9b000);
  --ui-adial-red: var(--jk-red-text, #c81e1e);
  --ui-adial-red-fill: var(--jk-red, #f44712);
  --ui-adial-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-adial-amber-tint: var(--jk-warm-tint, #fff3d6);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-adial {
  --ui-adial-surface: var(--jk-surface, #18181b);
  --ui-adial-soft: var(--jk-fill, #27272a);
  --ui-adial-border: var(--jk-line-strong, #3f3f46);
  --ui-adial-ink: var(--jk-ink, #fafafa);
  --ui-adial-muted: var(--jk-sub, #a1a1aa);
  --ui-adial-green: var(--jk-green-text, #4ade80);
  --ui-adial-green-fill: var(--jk-green, #0abe3a);
  --ui-adial-amber: var(--jk-warm-text, #fbbf24);
  --ui-adial-amber-fill: var(--jk-yellow, #f9b000);
  --ui-adial-red: var(--jk-red-text, #f87171);
  --ui-adial-red-fill: var(--jk-red, #f44712);
  --ui-adial-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-adial-amber-tint: var(--jk-warm-tint, #332a12);
}
.ui-adial {
  color: var(--ui-adial-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  max-width: 480px;
}
.ui-adial__card { border: 1px solid var(--ui-adial-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-adial-surface); padding: 12px 14px 10px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.ui-adial__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-adial__subtitle { margin-top: 2px; font-size: var(--jk-text-caption, 11px); color: var(--ui-adial-muted); }
.ui-adial__dial { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-top: 14px; border: 0; border-radius: var(--jk-radius, 10px); background: var(--ui-adial-soft); padding: 3px; }
.ui-adial .ui-adial__stop { border: 0; border-radius: var(--jk-radius-s, 8px); background: transparent; font: inherit; padding: 4px 4px; cursor: pointer; display: grid; gap: 2px; justify-items: center; color: var(--ui-adial-muted); transition: background 0.15s ease, color 0.15s ease; align-content: center; }
.ui-adial .ui-adial__stop:hover { color: var(--ui-adial-ink); }
.ui-adial .ui-adial__stop--on { background: var(--ui-adial-surface); color: var(--ui-adial-ink); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08); }
.ui-adial__stopname { font-size: var(--jk-text-small, 12.5px); font-weight: 700; }
.ui-adial__stophint { font-size: var(--jk-text-caption, 11px); line-height: 1.35; text-align: center; word-break: keep-all; }
.ui-adial__stop--on .ui-adial__stophint { color: var(--ui-adial-muted); }
.ui-adial__actions { margin-top: 14px; display: grid; gap: 2px; }
.ui-adial__action { display: flex; align-items: center; gap: 7px; padding: 6px 8px; border-radius: var(--jk-radius, 10px); }
.ui-adial__action:hover { background: var(--ui-adial-soft); }
.ui-adial__aicon { width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); border: 0; background: var(--ui-adial-soft); display: grid; place-items: center; font-size: var(--jk-text-caption, 11px); flex: none; }
.ui-adial__ainfo { min-width: 0; flex: 1; }
.ui-adial__alabel { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-adial__adetail { font-size: var(--jk-text-caption, 11px); color: var(--ui-adial-muted); margin-top: 1px; }
.ui-adial__astatus { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; flex: none; transition: color 0.25s ease; padding: 2px 7px; border-radius: var(--jk-radius-pill, 999px); }
.ui-adial__astatus--run { color: var(--ui-adial-green); background: var(--ui-adial-green-tint); }
.ui-adial__astatus--ask { color: var(--ui-adial-amber); background: var(--ui-adial-amber-tint); }
.ui-adial .ui-adial__alock { border: 0; background: none; padding: 4px; border-radius: var(--jk-radius-xs, 6px); cursor: pointer; color: var(--ui-adial-muted); display: grid; place-items: center; flex: none; }
.ui-adial .ui-adial__alock:hover { background: var(--ui-adial-soft); color: var(--ui-adial-ink); }
.ui-adial__alock svg { width: 13px; height: 13px; }
.ui-adial .ui-adial__alock:disabled { cursor: default; background: none; }
.ui-adial .ui-adial__alock--on { color: var(--ui-adial-ink); }
.ui-adial__riskdot { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); flex: none; }
.ui-adial__riskdot--safe { background: var(--ui-adial-green-fill); }
.ui-adial__riskdot--risky { background: var(--ui-adial-amber-fill); }
.ui-adial__riskdot--destructive { background: var(--ui-adial-red-fill); }
.ui-adial__legend { display: flex; gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--ui-adial-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-adial-muted); }
.ui-adial__legenditem { display: inline-flex; align-items: center; gap: 4px; }
@media (prefers-reduced-motion: reduce) {
  .ui-adial * { animation: none !important; transition: none !important; }
}
`;

export function AutonomyScale({
  actions,
  level,
  defaultLevel = 1,
  onLevelChange,
  pinned,
  defaultPinned = [],
  onPinnedChange,
  labels,
  className,
}: AutonomyScaleProps) {
  const text = { ...LABELS, ...labels };
  const [innerLevel, setInnerLevel] = useState<AutonomyLevel>(defaultLevel);
  const [innerPinned, setInnerPinned] = useState<string[]>(defaultPinned);
  const cur = level ?? innerLevel;
  const pins = pinned ?? innerPinned;

  const pickLevel = (l: AutonomyLevel) => {
    setInnerLevel(l);
    onLevelChange?.(l);
  };

  const togglePin = (id: string) => {
    const next = pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id];
    setInnerPinned(next);
    onPinnedChange?.(next);
  };

  const runs = (a: AgentAction) => {
    if (a.risk === "destructive" || pins.includes(a.id)) return false;
    if (cur === 2) return true;
    if (cur === 1) return a.risk === "safe";
    return false;
  };

  return (
    <div className={cn("ui-adial", className)}>
      <style href="ui-adial" precedence="default">
        {ADIAL_CSS}
      </style>
      <div className="ui-adial__card">
        <div className="ui-adial__title">{text.title}</div>
        <div className="ui-adial__subtitle">{text.subtitle}</div>
        <div className="ui-adial__dial" role="radiogroup" onKeyDown={moveChoice} aria-label={text.title}>
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={level === cur}
              tabIndex={level === cur ? 0 : -1}
              className={cn("ui-adial__stop", level === cur && "ui-adial__stop--on")}
              onClick={() => pickLevel(level)}
            >
              <span className="ui-adial__stopname">{text.stops[level]?.[0]}</span>
              {level === cur && <span className="ui-adial__stophint">{text.stops[level]?.[1]}</span>}
            </button>
          ))}
        </div>
        <div className="ui-adial__actions">
          {actions.map((a) => {
            const run = runs(a);
            const fixed = a.risk === "destructive";
            const locked = fixed || pins.includes(a.id);
            return (
              <div key={a.id} className="ui-adial__action">
                <span className="ui-adial__aicon">{a.icon ?? "◆"}</span>
                <div className="ui-adial__ainfo">
                  <div className="ui-adial__alabel">{a.label}</div>
                  {a.detail && <div className="ui-adial__adetail">{a.detail}</div>}
                </div>
                <span className={cn("ui-adial__riskdot", `ui-adial__riskdot--${a.risk}`)} role="img" aria-label={text.risks[a.risk]} title={text.risks[a.risk]} />
                <span className={cn("ui-adial__astatus", run ? "ui-adial__astatus--run" : "ui-adial__astatus--ask")}>
                  {run ? text.runs : text.asks}
                </span>
                <button
                  type="button"
                  className={cn("ui-adial__alock", locked && "ui-adial__alock--on")}
                  onClick={() => togglePin(a.id)}
                  aria-label={text.lock(a.label)}
                  aria-pressed={locked}
                  disabled={fixed}
                  title={text.lock(a.label)}
                >
                  {locked ? <Lock /> : <LockOpen />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="ui-adial__legend">
          {RISKS.map((risk) => (
            <span key={risk} className="ui-adial__legenditem">
              <span className={cn("ui-adial__riskdot", `ui-adial__riskdot--${risk}`)} /> {text.risks[risk]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
