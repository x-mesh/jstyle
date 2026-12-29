"use client";

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowUpDown = (props: IconProps) => <Icon {...props}><path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" /></Icon>;
const ArrowUpRight = (props: IconProps) => <Icon {...props}><path d="M7 7h10v10" /><path d="M7 17 17 7" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Clock = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Icon>;
const Eye = (props: IconProps) => <Icon {...props}><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></Icon>;
const Keyboard = (props: IconProps) => <Icon {...props}><path d="M10 8h.01" /><path d="M12 12h.01" /><path d="M14 8h.01" /><path d="M16 12h.01" /><path d="M18 8h.01" /><path d="M6 8h.01" /><path d="M7 16h10" /><path d="M8 12h.01" /><rect width="20" height="16" x="2" y="4" rx="2" /></Icon>;
const List = (props: IconProps) => <Icon {...props}><path d="M3 5h.01" /><path d="M3 12h.01" /><path d="M3 19h.01" /><path d="M8 5h13" /><path d="M8 12h13" /><path d="M8 19h13" /></Icon>;
const MousePointerClick = (props: IconProps) => <Icon {...props}><path d="M14 4.1 12 6" /><path d="m5.1 8-2.9-.8" /><path d="m6 12-1.9 2" /><path d="M7.2 2.2 8 5.1" /><path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type UseStep = {
  id: string;
  label: string;
  detail?: string;
  kind?: "open" | "click" | "type" | "select" | "scroll" | "wait" | "check";
};

export type ScreenControlProps = {
  agent?: { id?: string; name: string; color?: string };
  model?: { name: string; logo?: ReactNode };
  url?: string;
  steps: UseStep[];
  current?: number;
  status?: "done" | "failed" | "running";
  cursor?: { x: number; y: number; click?: number };
  control?: "agent" | "you";
  onTakeOver?: () => void;
  onHandBack?: () => void;
  children?: ReactNode;
  title?: string;
  labels?: Partial<ScreenControlLabels>;
  className?: string;
};

const STEP_ICON: Record<NonNullable<UseStep["kind"]>, ReactNode> = {
  open: <ArrowUpRight size={10} />,
  click: <MousePointerClick size={10} />,
  type: <Keyboard size={10} />,
  select: <List size={10} />,
  scroll: <ArrowUpDown size={10} />,
  wait: <Clock size={10} />,
  check: <Eye size={10} />,
};

function markCells(id: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cells: number[] = [];
  for (let i = 0; i < 16; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    cells.push(((h >>> 16) & 1) as number);
  }
  return cells;
}

