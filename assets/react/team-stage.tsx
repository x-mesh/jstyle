"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Ban = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M4.929 4.929 19.07 19.071" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const CircleDollarSign = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 18V6" /></Icon>;
const Clock = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Icon>;
const MessageSquareText = (props: IconProps) => <Icon {...props}><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /><path d="M7 11h10" /><path d="M7 15h6" /><path d="M7 7h8" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const RotateCw = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></Icon>;
const Send = (props: IconProps) => <Icon {...props}><path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z" /><path d="M20.7 3.3 9.34 14.66" /></Icon>;
const ThumbsDown = (props: IconProps) => <Icon {...props}><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88" /><path d="M17 14V2" /></Icon>;
const ThumbsUp = (props: IconProps) => <Icon {...props}><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88" /><path d="M7 10v12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type CrewStatus =
  | "active"
  | "idle"
  | "paused"
  | "waiting"
  | "done"
  | "failed";

export type CrewTool = { logo?: ReactNode; name: string };

export type CrewAgent = {
  id: string;
  name: string;
  /** The model under its name. */
  model?: string;
  status?: CrewStatus;
  /** One line – what it's doing, or resting, what it did last. */
  activity?: string;
  /** How full its context window is, 0–1. */
  context?: number;
  contextLimit?: number;
  tools?: CrewTool[];
  /** The last thing it was handed. */
  last?: { from: string; text: string };
  /** In the details: what it was asked. */
  task?: string;
  modelLogo?: ReactNode;
  /** Epoch ms; usage time counts while it works. */
  started?: number;
  ended?: number;
  cost?: number;
  /** A mark instead of its pixel pattern. */
  logo?: ReactNode;
  children?: CrewAgent[];
};

export type CrewHandoff = {
  id: string;
  from: string;
  to: string;
  label?: string;
};

export type CrewProject = {
  id: string;
  name: string;
  working?: number;
  needsYou?: number;
};

export type CrewSteerAction =
  | "message"
  | "pause"
  | "stop"
  | "resume"
  | "approve"
  | "decline"
  | "retry";

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A 5×5 pixel mark derived from the agent id. */
function pixelCells(id: string): boolean[] {
  const h = hashString(id);
  const cells: boolean[] = [];
  for (let i = 0; i < 25; i++) {
    cells.push(((h >> i) ^ (h >>> (i % 13))) & 1 ? true : false);
  }
  return cells;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

function defaultFormatCost(amount: number): string {
  if (amount > 0 && amount < 0.01) return "<$0.01";
  return `$${amount.toFixed(2)}`;
}

function useTick(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  return now;
}

const CREW_PALETTE = [
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#f97316",
  "#14b8a6",
  "#eab308",
];

function agentColor(id: string): string {
  return CREW_PALETTE[hashString(id) % CREW_PALETTE.length]!;
}

type CrewNode = { agent: CrewAgent; parent?: string; depth: number };

function flatten(root: CrewAgent, parent?: string, depth = 0): CrewNode[] {
  const out: CrewNode[] = [{ agent: root, parent, depth }];
  for (const c of root.children ?? []) out.push(...flatten(c, root.id, depth + 1));
  return out;
}

/** One stretch of a handoff's way; `up` when it runs from the child to its parent. */
type CrewEdge = { parent: string; child: string; up: boolean };

/** The way from `from` up to the common ancestor and back down to `to`. */
function handoffEdges(byId: Map<string, CrewNode>, from: string, to: string): CrewEdge[] {
  const climb = (id: string): string[] => {
    const parent = byId.get(id)?.parent;
    return parent === undefined ? [id] : [id, ...climb(parent)];
  };
  const upFrom = climb(from);
  const upTo = climb(to);
  const meet = upFrom.find((id) => upTo.includes(id));
  if (meet === undefined) return [];
  const steps = (path: string[], up: boolean) => path.slice(0, path.indexOf(meet)).map((child, i) => ({ parent: path[i + 1]!, child, up }));
  return [...steps(upFrom, true), ...steps(upTo, false).reverse()];
}

/** Every text the component writes itself. */
export type TeamStageLabels = {
  project: string;
  working: (n: number) => string;
  needYou: (n: number) => string;
  agents: (n: number) => string;
  status: Record<CrewStatus, string>;
  task: string;
  model: string;
  usage: string;
  tools: string;
  steer: string;
  time: (ms: number) => string;
  cost: (amount: number) => string;
  tokens: (used: string, limit: string) => string;
  placeholder: string;
  messageTo: (name: string) => string;
  send: string;
  actions: Record<Exclude<CrewSteerAction, "message">, string>;
};

const LABELS: TeamStageLabels = {
  project: "Project",
  working: (n) => `${n} working`,
  needYou: (n) => `${n} ${n === 1 ? "needs" : "need"} you`,
  agents: (n) => `${n} ${n === 1 ? "agent" : "agents"}`,
  status: { active: "Working", idle: "Idle", paused: "Paused", waiting: "Needs you", done: "Done", failed: "Failed" },
  task: "Task",
  model: "Model",
  usage: "Usage",
  tools: "Tools",
  steer: "Steer",
  time: formatDuration,
  cost: defaultFormatCost,
  tokens: (used, limit) => `${used} / ${limit} tokens`,
  placeholder: "Send a message…",
  messageTo: (name) => `Message ${name}`,
  send: "Send",
  actions: { pause: "Pause", stop: "Stop", resume: "Resume", approve: "Approve", decline: "Decline", retry: "Retry" },
};

const CREW_CSS = `
.ui-cr, .ui-cr * { box-sizing: border-box; }
:where(.ui-cr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cr {
  width: 100%;
  --ui-cr-surface: var(--jk-surface, #ffffff);
  --ui-cr-border: var(--jk-line-strong, #e4e4e7);
  --ui-cr-ink: var(--jk-ink, #18181b);
  --ui-cr-muted: var(--jk-sub, #71717a);
  --ui-cr-focus: var(--jk-focus, #2563eb);
  --ui-cr-green: var(--jk-green-text, #15803d);
  --ui-cr-green-fill: var(--jk-green, #0abe3a);
  --ui-cr-amber: var(--jk-warm-text, #b45309);
  --ui-cr-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cr-red: var(--jk-red-text, #c81e1e);
  --ui-cr-red-fill: var(--jk-red, #f44712);
  --ui-cr-primary: var(--jk-primary, #18181b);
  --ui-cr-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cr {
  --ui-cr-surface: var(--jk-surface, #18181b);
  --ui-cr-border: var(--jk-line-strong, #3f3f46);
  --ui-cr-ink: var(--jk-ink, #fafafa);
  --ui-cr-muted: var(--jk-sub, #a1a1aa);
  --ui-cr-focus: var(--jk-focus, #60a5fa);
  --ui-cr-green: var(--jk-green-text, #4ade80);
  --ui-cr-green-fill: var(--jk-green, #0abe3a);
  --ui-cr-amber: var(--jk-warm-text, #fbbf24);
  --ui-cr-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cr-red: var(--jk-red-text, #f87171);
  --ui-cr-red-fill: var(--jk-red, #f44712);
  --ui-cr-primary: var(--jk-primary, #fafafa);
  --ui-cr-on-primary: var(--jk-on-primary, #18181b);
}
.ui-cr {
  position: relative;
  width: 100%;
  color: var(--ui-cr-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-cr__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 2px 10px;
}
.ui-cr__title {
  margin: 0;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  letter-spacing: -0.01em;
}
.ui-cr__counts { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ui-cr__chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border: 1px solid var(--ui-cr-border);
  border-radius: var(--jk-radius-pill, 999px);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-cr-muted);
  background: var(--ui-cr-surface);
}
.ui-cr__dot { width: 6px; height: 6px; border-radius: 50%; }
.ui-cr__dot--working { background: var(--ui-cr-green-fill); }
.ui-cr__dot--you { background: var(--ui-cr-amber-fill); }
.ui-cr__switch {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.ui-cr .ui-cr__select {
  appearance: none;
  border: 1px solid var(--ui-cr-border);
  border-radius: calc(var(--jk-radius-l, 12px) - 4px);
  background: var(--ui-cr-surface);
  color: var(--ui-cr-ink);
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  padding: 4px 26px 4px 8px;
  cursor: pointer;
}
.ui-cr .ui-cr__select:focus-visible {
  outline: 2px solid var(--ui-cr-focus);
  outline-offset: 1px;
}
.ui-cr__selectwrap { position: relative; display: inline-flex; align-items: center; min-width: 0; }
.ui-cr__selectwrap > svg {
  position: absolute;
  right: 8px;
  width: 13px;
  height: 13px;
  color: var(--ui-cr-muted);
  pointer-events: none;
}
.ui-cr__scroll { overflow-x: auto; }
.ui-cr__tree { position: relative; width: max-content; min-width: 100%; box-sizing: border-box; padding: 4px 3px 7px; }
.ui-cr__svg {
  position: absolute;
  inset: 0;
  overflow: visible;
  pointer-events: none;
}
.ui-cr__link {
  fill: none;
  stroke: var(--ui-cr-border);
  stroke-width: 1.5;
}
.ui-cr__link--run {
  stroke: var(--ui-cr-run-color, var(--ui-cr-primary));
  stroke-width: 2;
  stroke-dasharray: 0.3 1;
  animation: ui-cr-dash 0.38s linear both;
}
@keyframes ui-cr-dash {
  from { stroke-dashoffset: 0.3; }
  to { stroke-dashoffset: -1; }
}
.ui-cr__node { display: flex; flex-direction: column; align-items: center; min-width: 0; }
.ui-cr__node--d0 > .ui-cr__card { width: 240px; }
.ui-cr__node--d1 > .ui-cr__card { width: 208px; }
.ui-cr__node--d2 > .ui-cr__card { width: 200px; }
.ui-cr__branch {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 10px;
  padding-top: 30px;
}
.ui-cr__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
  min-width: 0;
  text-align: left;
  font: inherit;
  color: inherit;
  background: var(--ui-cr-surface);
  border: 1px solid var(--ui-cr-border);
  border-radius: var(--jk-radius-l, 12px);
  box-sizing: border-box;
  padding: 7px 10px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.ui-cr__card:hover { border-color: color-mix(in srgb, var(--ui-cr-color) 45%, var(--ui-cr-border)); }
.ui-cr .ui-cr__face { display: flex; flex-direction: column; gap: 5px; width: 100%; min-width: 0; padding: 0 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.ui-cr .ui-cr__face:focus-visible { outline: none; }
.ui-cr__status { flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-cr-muted); }
.ui-cr .ui-cr__card:has(.ui-cr__face:focus-visible) {
  outline: 2px solid var(--ui-cr-focus);
  outline-offset: 2px;
}
.ui-cr__card[data-open="true"] {
  border-color: color-mix(in srgb, var(--ui-cr-color) 60%, var(--ui-cr-border));
  box-shadow: 0 2px 10px color-mix(in srgb, var(--ui-cr-color) 14%, transparent);
}
.ui-cr__card[data-status="active"] {
  border-color: color-mix(in srgb, var(--ui-cr-color) 55%, var(--ui-cr-border));
}
.ui-cr__card[data-status="waiting"] { border-color: color-mix(in srgb, var(--ui-cr-amber-fill) 65%, var(--ui-cr-border)); }
.ui-cr__card[data-status="failed"] { border-color: color-mix(in srgb, var(--ui-cr-red-fill) 60%, var(--ui-cr-border)); }
.ui-cr__card[data-status="idle"] .ui-cr__name,
.ui-cr__card[data-status="paused"] .ui-cr__name,
.ui-cr__card[data-status="done"] .ui-cr__name { color: var(--ui-cr-muted); }
.ui-cr__top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-cr__mark {
  display: grid;
  grid-template-columns: repeat(5, 3px);
  grid-auto-rows: 3px;
  gap: 1px;
  flex: none;
}
.ui-cr__mark i { border-radius: 0.5px; background: var(--ui-cr-color); }
.ui-cr__mark i[data-off="true"] { background: var(--ui-cr-border); }
.ui-cr__card[data-status="active"] .ui-cr__mark i[data-on="true"] {
  animation: ui-cr-twinkle 1.5s ease-in-out infinite;
}
.ui-cr__card[data-status="active"] .ui-cr__mark i:nth-child(3n) { animation-delay: 0.4s; }
.ui-cr__card[data-status="active"] .ui-cr__mark i:nth-child(3n + 1) { animation-delay: 0.8s; }
@keyframes ui-cr-twinkle {
  0%, 100% { opacity: 0.25; }
  50% { opacity: 1; }
}
.ui-cr__logo { display: grid; place-items: center; width: 18px; height: 18px; flex: none; color: var(--ui-cr-color); }
.ui-cr__logo svg { width: 16px; height: 16px; }
.ui-cr__names { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.ui-cr__name {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-cr__model {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-cr-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-cr__sdot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.ui-cr__sdot--active { background: var(--ui-cr-green-fill); }
.ui-cr__sdot--waiting { background: var(--ui-cr-amber-fill); }
.ui-cr__sdot--failed { background: var(--ui-cr-red-fill); }
.ui-cr__activity {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-cr-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-cr__card[data-status="active"] .ui-cr__activity {
  background: linear-gradient(90deg, var(--ui-cr-muted) 30%, var(--ui-cr-ink) 50%, var(--ui-cr-muted) 70%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ui-cr-shimmer 2.2s linear infinite;
}
@keyframes ui-cr-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
.ui-cr__ctx { display: flex; flex-direction: column; gap: 3px; }
.ui-cr__ctxbar {
  display: block;
  height: 3px;
  border-radius: 2px;
  background: var(--ui-cr-border);
  overflow: hidden;
}
.ui-cr__ctxfill { display: block; height: 100%; border-radius: 2px; background: var(--ui-cr-color); transition: width 0.3s ease; }
.ui-cr__ctxfill[data-level="warn"] { background: var(--ui-cr-amber-fill); }
.ui-cr__ctxfill[data-level="crit"] { background: var(--ui-cr-red-fill); }
.ui-cr__ctxtext { font-size: var(--jk-text-caption, 11px); color: var(--ui-cr-muted); font-variant-numeric: tabular-nums; }
.ui-cr__tools { display: flex; gap: 4px; flex-wrap: wrap; }
.ui-cr__tool {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border: 1px solid var(--ui-cr-border);
  border-radius: 5px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-cr-muted);
  background: var(--ui-cr-surface);
}
.ui-cr__tool svg { width: 11px; height: 11px; }
.ui-cr__last {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-cr-muted);
}
.ui-cr__lastfrom { flex: none; font-weight: 600; color: var(--ui-cr-ink); }
.ui-cr__lasttext { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cr__details {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 4px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-cr-border);
  font-size: var(--jk-text-caption, 11px);
  cursor: auto;
}
.ui-cr__dlabel { font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-cr-muted); text-transform: uppercase; letter-spacing: 0.04em; }
.ui-cr__dtext { line-height: 1.45; word-break: break-word; }
.ui-cr__drow { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ui-cr__drow .ui-cr__dlabel { min-width: 44px; }
.ui-cr__dstat { font-variant-numeric: tabular-nums; }
.ui-cr__dstat svg { width: 13px; height: 13px; flex: none; color: var(--ui-cr-muted); }
.ui-cr__dtools { display: flex; flex-direction: column; gap: 3px; }
.ui-cr__dtool { display: flex; align-items: center; gap: 5px; color: var(--ui-cr-ink); }
.ui-cr__dtool .ui-cr__tool { width: 16px; height: 16px; }
.ui-cr__steer { display: flex; flex-direction: column; gap: 5px; }
.ui-cr__steerbtns { display: flex; gap: 5px; flex-wrap: wrap; }
.ui-cr .ui-cr__btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-cr-border);
  border-radius: calc(var(--jk-radius-l, 12px) - 5px);
  background: var(--ui-cr-surface);
  color: var(--ui-cr-ink);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 550;
  cursor: pointer;
  transition: border-color 0.12s ease, background 0.12s ease;
}
.ui-cr .ui-cr__btn:hover { border-color: color-mix(in srgb, var(--ui-cr-color) 50%, var(--ui-cr-border)); }
.ui-cr .ui-cr__btn:focus-visible { outline: 2px solid var(--ui-cr-focus); outline-offset: 1px; }
.ui-cr__btn svg { width: 12px; height: 12px; }
.ui-cr .ui-cr__btn--primary { background: var(--ui-cr-primary); color: var(--ui-cr-on-primary); border-color: var(--ui-cr-primary); }
.ui-cr__msg { display: flex; gap: 5px; }
.ui-cr .ui-cr__input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--ui-cr-border);
  border-radius: calc(var(--jk-radius-l, 12px) - 5px);
  background: var(--ui-cr-surface);
  color: var(--ui-cr-ink);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  padding: 4px 7px;
}
.ui-cr .ui-cr__input::placeholder { color: var(--ui-cr-muted); }
.ui-cr .ui-cr__input:focus-visible { outline: 2px solid var(--ui-cr-focus); outline-offset: 1px; }
.ui-cr__floor {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0;
  background: linear-gradient(to bottom, var(--ui-cr-color), transparent 60%);
}
.ui-cr__floor--bottom { background: linear-gradient(to top, var(--ui-cr-color), transparent 60%); }
.ui-cr__floor--run { animation: ui-cr-floor 1.1s ease-out forwards; }
@keyframes ui-cr-floor {
  0% { opacity: 0.4; }
  100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-cr__card[data-status="active"] .ui-cr__mark i[data-on="true"],
  .ui-cr__card[data-status="active"] .ui-cr__activity,
  .ui-cr__link--run,
  .ui-cr__floor--run { animation: none; }
  .ui-cr__link--run { stroke-dasharray: none; opacity: 0.9; }
  .ui-cr__floor--run { opacity: 0.25; }
}
`;

function CrewMark({ agent }: { agent: CrewAgent }) {
  if (agent.logo) {
    return (
      <span className="ui-cr__logo" aria-hidden="true">
        {agent.logo}
      </span>
    );
  }
  const cells = pixelCells(agent.id);
  return (
    <span className="ui-cr__mark" aria-hidden="true">
      {cells.map((on, i) => (
        <i key={i} data-on={on ? "true" : undefined} data-off={on ? undefined : "true"} />
      ))}
    </span>
  );
}

const STATUS_DOT: Partial<Record<CrewStatus, string>> = {
  active: "active",
  waiting: "waiting",
  failed: "failed",
};

type CrewCardProps = {
  agent: CrewAgent;
  depth: number;
  open: boolean;
  /** A gradient floor is rising in this card after a handoff. */
  floor?: { edge: "top" | "bottom"; key: string } | null;
  onToggle: (agent: CrewAgent) => void;
  onSteer?: (agent: CrewAgent, action: CrewSteerAction, message?: string) => void;
  words: TeamStageLabels;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
};

function CrewCard({
  agent,
  depth,
  open,
  floor,
  onToggle,
  onSteer,
  words,
  registerRef,
}: CrewCardProps) {
  const color = agentColor(agent.id);
  const status = agent.status ?? "idle";
  const dot = STATUS_DOT[status];
  const ctx = agent.context;
  const level = ctx != null && ctx >= 0.95 ? "crit" : ctx != null && ctx >= 0.8 ? "warn" : undefined;
  const ctxText =
    ctx == null
      ? null
      : agent.contextLimit
        ? `${formatTokens(ctx * agent.contextLimit)} / ${formatTokens(agent.contextLimit)}`
        : `${Math.round(ctx * 100)}%`;
  const tools = agent.tools ?? [];
  const shownTools = tools.slice(0, 4);
  const restTools = tools.length - shownTools.length;
  return (
    <div className={cn("ui-cr__node", `ui-cr__node--d${Math.min(depth, 2)}`)}>
      <div
        ref={(el) => {
          registerRef(agent.id, el);
        }}
        data-status={status}
        data-open={open}
        className="ui-cr__card"
        style={{ "--ui-cr-color": color } as CSSProperties}
        onClick={() => onToggle(agent)}
      >
        {floor ? (
          <span
            key={floor.key}
            className={cn(
              "ui-cr__floor",
              "ui-cr__floor--run",
              floor.edge === "bottom" && "ui-cr__floor--bottom",
            )}
            aria-hidden="true"
          />
        ) : null}
        <button type="button" className="ui-cr__face" aria-expanded={open}>
        <span className="ui-cr__top">
          <CrewMark agent={agent} />
          <span className="ui-cr__names">
            <span className="ui-cr__name">{agent.name}</span>
            {agent.model ? <span className="ui-cr__model">{agent.model}</span> : null}
          </span>
          {dot ? <span className={cn("ui-cr__sdot", `ui-cr__sdot--${dot}`)} aria-hidden="true" /> : null}
          <span className="ui-cr__status">{words.status[status]}</span>
        </span>
        {agent.activity ? <span className="ui-cr__activity">{agent.activity}</span> : null}
        {ctx != null ? (
          <span className="ui-cr__ctx">
            <span className="ui-cr__ctxbar">
              <span
                className="ui-cr__ctxfill"
                data-level={level}
                style={{ width: `${Math.min(1, Math.max(0, ctx)) * 100}%` }}
              />
            </span>
            {ctxText ? <span className="ui-cr__ctxtext">{ctxText}</span> : null}
          </span>
        ) : null}
        {shownTools.length > 0 ? (
          <span className="ui-cr__tools">
            {shownTools.map((t) => (
              <span key={t.name} className="ui-cr__tool" title={t.name}>
                {t.logo ?? t.name.slice(0, 1).toUpperCase()}
              </span>
            ))}
            {restTools > 0 ? <span className="ui-cr__tool">+{restTools}</span> : null}
          </span>
        ) : null}
        {agent.last ? (
          <span className="ui-cr__last">
            <span className="ui-cr__lastfrom">{agent.last.from}</span>
            <span className="ui-cr__lasttext">→ {agent.last.text}</span>
          </span>
        ) : null}
        </button>
        {open ? <CrewDetails agent={agent} onSteer={onSteer} words={words} /> : null}
      </div>
    </div>
  );
}

const STEER_ICON: Partial<Record<CrewSteerAction, ReactNode>> = {
  message: <MessageSquareText />,
  pause: <Pause />,
  stop: <Ban />,
  resume: <Play />,
  approve: <ThumbsUp />,
  decline: <ThumbsDown />,
  retry: <RotateCw />,
};

function steerActions(agent: CrewAgent): CrewSteerAction[] {
  const status = agent.status ?? "idle";
  const actions: CrewSteerAction[] = ["message"];
  if (status === "active") actions.push("pause", "stop");
  else if (status === "paused") actions.push("resume");
  else if (status === "waiting") actions.push("approve", "decline");
  else if (status === "failed") actions.push("retry");
  return actions;
}

type CrewDetailsProps = {
  agent: CrewAgent;
  onSteer?: (agent: CrewAgent, action: CrewSteerAction, message?: string) => void;
  words: TeamStageLabels;
};

function CrewDetails({ agent, onSteer, words }: CrewDetailsProps) {
  const status = agent.status ?? "idle";
  const running = status === "active";
  const now = useTick(running);
  const [msg, setMsg] = useState("");
  const tokens =
    agent.context != null && agent.contextLimit != null
      ? words.tokens(formatTokens(agent.context * agent.contextLimit), formatTokens(agent.contextLimit))
      : null;
  const tools = agent.tools ?? [];
  return (
    <div className="ui-cr__details" onClick={(e) => e.stopPropagation()}>
      {agent.task ? (
        <span className="ui-cr__drow" style={{ flexDirection: "column", alignItems: "flex-start" }}>
          <span className="ui-cr__dlabel">{words.task}</span>
          <span className="ui-cr__dtext">{agent.task}</span>
        </span>
      ) : null}
      <span className="ui-cr__drow">
        <span className="ui-cr__dlabel">{words.model}</span>
        {agent.modelLogo ? (
          <span className="ui-cr__logo" aria-hidden="true">
            {agent.modelLogo}
          </span>
        ) : null}
        <span>{agent.model ?? "—"}</span>
      </span>
      <span className="ui-cr__drow">
        <span className="ui-cr__dlabel">{words.usage}</span>
        {agent.started ? (
          <span className="ui-cr__dstat ui-cr__drow">
            <Clock aria-hidden="true" />
            {words.time((agent.ended ?? now) - agent.started)}
          </span>
        ) : null}
        {agent.cost != null ? (
          <span className="ui-cr__dstat ui-cr__drow">
            <CircleDollarSign aria-hidden="true" />
            {words.cost(agent.cost)}
          </span>
        ) : null}
        {tokens ? <span className="ui-cr__dstat">{tokens}</span> : null}
      </span>
      {tools.length > 0 ? (
        <span className="ui-cr__drow" style={{ flexDirection: "column", alignItems: "flex-start" }}>
          <span className="ui-cr__dlabel">{words.tools}</span>
          <span className="ui-cr__dtools">
            {tools.map((t) => (
              <span key={t.name} className="ui-cr__dtool">
                <span className="ui-cr__tool" aria-hidden="true">
                  {t.logo ?? t.name.slice(0, 1).toUpperCase()}
                </span>
                {t.name}
              </span>
            ))}
          </span>
        </span>
      ) : null}
      {onSteer ? (
      <span className="ui-cr__steer">
        <span className="ui-cr__dlabel">{words.steer}</span>
        <span className="ui-cr__msg">
          <input
            className="ui-cr__input"
            value={msg}
            placeholder={words.placeholder}
            aria-label={words.messageTo(agent.name)}
            onChange={(e) => setMsg(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && msg.trim()) {
                e.preventDefault();
                onSteer(agent, "message", msg.trim());
                setMsg("");
              }
            }}
          />
          <button
            type="button"
            className="ui-cr__btn ui-cr__btn--primary"
            disabled={!msg.trim()}
            aria-label={words.send}
            onClick={() => {
              onSteer(agent, "message", msg.trim());
              setMsg("");
            }}
          >
            <Send />
          </button>
        </span>
        <span className="ui-cr__steerbtns">
          {steerActions(agent)
            .filter((a): a is Exclude<CrewSteerAction, "message"> => a !== "message")
            .map((a) => (
              <button key={a} type="button" className="ui-cr__btn" onClick={() => onSteer(agent, a)}>
                {STEER_ICON[a]}
                {words.actions[a]}
              </button>
            ))}
        </span>
      </span>
      ) : null}
    </div>
  );
}