const CU_CSS = `
.ui-cu, .ui-cu * { box-sizing: border-box; }
:where(.ui-cu :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cu {
  width: 100%;
  --ui-cu-surface: var(--jk-surface, #ffffff);
  --ui-cu-soft: var(--jk-fill, #f4f4f5);
  --ui-cu-border: var(--jk-line-strong, #e4e4e7);
  --ui-cu-ink: var(--jk-ink, #18181b);
  --ui-cu-muted: var(--jk-sub, #71717a);
  --ui-cu-focus: var(--jk-focus, #2563eb);
  --ui-cu-blue: var(--jk-blue, #2563eb);
  --ui-cu-green: var(--jk-green-text, #15803d);
  --ui-cu-green-fill: var(--jk-green, #0abe3a);
  --ui-cu-amber: var(--jk-warm-text, #b45309);
  --ui-cu-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cu-red: var(--jk-red-text, #c81e1e);
  --ui-cu-red-fill: var(--jk-red, #f44712);
  --ui-cu-primary: var(--jk-primary, #18181b);
  --ui-cu-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cu {
  --ui-cu-surface: var(--jk-surface, #18181b);
  --ui-cu-soft: var(--jk-fill, #27272a);
  --ui-cu-border: var(--jk-line-strong, #3f3f46);
  --ui-cu-ink: var(--jk-ink, #fafafa);
  --ui-cu-muted: var(--jk-sub, #a1a1aa);
  --ui-cu-focus: var(--jk-focus, #60a5fa);
  --ui-cu-blue: var(--jk-blue, #60a5fa);
  --ui-cu-green: var(--jk-green-text, #4ade80);
  --ui-cu-green-fill: var(--jk-green, #0abe3a);
  --ui-cu-amber: var(--jk-warm-text, #fbbf24);
  --ui-cu-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cu-red: var(--jk-red-text, #f87171);
  --ui-cu-red-fill: var(--jk-red, #f44712);
  --ui-cu-primary: var(--jk-primary, #fafafa);
  --ui-cu-on-primary: var(--jk-on-primary, #18181b);
}
.ui-cu {
  --ui-cu-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  container-type: inline-size;
  display: block;
  color: var(--ui-cu-ink);
  font-family: ui-sans-serif, system-ui, sans-serif;
}
.ui-cu__frame { border: 1px solid var(--ui-cu-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-cu-surface); overflow: hidden; box-shadow: 0 8px 24px rgb(0 0 0 / 0.08); }
.ui-cu__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 10px; border-bottom: 1px solid var(--ui-cu-border); background: var(--ui-cu-soft); }
.ui-cu__dots { display: flex; gap: 4px; flex: none; }
.ui-cu__dots i { width: 9px; height: 9px; border-radius: var(--jk-radius-pill, 999px); }
.ui-cu__dots i:nth-child(1) { background: var(--ui-cu-red-fill); }
.ui-cu__dots i:nth-child(2) { background: var(--ui-cu-amber-fill); }
.ui-cu__dots i:nth-child(3) { background: var(--ui-cu-green-fill); }
.ui-cu__addr { flex: 1 1 140px; min-width: 0; font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cu-mono); color: var(--ui-cu-muted); background: var(--ui-cu-surface); border: 1px solid var(--ui-cu-border); border-radius: var(--jk-radius-xs, 6px); padding: 3px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cu__who { display: flex; align-items: center; gap: 5px; flex: none; font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-cu__pix { display: grid; grid-template-columns: repeat(4, 3px); grid-auto-rows: 3px; gap: 0.5px; }
.ui-cu__pix i { border-radius: 0.5px; }
.ui-cu__model { display: flex; align-items: center; gap: 4px; color: var(--ui-cu-muted); font-weight: 500; }
.ui-cu__model svg, .ui-cu__model img { width: 12px; height: 12px; }
.ui-cu__ctrl { display: flex; align-items: center; gap: 5px; flex: none; }
.ui-cu .ui-cu__ctrlbtn {
  font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 600; cursor: pointer;
  border: 1px solid var(--ui-cu-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 9px;
  background: var(--ui-cu-surface); color: var(--ui-cu-ink);
  transition: border-color 0.15s, background 0.15s;
}
.ui-cu .ui-cu__ctrlbtn:hover { border-color: var(--ui-cu-primary); }
.ui-cu .ui-cu__ctrlbtn:focus-visible { outline: 2px solid var(--ui-cu-focus); outline-offset: 1px; }
.ui-cu .ui-cu__ctrlbtn--you { background: var(--ui-cu-primary); border-color: var(--ui-cu-primary); color: white; }
.ui-cu__body { position: relative; aspect-ratio: 5 / 2; overflow: hidden; background: var(--ui-cu-soft); }
@container (max-width: 520px) {
  .ui-cu__body { aspect-ratio: 16 / 10; }
}
.ui-cu__page { position: absolute; inset: 0; display: block; }
.ui-cu__page img, .ui-cu__page video, .ui-cu__page canvas { width: 100%; height: 100%; object-fit: cover; display: block; }
.ui-cu__page > * { width: 100%; height: 100%; }
.ui-cu__cursor {
  position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none;
  transform: translate(-2px, -2px);
  transition: left 0.6s cubic-bezier(0.3, 0.7, 0.4, 1), top 0.6s cubic-bezier(0.3, 0.7, 0.4, 1), opacity 0.3s;
}
.ui-cu__cursor--you { opacity: 0.25; }
.ui-cu__cursor svg { display: block; width: 16px; height: 16px; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.35)); }
.ui-cu__cname {
  position: absolute; left: 14px; top: 12px; white-space: nowrap;
  font-size: var(--jk-text-caption, 11px); font-weight: 600; color: white; background: rgb(0 0 0 / 0.72);
  border-radius: 5px; padding: 2px 6px;
}
.ui-cu__ring {
  position: absolute; left: -9px; top: -9px; width: 22px; height: 22px; border-radius: var(--jk-radius-pill, 999px);
  border: 2px solid currentColor; opacity: 0;
}
.ui-cu__ring--on { animation: ui-cu-pulse 0.5s ease-out; }
@keyframes ui-cu-pulse {
  0% { transform: scale(0.4); opacity: 0.9; }
  100% { transform: scale(1.6); opacity: 0; }
}
.ui-cu__steps { list-style: none; margin: 0; padding: 0 0; border-top: 1px solid var(--ui-cu-border); background: var(--ui-cu-surface); }
.ui-cu__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-cu__step {
  display: flex; align-items: center; gap: 6px; padding: 4px 10px;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-cu-muted);
  border-bottom: 1px solid var(--ui-cu-border);
}
.ui-cu__step:last-child { border-bottom: none; }
.ui-cu__step--on { color: var(--ui-cu-ink); background: var(--ui-cu-soft); }
.ui-cu__step--on:not(.ui-cu__step--failed) .ui-cu__slabel {
  background: linear-gradient(90deg, var(--ui-cu-ink) 0%, var(--ui-cu-muted) 45%, var(--ui-cu-ink) 90%);
  background-size: 220% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: ui-cu-shimmer 1.6s linear infinite;
}
@keyframes ui-cu-shimmer {
  0% { background-position: 120% 0; }
  100% { background-position: -120% 0; }
}
.ui-cu__sicon {
  flex: none; width: 16px; height: 16px; display: grid; place-items: center;
  font-size: var(--jk-text-caption, 11px); border: 1px solid var(--ui-cu-border); border-radius: 5px; background: var(--ui-cu-surface);
}
.ui-cu__step--done .ui-cu__sicon { color: var(--ui-cu-green); border-color: color-mix(in srgb, var(--ui-cu-green-fill) 40%, var(--ui-cu-border)); }
.ui-cu__step--failed .ui-cu__sicon { color: var(--ui-cu-red); border-color: color-mix(in srgb, var(--ui-cu-red-fill) 40%, var(--ui-cu-border)); }
.ui-cu__slabel { font-weight: 500; }
.ui-cu__sdetail { font-family: var(--ui-cu-mono); font-size: var(--jk-text-caption, 11px); opacity: 0.8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cu__foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 10px; border-top: 1px solid var(--ui-cu-border); background: var(--ui-cu-soft); }
.ui-cu__state { font-size: var(--jk-text-caption, 11px); font-weight: 600; display: flex; align-items: center; gap: 4px; }
.ui-cu__state i { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cu-muted); }
.ui-cu__state--running i { background: var(--ui-cu-green-fill); animation: ui-cu-blink 1.2s ease-in-out infinite; }
.ui-cu__state--failed i { background: var(--ui-cu-red-fill); }
.ui-cu__state--done i { background: var(--ui-cu-blue); }
@keyframes ui-cu-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-cu__count { font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cu-mono); color: var(--ui-cu-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-cu__cursor { transition: opacity 0.3s; }
  .ui-cu__step--on:not(.ui-cu__step--failed) .ui-cu__slabel { animation: none; color: var(--ui-cu-ink); background: none; -webkit-background-clip: border-box; background-clip: border-box; }
  .ui-cu__state--running i, .ui-cu__ring--on { animation: none; }
}
`;