type CrewLink = { key: string; a: string; b: string; run?: "up" | "down" };

type CrewPath = { key: string; d: string; run?: "up" | "down" };

function useCrewPaths(
  hostRef: RefObject<HTMLDivElement | null>,
  refs: RefObject<Map<string, HTMLDivElement | null>>,
  links: CrewLink[],
): CrewPath[] {
  const [paths, setPaths] = useState<CrewPath[]>([]);
  useEffect(() => {
    const measure = () => {
      const host = hostRef.current;
      if (!host) return;
      const hb = host.getBoundingClientRect();
      const zoom = host.currentCSSZoom ?? 1;
      setPaths(
        links.map((l) => {
          const a = refs.current.get(l.a);
          const b = refs.current.get(l.b);
          if (!a || !b) return { key: l.key, d: "", run: l.run };
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          const x1 = (ra.left + ra.width / 2 - hb.left) / zoom;
          const y1 = (ra.bottom - hb.top) / zoom;
          const x2 = (rb.left + rb.width / 2 - hb.left) / zoom;
          const y2 = (rb.top - hb.top) / zoom;
          const my = (y1 + y2) / 2;
          return { key: l.key, d: `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`, run: l.run };
        }),
      );
    };
    measure();
    const host = hostRef.current;
    const ro = new ResizeObserver(measure);
    if (host) ro.observe(host);
    return () => ro.disconnect();
  }, [hostRef, refs, links]);
  return paths;
}

export type TeamStageProps = {
  /** The whole crew: root agent plus children, grandchildren, … */
  root: CrewAgent;
  /** The header's name, with how many agents work, need you and how many there are. */
  title?: string;
  /** Shows the project switcher in place of the title. */
  projects?: CrewProject[];
  /** Controlled selected project id. */
  project?: string;
  onProjectChange?: (id: string) => void;
  /** Handoffs that animate when a new one is added. */
  handoffs?: CrewHandoff[];
  /** Steer an agent from its details panel. */
  onSteer?: (agent: CrewAgent, action: CrewSteerAction, message?: string) => void;
  /** Fires when a card opens its details. */
  onSelect?: (agent: CrewAgent) => void;
  labels?: Partial<TeamStageLabels>;
  className?: string;
};

type CrewRun = { id: string; from: string; to: string; edges: CrewEdge[]; step: number };

const RUN_EDGE_MS = 380;
const FLOOR_MS = 1200;

export function TeamStage({
  root,
  title,
  projects,
  project,
  onProjectChange,
  handoffs = [],
  onSteer,
  onSelect,
  labels,
  className,
}: TeamStageProps) {
  const words = { ...LABELS, ...labels };
  const hostRef = useRef<HTMLDivElement | null>(null);
  const refs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const [openId, setOpenId] = useState<string | null>(null);
  const [floors, setFloors] = useState<Record<string, { edge: "top" | "bottom"; key: string }>>({});
  const [run, setRun] = useState<CrewRun | null>(null);
  const seenRef = useRef<Set<string>>(new Set(handoffs.map((h) => h.id)));
  const nodes = useMemo(() => flatten(root), [root]);
  const tree = useRef(new Map<string, CrewNode>());
  useEffect(() => {
    tree.current = new Map(nodes.map((n) => [n.agent.id, n]));
  }, [nodes]);

  useEffect(() => {
    const fresh = handoffs.filter((h) => !seenRef.current.has(h.id));
    if (fresh.length === 0) return;
    for (const h of fresh) seenRef.current.add(h.id);
    const h = fresh[fresh.length - 1]!;
    const byId = tree.current;
    if (!byId.has(h.from) || !byId.has(h.to)) return;
    setRun({ id: h.id, from: h.from, to: h.to, edges: handoffEdges(byId, h.from, h.to), step: -1 });
  }, [handoffs]);

  const runKey = run ? `${run.id}:${run.step}` : "";
  useEffect(() => {
    if (!run) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (run.step < run.edges.length - 1) {
        setRun((r) => (r ? { ...r, step: r.step + 1 } : r));
        timer = setTimeout(tick, RUN_EDGE_MS);
        return;
      }
      const fromDepth = tree.current.get(run.from)?.depth ?? 0;
      const toDepth = tree.current.get(run.to)?.depth ?? 0;
      const edge: "top" | "bottom" = toDepth >= fromDepth ? "top" : "bottom";
      setFloors((f) => ({ ...f, [run.to]: { edge, key: run.id } }));
      timer = setTimeout(() => {
        setRun(null);
        setFloors((f) => {
          const next = { ...f };
          if (next[run.to]?.key === run.id) delete next[run.to];
          return next;
        });
      }, FLOOR_MS);
    };
    if (run.step === -1) timer = setTimeout(tick, 60);
    else timer = setTimeout(tick, RUN_EDGE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);

  const [innerProject, setInnerProject] = useState<string | undefined>(projects?.[0]?.id);
  const selectedProject = project !== undefined ? project : innerProject;

  const treeLinks = useMemo<CrewLink[]>(() => {
    const out: CrewLink[] = [];
    for (const n of nodes) {
      if (n.parent) out.push({ key: `t:${n.parent}:${n.agent.id}`, a: n.parent, b: n.agent.id });
    }
    return out;
  }, [nodes]);
  const runLinks = useMemo<CrewLink[]>(() => {
    if (!run) return [];
    return run.edges.map((e, i) => ({
      key: `r:${run.id}:${i}:${run.step}`,
      a: e.parent,
      b: e.child,
      run: e.up ? ("up" as const) : ("down" as const),
    })).slice(Math.max(0, run.step), run.step + 1);
  }, [run]);
  const paths = useCrewPaths(hostRef, refs, useMemo(() => [...treeLinks, ...runLinks], [treeLinks, runLinks]));
  const runColor = run ? agentColor(run.from) : "";

  const toggle = (agent: CrewAgent) => {
    const opening = openId !== agent.id;
    setOpenId(opening ? agent.id : null);
    if (opening) onSelect?.(agent);
  };
  const registerRef = (id: string, el: HTMLDivElement | null) => {
    if (el) refs.current.set(id, el);
    else refs.current.delete(id);
  };

  const renderAgent = (agent: CrewAgent, depth: number): ReactNode => {
    const kids = agent.children ?? [];
    return (
      <div key={agent.id} className={cn("ui-cr__node", `ui-cr__node--d${Math.min(depth, 2)}`)}>
        <CrewCard
          agent={agent}
          depth={depth}
          open={openId === agent.id}
          floor={floors[agent.id] ?? null}
          onToggle={toggle}
          onSteer={onSteer}
          words={words}
          registerRef={registerRef}
        />
        {kids.length > 0 ? (
          <div className="ui-cr__branch">{kids.map((k) => renderAgent(k, depth + 1))}</div>
        ) : null}
      </div>
    );
  };

  const activeProject = projects?.find((p) => p.id === selectedProject);
  const working = activeProject?.working ?? nodes.filter((n) => n.agent.status === "active").length;
  const needsYou = activeProject?.needsYou ?? nodes.filter((n) => n.agent.status === "waiting").length;

  return (
    <div className={cn("ui-cr", className)}>
      <style href="ui-cr" precedence="default">
        {CREW_CSS}
      </style>
      <div className="ui-cr__head">
        {projects && projects.length > 0 ? (
          <span className="ui-cr__switch">
            <span className="ui-cr__selectwrap">
              <select
                className="ui-cr__select"
                aria-label={words.project}
                value={selectedProject ?? ""}
                onChange={(e) => {
                  setInnerProject(e.target.value);
                  onProjectChange?.(e.target.value);
                }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </span>
          </span>
        ) : title ? (
          <h2 className="ui-cr__title">{title}</h2>
        ) : null}
        <span className="ui-cr__counts">
          <span className="ui-cr__chip">
            <span className="ui-cr__dot ui-cr__dot--working" aria-hidden="true" />
            {words.working(working)}
          </span>
          <span className="ui-cr__chip">
            <span className="ui-cr__dot ui-cr__dot--you" aria-hidden="true" />
            {words.needYou(needsYou)}
          </span>
          <span className="ui-cr__chip">
            {words.agents(nodes.length)}
          </span>
        </span>
      </div>
      <div className="ui-cr__scroll">
      <div className="ui-cr__tree" ref={hostRef}>
        <svg className="ui-cr__svg" aria-hidden="true">
          {paths.map((p) =>
            p.d ? (
              <path
                key={p.key}
                d={p.d}
                pathLength={1}
                className={cn("ui-cr__link", p.run && "ui-cr__link--run")}
                style={p.run ? ({ "--ui-cr-run-color": runColor, animationDirection: p.run === "up" ? "reverse" : undefined } as CSSProperties) : undefined}
              />
            ) : null,
          )}
        </svg>
        {renderAgent(root, 0)}
      </div>
      </div>
    </div>
  );
}