/** Every text the component writes itself. */
export type ScreenControlLabels = {
  title: string;
  agent: string;
  takeOver: string;
  handBack: string;
  status: Record<NonNullable<ScreenControlProps["status"]>, string>;
  next: string;
  yours: string;
};

const LABELS: ScreenControlLabels = {
  title: "Computer use",
  agent: "Browser agent",
  takeOver: "Take over",
  handBack: "Hand back",
  status: { running: "Running", done: "Done", failed: "Failed" },
  next: "Not started",
  yours: "You have the screen",
};

function renderPix(id: string, color: string) {
  const cells = markCells(id);
  return (
    <span className="ui-cu__pix" aria-hidden>
      {cells.map((v, i) => (
        <i key={i} style={{ background: v === 1 ? color : "transparent" }} />
      ))}
    </span>
  );
}

export function ScreenControl({
  agent,
  model,
  url,
  steps,
  current = 0,
  status = "running",
  cursor,
  control = "agent",
  onTakeOver,
  onHandBack,
  children,
  title,
  labels,
  className,
}: ScreenControlProps) {
  const words = { ...LABELS, ...labels };
  const aName = agent?.name ?? words.agent;
  const aId = agent?.id ?? aName;
  const aColor = agent?.color ?? "#3b82f6";
  const you = control === "you";
  const [pulse, setPulse] = useState(0);
  const prevClick = useRef<number | undefined>(undefined);

  useEffect(() => {
    const c = cursor?.click;
    if (c !== undefined && c !== prevClick.current) setPulse((p) => p + 1);
    prevClick.current = c;
  }, [cursor?.click]);

  const doneAll = status === "done" || current >= steps.length;
  const doneCount = doneAll ? steps.length : Math.max(0, current);
  const clamp = (n: number) => Math.min(100, Math.max(0, n));

  return (
    <section className={cn("ui-cu", className)} aria-label={title ?? words.title}>
      <style href="ui-cu" precedence="default">{CU_CSS}</style>
      <div className="ui-cu__frame">
        <div className="ui-cu__bar">
          <span className="ui-cu__dots" aria-hidden>
            <i /><i /><i />
          </span>
          <span className="ui-cu__addr" title={url}>{url ?? ""}</span>
          <span className="ui-cu__who">
            {renderPix(aId, aColor)}
            <span>{aName}</span>
            {model !== undefined && (
              <span className="ui-cu__model">
                {model.logo}
                {model.name}
              </span>
            )}
          </span>
          <span className="ui-cu__ctrl">
            {you && onHandBack !== undefined ? (
              <button type="button" className="ui-cu__ctrlbtn ui-cu__ctrlbtn--you" onClick={onHandBack}>
                {words.handBack}
              </button>
            ) : !you && onTakeOver !== undefined ? (
              <button type="button" className="ui-cu__ctrlbtn" onClick={onTakeOver}>
                {words.takeOver}
              </button>
            ) : null}
          </span>
        </div>
        <div className="ui-cu__body">
          <div className="ui-cu__page" inert={!you}>{children}</div>
          {cursor !== undefined && (
            <div
              className={cn("ui-cu__cursor", you && "ui-cu__cursor--you")}
              style={{ left: `${clamp(cursor.x)}%`, top: `${clamp(cursor.y)}%` }}
              aria-hidden
            >
              {pulse > 0 && <span key={pulse} className="ui-cu__ring ui-cu__ring--on" style={{ color: aColor }} />}
              <svg viewBox="0 0 16 16">
                <path d="M2 1 L2 12.5 L5 9.8 L7 14.5 L9.2 13.5 L7.2 9 L11.5 8.6 Z" fill={aColor} stroke="#fff" strokeWidth="1" />
              </svg>
              <span className="ui-cu__cname" style={cursor.x > 70 ? { left: "auto", right: 10 } : undefined}>{aName}</span>
            </div>
          )}
        </div>
        <ol className="ui-cu__steps">
          {steps.map((s, i) => {
            const isDone = i < doneCount;
            const isOn = !doneAll && i === current;
            const isFailed = isOn && status === "failed";
            return (
              <li
                key={s.id}
                aria-current={isOn ? "step" : undefined}
                className={cn("ui-cu__step", isDone && "ui-cu__step--done", isFailed && "ui-cu__step--failed", isOn && "ui-cu__step--on")}
              >
                <span className="ui-cu__sicon" aria-hidden>{isDone ? <Check size={10} /> : isFailed ? <X size={10} /> : STEP_ICON[s.kind ?? "click"]}</span>
                <span className="ui-cu__slabel">{s.label}</span>
                {s.detail !== undefined && <span className="ui-cu__sdetail">{s.detail}</span>}
                <span className="ui-cu__sr">{isDone ? words.status.done : isFailed ? words.status.failed : isOn ? words.status.running : words.next}</span>
              </li>
            );
          })}
        </ol>
        <div className="ui-cu__foot">
          <span className={cn("ui-cu__state", `ui-cu__state--${status}`)} role="status">
            <i aria-hidden />
            {words.status[status]}
            {you && ` · ${words.yours}`}
          </span>
          <span className="ui-cu__count">{doneCount}/{steps.length}</span>
        </div>
      </div>
    </section>
  );
}
