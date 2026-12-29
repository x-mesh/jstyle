"use client";

import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const CalendarClock = (props: IconProps) => <Icon {...props}><path d="M16 2v3" /><path d="M17 15.5v1.7l1 .625" /><path d="M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935" /><path d="M3 9h9.873" /><path d="M8 2v3" /><circle cx="17" cy="17" r="5" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const ChevronUp = (props: IconProps) => <Icon {...props}><path d="m18 15-6-6-6 6" /></Icon>;
const ClipboardList = (props: IconProps) => <Icon {...props}><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></Icon>;
const Clock = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Icon>;
const Database = (props: IconProps) => <Icon {...props}><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" /></Icon>;
const GitBranch = (props: IconProps) => <Icon {...props}><path d="M15 6a9 9 0 0 0-9 9V3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /></Icon>;
const Globe = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Icon>;
const Hash = (props: IconProps) => <Icon {...props}><line x1="4" x2="20" y1="9" y2="9" /><line x1="4" x2="20" y1="15" y2="15" /><line x1="10" x2="8" y1="3" y2="21" /><line x1="16" x2="14" y1="3" y2="21" /></Icon>;
const ListChecks = (props: IconProps) => <Icon {...props}><path d="M13 5h8" /><path d="M13 12h8" /><path d="M13 19h8" /><path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /></Icon>;
const Mail = (props: IconProps) => <Icon {...props}><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></Icon>;
const MessageSquare = (props: IconProps) => <Icon {...props}><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const Plus = (props: IconProps) => <Icon {...props}><path d="M5 12h14" /><path d="M12 5v14" /></Icon>;
const Square = (props: IconProps) => <Icon {...props}><rect width="18" height="18" x="3" y="3" rx="2" /></Icon>;
const User = (props: IconProps) => <Icon {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Icon>;
const Webhook = (props: IconProps) => <Icon {...props}><path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" /><path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" /><path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const Zap = (props: IconProps) => <Icon {...props}><path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const MENU_ITEMS = '[role^="menuitem"]:not(:disabled), [role="option"]:not([aria-disabled="true"]):not(:disabled)';

/**
 * Arrow keys, Home, End, Enter and Space for a menu or listbox. Put it on the element that wraps the trigger and the list.
 * Focus goes back to the trigger when Escape or a pick closes the list.
 */
function onMenuKeys(event: KeyboardEvent<HTMLElement>) {
  if (event.nativeEvent.isComposing) return;
  const root = event.currentTarget;
  const items = [...root.querySelectorAll<HTMLElement>(MENU_ITEMS)];
  if (items.length === 0) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  const trigger = root.querySelector<HTMLElement>("[aria-haspopup]");
  const { key } = event;
  let to: number;
  if (key === "ArrowDown") to = (at + 1) % items.length;
  else if (key === "ArrowUp") to = at <= 0 ? items.length - 1 : at - 1;
  else if (at < 0) return;
  else if (key === "Home") to = 0;
  else if (key === "End") to = items.length - 1;
  else if (key === "Escape") {
    trigger?.focus();
    return;
  } else if (key === "Enter" || key === " ") {
    event.preventDefault();
    const item = items[at];
    item.click();
    window.setTimeout(() => {
      if (!item.isConnected) trigger?.focus();
    });
    return;
  } else return;
  event.preventDefault();
  items[to].focus();
}

export type FlowStepKind = "trigger" | "action" | "agent" | "branch" | "wait";

export type FlowIconName =
  | "webhook"
  | "schedule"
  | "form"
  | "mail"
  | "message"
  | "slack"
  | "database"
  | "http"
  | "wait"
  | "branch"
  | "user"
  | "task"
  | "flash";

export type FlowPath = { id: string; label: string; steps: FlowStep[] };

export type FlowStep = {
  id: string;
  kind: FlowStepKind;
  title: string;
  detail?: string;
  note?: string;
  icon?: FlowIconName;
  paths?: FlowPath[];
};

export type FlowTemplate = {
  kind: FlowStepKind;
  title: string;
  detail?: string;
  icon?: FlowIconName;
  paths?: { id: string; label: string }[];
};

export type FlowStatus = "idle" | "running" | "done" | "failed" | "skipped";

export type FlowEditorProps = {
  name?: string;
  steps?: FlowStep[];
  defaultSteps?: FlowStep[];
  onStepsChange?: (steps: FlowStep[]) => void;
  templates?: FlowTemplate[];
  triggers?: FlowTemplate[];
  status?: Record<string, FlowStatus>;
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (id: string | null) => void;
  onRun?: () => void;
  onStop?: () => void;
  height?: number;
  labels?: Partial<FlowEditorLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type FlowEditorLabels = {
  untitled: string;
  steps: (n: number) => string;
  run: string;
  stop: string;
  empty: string;
  addTrigger: string;
  addAfter: (step: string) => string;
  addTo: (path: string) => string;
  up: string;
  down: string;
  remove: string;
  close: string;
  status: Record<FlowStatus, string>;
};

const LABELS: FlowEditorLabels = {
  untitled: "Untitled workflow",
  steps: (n) => `${n} ${n === 1 ? "step" : "steps"}`,
  run: "Run test",
  stop: "Stop",
  empty: "No steps yet. Add a trigger to start the flow.",
  addTrigger: "Add a trigger",
  addAfter: (step) => `Add a step after ${step}`,
  addTo: (path) => `Add a step to ${path}`,
  up: "Move up",
  down: "Move down",
  remove: "Remove step",
  close: "Close menu",
  status: { idle: "Idle", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped" },
};

const FBL_ICONS: Record<FlowIconName, (props: IconProps) => ReactNode> = {
  webhook: Webhook,
  schedule: CalendarClock,
  form: ClipboardList,
  mail: Mail,
  message: MessageSquare,
  slack: Hash,
  database: Database,
  http: Globe,
  wait: Clock,
  branch: GitBranch,
  user: User,
  task: ListChecks,
  flash: Zap,
};

const FBL_KIND_DEFAULT: Record<FlowStepKind, FlowIconName | undefined> = {
  trigger: "webhook",
  action: "task",
  agent: undefined,
  branch: "branch",
  wait: "wait",
};

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FBL_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"];

function fblColor(seed: string) {
  return FBL_PALETTE[hashId(seed) % FBL_PALETTE.length];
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

let fblSeq = 0;
function newId(prefix: string) {
  fblSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${fblSeq}`;
}

const FBL_TEMPLATES: FlowTemplate[] = [
  { kind: "action", title: "Do something", icon: "task" },
  { kind: "agent", title: "Run an agent" },
  { kind: "wait", title: "Wait", icon: "wait" },
  { kind: "branch", title: "If / else", icon: "branch", paths: [{ id: "path-a", label: "Path A" }, { id: "path-b", label: "Path B" }] },
];

const FBL_TRIGGERS: FlowTemplate[] = [
  { kind: "trigger", title: "Webhook", icon: "webhook" },
  { kind: "trigger", title: "Schedule", icon: "schedule" },
  { kind: "trigger", title: "Form submission", icon: "form" },
];

const FBL_CSS = `
.ui-fbl, .ui-fbl * { box-sizing: border-box; }
:where(.ui-fbl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-fbl {
  width: 100%;
  --ui-fbl-surface: var(--jk-surface, #ffffff);
  --ui-fbl-border: var(--jk-line-strong, #e4e4e7);
  --ui-fbl-ink: var(--jk-ink, #18181b);
  --ui-fbl-muted: var(--jk-sub, #71717a);
  --ui-fbl-focus: var(--jk-focus, #2563eb);
  --ui-fbl-blue: var(--jk-blue, #2563eb);
  --ui-fbl-green: var(--jk-green-text, #15803d);
  --ui-fbl-red: var(--jk-red-text, #c81e1e);
  --ui-fbl-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-fbl-primary: var(--jk-primary, #18181b);
  --ui-fbl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-fbl-green-fill: var(--jk-green, #0abe3a);
  --ui-fbl-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-fbl {
  --ui-fbl-surface: var(--jk-surface, #18181b);
  --ui-fbl-border: var(--jk-line-strong, #3f3f46);
  --ui-fbl-ink: var(--jk-ink, #fafafa);
  --ui-fbl-muted: var(--jk-sub, #a1a1aa);
  --ui-fbl-focus: var(--jk-focus, #60a5fa);
  --ui-fbl-blue: var(--jk-blue, #60a5fa);
  --ui-fbl-green: var(--jk-green-text, #4ade80);
  --ui-fbl-red: var(--jk-red-text, #f87171);
  --ui-fbl-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-fbl-primary: var(--jk-primary, #fafafa);
  --ui-fbl-on-primary: var(--jk-on-primary, #18181b);
  --ui-fbl-green-fill: var(--jk-green, #0abe3a);
  --ui-fbl-red-fill: var(--jk-red, #f44712);
}
.ui-fbl {
  display: flex; flex-direction: column; overflow: hidden;
  border: 1px solid var(--ui-fbl-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-fbl-surface);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-fbl-ink);
}
.ui-fbl__header {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 12px; border-bottom: 1px solid var(--ui-fbl-border);
}
.ui-fbl__name {
  flex: 1; min-width: 0; font-weight: 700; font-size: var(--jk-text-ui, 13.5px);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-fbl__runcount { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbl-muted); }
.ui-fbl .ui-fbl__run, .ui-fbl .ui-fbl__stop {
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; gap: 4px;
  border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 9px;
  border: 1px solid var(--ui-fbl-border); background: transparent; color: var(--ui-fbl-ink);
}
.ui-fbl .ui-fbl__run:hover:not(:disabled) { border-color: var(--ui-fbl-primary); color: var(--ui-fbl-focus); }
.ui-fbl .ui-fbl__run:disabled { opacity: 0.45; cursor: not-allowed; }
.ui-fbl .ui-fbl__stop { border-color: var(--ui-fbl-red-fill); color: var(--ui-fbl-red); }
.ui-fbl .ui-fbl__stop:hover { background: var(--ui-fbl-red-tint); }
.ui-fbl__canvas {
  overflow: auto; padding: 26px 12px 44px;
  display: flex; align-items: flex-start;
}
.ui-fbl__empty { margin: 0 auto; }
.ui-fbl__flow { margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
.ui-fbl__stack { display: flex; flex-direction: column; align-items: center; }
.ui-fbl__conn { position: relative; display: flex; flex-direction: column; align-items: center; }
.ui-fbl__line { width: 2px; height: 14px; background: var(--ui-fbl-border); }
.ui-fbl .ui-fbl__plus {
  width: 22px; height: 22px; border-radius: var(--jk-radius-pill, 999px); cursor: pointer;
  display: grid; place-items: center; padding: 0 0;
  border: 1px solid var(--ui-fbl-border); background: var(--ui-fbl-surface); color: var(--ui-fbl-muted);
}
.ui-fbl .ui-fbl__plus:hover, .ui-fbl .ui-fbl__plus[aria-expanded="true"] {
  border-color: var(--ui-fbl-primary); color: var(--ui-fbl-focus);
}
.ui-fbl__step {
  position: relative; min-width: 236px; max-width: 320px; cursor: pointer;
  border: 1px solid var(--ui-fbl-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-fbl-surface); padding: 7px 10px;
  display: flex; flex-direction: column; gap: 4px;
}
.ui-fbl__step:focus-visible { outline: 2px solid var(--ui-fbl-focus); outline-offset: 2px; }
.ui-fbl__step--selected {
  border-color: var(--ui-fbl-primary);
  box-shadow: 0 0 0 1px var(--ui-fbl-primary);
}
.ui-fbl__step--done { border-color: color-mix(in srgb, var(--ui-fbl-green-fill) 55%, var(--ui-fbl-border)); }
.ui-fbl__step--running { border-color: var(--ui-fbl-primary); }
.ui-fbl__step--failed { border-color: var(--ui-fbl-red-fill); }
.ui-fbl__step--skipped { opacity: 0.5; }
.ui-fbl__top { display: flex; align-items: center; gap: 7px; }
.ui-fbl__tile {
  width: 24px; height: 24px; flex: none; border-radius: var(--jk-radius-xs, 6px);
  display: grid; place-items: center;
  background: color-mix(in srgb, var(--ui-fbl-accent, var(--ui-fbl-blue)) 13%, transparent);
  color: var(--ui-fbl-accent, var(--ui-fbl-blue));
}
.ui-fbl__titles { flex: 1; min-width: 0; }
.ui-fbl__stitle {
  display: block;
  font-size: var(--jk-text-small, 12.5px); font-weight: 620; line-height: 1.3;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-fbl__sdetail {
  display: block;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-fbl-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-fbl__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbl-muted); line-height: 1.45; }
.ui-fbl__note--live {
  background: linear-gradient(90deg, var(--ui-fbl-muted) 42%, var(--ui-fbl-ink) 50%, var(--ui-fbl-muted) 58%);
  background-size: 200% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: fbl-shimmer 1.6s linear infinite;
}
.ui-fbl__tools {
  position: absolute; top: 5px; right: 5px; display: flex; gap: 1px;
  opacity: 0; transition: opacity 0.12s ease;
}
.ui-fbl__step:hover .ui-fbl__tools, .ui-fbl__step:focus-within .ui-fbl__tools { opacity: 1; }
.ui-fbl .ui-fbl__tool {
  width: 24px; height: 24px; border: none; border-radius: 5px; padding: 0 0;
  display: grid; place-items: center; cursor: pointer;
  background: transparent; color: var(--ui-fbl-muted);
}
.ui-fbl .ui-fbl__tool:hover { background: color-mix(in srgb, var(--ui-fbl-muted) 16%, transparent); color: var(--ui-fbl-ink); }
.ui-fbl .ui-fbl__tool:disabled { opacity: 0.35; cursor: default; }
.ui-fbl__mark { display: grid; gap: 1px; }
.ui-fbl__px { width: 4px; height: 4px; border-radius: 1px; }
.ui-fbl__paths { display: grid; gap: 0; align-items: stretch; justify-content: center; grid-auto-flow: column; grid-auto-columns: 1fr; width: max-content; }
.ui-fbl__path { flex: none; display: flex; flex-direction: column; align-items: center; position: relative; padding: 10px 10px 0; background: linear-gradient(var(--ui-fbl-border), var(--ui-fbl-border)) top / 2px 14px no-repeat; }
.ui-fbl__tail { flex: 1; width: 2px; min-height: 14px; background: var(--ui-fbl-border); }
.ui-fbl__path--skipped { opacity: 0.65; }
.ui-fbl__pathlabel { white-space: nowrap;
  font-size: var(--jk-text-caption, 11px); font-weight: 600; border-radius: var(--jk-radius-pill, 999px); padding: 1px 8px;
  border: 0;
  color: var(--ui-fbl-ink); background: color-mix(in srgb, var(--ui-fbl-accent, var(--ui-fbl-blue)) 12%, var(--ui-fbl-surface));
}
.ui-fbl__menuwrap { position: absolute; top: calc(100% + 4px); left: 0; right: 0; display: flex; justify-content: center; z-index: 6; }
.ui-fbl .ui-fbl__backdrop { position: fixed; inset: 0; z-index: 5; }
.ui-fbl__menu {
  position: relative; z-index: 6; flex: none; min-width: 190px; padding: 4px; display: flex; flex-direction: column;
  border: 1px solid var(--ui-fbl-border); border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-fbl-surface);
  box-shadow: 0 8px 24px color-mix(in srgb, black 14%, transparent);
}
.ui-fbl .ui-fbl__menuitem {
  font: inherit; display: flex; align-items: center; gap: 6px;
  padding: 4px 8px; border: none; border-radius: var(--jk-radius-xs, 6px); cursor: pointer;
  background: transparent; color: var(--ui-fbl-ink); text-align: left; font-size: var(--jk-text-small, 12.5px);
}
.ui-fbl .ui-fbl__menuitem:hover { background: color-mix(in srgb, var(--ui-fbl-primary) 10%, transparent); }
.ui-fbl__menuitem svg { color: var(--ui-fbl-muted); flex: none; }
.ui-fbl__empty {
  position: relative;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  padding: 34px 14px; color: var(--ui-fbl-muted); font-size: var(--jk-text-small, 12.5px);
}
.ui-fbl__sr {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip-path: inset(50%); white-space: nowrap;
}
@media (hover: none) { .ui-fbl__tools { opacity: 1; } }
@keyframes fbl-travel { from { background-position: 0 -100%; } to { background-position: 0 100%; } }
.ui-fbl__line--live {
  background: linear-gradient(to bottom, var(--ui-fbl-border) 10%, var(--ui-fbl-primary) 45%, var(--ui-fbl-border) 62%);
  background-size: 100% 200%;
  animation: fbl-travel 1s linear infinite;
}
@keyframes fbl-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.ui-fbl__path::before, .ui-fbl__path::after { content: ""; position: absolute; left: 0; right: 0; height: 2px; background: var(--ui-fbl-border); }
.ui-fbl__path::before { top: 0; }
.ui-fbl__path::after { bottom: 0; }
.ui-fbl__path:first-child::before, .ui-fbl__path:first-child::after { left: calc(50% - 1px); }
.ui-fbl__path:last-child::before, .ui-fbl__path:last-child::after { right: calc(50% - 1px); }
@media (prefers-reduced-motion: reduce) {
  .ui-fbl__line--live { animation: none; background: var(--ui-fbl-primary); }
  .ui-fbl__note--live { animation: none; background: none; color: var(--ui-fbl-ink); -webkit-background-clip: border-box; background-clip: border-box; }
  .ui-fbl__tools { transition: none; }
}
`;

function updateTree(
  steps: FlowStep[],
  id: string,
  fn: (siblings: FlowStep[], index: number) => FlowStep[] | null,
): FlowStep[] {
  const i = steps.findIndex((s) => s.id === id);
  if (i >= 0) return fn(steps, i) ?? steps;
  let changed = false;
  const next = steps.map((s) => {
    if (!s.paths) return s;
    const paths = s.paths.map((p) => {
      const ps = updateTree(p.steps, id, fn);
      if (ps !== p.steps) changed = true;
      return ps === p.steps ? p : { ...p, steps: ps };
    });
    return changed ? { ...s, paths } : s;
  });
  return changed ? next : steps;
}

function anyRunning(steps: FlowStep[], status?: Record<string, FlowStatus>): boolean {
  return steps.some(
    (s) =>
      status?.[s.id] === "running" ||
      (s.paths !== undefined && anyRunning(s.paths.flatMap((p) => p.steps), status)),
  );
}

function stepFromTemplate(t: FlowTemplate): FlowStep {
  const step: FlowStep = { id: newId(t.kind), kind: t.kind, title: t.title };
  if (t.detail !== undefined) step.detail = t.detail;
  if (t.icon !== undefined) step.icon = t.icon;
  if (t.paths !== undefined) step.paths = t.paths.map((p) => ({ ...p, id: newId(p.id), steps: [] }));
  return step;
}

function iconFor(t: { icon?: FlowIconName; kind: FlowStepKind }): (props: IconProps) => ReactNode {
  return FBL_ICONS[t.icon ?? FBL_KIND_DEFAULT[t.kind] ?? "task"];
}

function countSteps(steps: FlowStep[]): number {
  return steps.reduce(
    (n, s) => n + 1 + (s.paths?.reduce((m, p) => m + countSteps(p.steps), 0) ?? 0),
    0,
  );
}

const FBL_STATUS_CLASS: Record<FlowStatus, string> = {
  idle: "",
  running: "ui-fbl__step--running",
  done: "ui-fbl__step--done",
  failed: "ui-fbl__step--failed",
  skipped: "ui-fbl__step--skipped",
};

export function FlowEditor({
  name,
  steps,
  defaultSteps,
  onStepsChange,
  templates,
  triggers,
  status,
  selected,
  defaultSelected,
  onSelect,
  onRun,
  onStop,
  height = 420,
  labels,
  className,
}: FlowEditorProps) {
  const words = { ...LABELS, ...labels };
  const [innerSteps, setInnerSteps] = useState<FlowStep[]>(defaultSteps ?? []);
  const [innerSel, setInnerSel] = useState<string | null>(defaultSelected ?? null);
  const [menu, setMenu] = useState<{ key: string } | null>(null);
  const list = steps ?? innerSteps;
  const sel = selected !== undefined ? selected : innerSel;
  const tpls = templates ?? FBL_TEMPLATES;
  const trgList = triggers ?? FBL_TRIGGERS;
  const running = anyRunning(list, status);
  const canRun = onRun !== undefined && countSteps(list) >= 2;

  const commit = (next: FlowStep[]) => {
    setInnerSteps(next);
    onStepsChange?.(next);
  };

  const select = (id: string | null) => {
    setInnerSel(id);
    onSelect?.(id);
  };

  const addAfter = (afterId: string, t: FlowTemplate) => {
    const step = stepFromTemplate(t);
    commit(
      updateTree(list, afterId, (sibs, i) => [
        ...sibs.slice(0, i + 1),
        step,
        ...sibs.slice(i + 1),
      ]),
    );
  };

  const addFirst = (t: FlowTemplate) => {
    commit([stepFromTemplate(t), ...list]);
  };

  const addToPath = (stepId: string, pathId: string, t: FlowTemplate) => {
    const step = stepFromTemplate(t);
    commit(
      updateTree(list, stepId, (sibs, i) =>
        sibs.map((s, j) =>
          j === i
            ? { ...s, paths: s.paths?.map((p) => (p.id === pathId ? { ...p, steps: [step, ...p.steps] } : p)) }
            : s,
        ),
      ),
    );
  };

  const removeStep = (id: string) => {
    commit(
      updateTree(list, id, (sibs, i) => [...sibs.slice(0, i), ...sibs.slice(i + 1)]),
    );
    if (sel === id) select(null);
  };

  const moveStep = (id: string, dir: -1 | 1) => {
    commit(
      updateTree(list, id, (sibs, i) => {
        const j = i + dir;
        if (j < 0 || j >= sibs.length) return null;
        const next = [...sibs];
        const a = next[i];
        next[i] = next[j];
        next[j] = a;
        return next;
      }),
    );
  };

  const onEscRoot = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    if (menu) setMenu(null);
    else if (sel !== null) select(null);
  };

  const menuFor = (items: FlowTemplate[], onPick: (t: FlowTemplate) => void) => {
    return (
      <div className="ui-fbl__menuwrap">
        <button
          type="button"
          className="ui-fbl__backdrop"
          tabIndex={-1}
          aria-label={words.close}
          onClick={() => setMenu(null)}
        />
        <div className="ui-fbl__menu" role="menu">
          {items.map((t) => {
            const TI = iconFor(t);
            return (
              <button
                key={`${t.kind}-${t.title}`}
                type="button"
                role="menuitem"
                className="ui-fbl__menuitem"
                onClick={() => {
                  setMenu(null);
                  onPick(t);
                }}
              >
                <TI size={14} />
                <span>{t.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const addPoint = (key: string, label: string, onPick: (t: FlowTemplate) => void, live: boolean) => (
    <div className="ui-fbl__conn" onKeyDown={onMenuKeys}>
      <span className={cn("ui-fbl__line", live && "ui-fbl__line--live")} />
      <button
        type="button"
        className="ui-fbl__plus"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={menu?.key === key}
        onClick={() => setMenu(menu?.key === key ? null : { key })}
      >
        <Plus size={13} />
      </button>
      {menu?.key === key && menuFor(tpls, onPick)}
    </div>
  );

  const addTrigger = (
    <div className="ui-fbl__conn" onKeyDown={onMenuKeys}>
      <button
        type="button"
        className="ui-fbl__run"
        aria-haspopup="menu"
        aria-expanded={menu?.key === "trigger"}
        onClick={() => setMenu(menu?.key === "trigger" ? null : { key: "trigger" })}
      >
        <Plus size={12} /> {words.addTrigger}
      </button>
      {menu?.key === "trigger" && menuFor(trgList, addFirst)}
    </div>
  );

  const renderSteps = (items: FlowStep[]): ReactNode =>
    items.map((s, i) => {
      const st: FlowStatus = status?.[s.id] ?? "idle";
      const isSel = sel === s.id;
      const Icon = iconFor(s);
      return (
        <div key={s.id} className="ui-fbl__stack">
          <div
            role="button"
            tabIndex={0}
            aria-pressed={isSel}
            className={cn(
              "ui-fbl__step",
              FBL_STATUS_CLASS[st],
              isSel && "ui-fbl__step--selected",
            )}
            style={{ "--ui-fbl-accent": fblColor(s.id) } as CSSProperties}
            onClick={() => select(isSel ? null : s.id)}
            onKeyDown={(e) => {
              if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                select(isSel ? null : s.id);
              }
            }}
          >
            <div className="ui-fbl__top">
              <span className="ui-fbl__tile">
                {s.kind === "agent" ? (
                  <span
                    className="ui-fbl__mark"
                    style={{ gridTemplateColumns: "repeat(4, 4px)" }}
                  >
                    {pixelRows(s.id, 4).map((on, pi) => (
                      <span
                        key={pi}
                        className="ui-fbl__px"
                        style={{ background: on ? "currentColor" : "transparent" }}
                      />
                    ))}
                  </span>
                ) : (
                  <Icon size={15} />
                )}
              </span>
              <span className="ui-fbl__titles">
                <span className="ui-fbl__stitle">{s.title}</span>
                {st !== "idle" && <span className="ui-fbl__sr">{words.status[st]}</span>}
                {s.detail !== undefined && (
                  <span className="ui-fbl__sdetail">{s.detail}</span>
                )}
              </span>
              <span className="ui-fbl__tools">
                <button
                  type="button"
                  className="ui-fbl__tool"
                  aria-label={words.up}
                  disabled={i === 0 || s.kind === "trigger" || items[i - 1].kind === "trigger"}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveStep(s.id, -1);
                  }}
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  type="button"
                  className="ui-fbl__tool"
                  aria-label={words.down}
                  disabled={i === items.length - 1 || s.kind === "trigger"}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveStep(s.id, 1);
                  }}
                >
                  <ChevronDown size={13} />
                </button>
                <button
                  type="button"
                  className="ui-fbl__tool"
                  aria-label={words.remove}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeStep(s.id);
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            </div>
            {s.note !== undefined && (
              <span
                className={cn("ui-fbl__note", st === "running" && "ui-fbl__note--live")}
              >
                {s.note}
              </span>
            )}
          </div>
          {s.paths !== undefined && (
            <>
            <span className="ui-fbl__line" />
            <div className="ui-fbl__paths">
              {s.paths.map((p) => (
                <div
                  key={p.id}
                  className={cn(
                    "ui-fbl__path",
                    status?.[p.id] === "skipped" && "ui-fbl__path--skipped",
                  )}
                >
                  <span
                    className="ui-fbl__pathlabel"
                    style={{ "--ui-fbl-accent": fblColor(p.id) } as CSSProperties}
                  >
                    {p.label}
                  </span>
                  {addPoint(
                    `path:${s.id}:${p.id}`,
                    words.addTo(p.label),
                    (t) => addToPath(s.id, p.id, t),
                    false,
                  )}
                  {renderSteps(p.steps)}
                  <span className="ui-fbl__tail" />
                </div>
              ))}
            </div>
            </>
          )}
          {addPoint(s.id, words.addAfter(s.title), (t) => addAfter(s.id, t), st === "running")}
        </div>
      );
    });

  return (
    <div className={cn("ui-fbl", className)} style={{ height }} onKeyDown={onEscRoot}>
      <style href="ui-fbl" precedence="default">{FBL_CSS}</style>
      <header className="ui-fbl__header">
        <span className="ui-fbl__name">{name ?? words.untitled}</span>
        <span className="ui-fbl__runcount">{words.steps(countSteps(list))}</span>
        {running && onStop ? (
          <button type="button" className="ui-fbl__stop" onClick={onStop}>
            <Square size={11} /> {words.stop}
          </button>
        ) : onRun && !running ? (
          <button type="button" className="ui-fbl__run" disabled={!canRun} onClick={onRun}>
            <Play size={11} /> {words.run}
          </button>
        ) : null}
      </header>
      <div className="ui-fbl__canvas">
        {list.length === 0 ? (
          <div className="ui-fbl__empty">
            <span>{words.empty}</span>
            {addTrigger}
          </div>
        ) : (
          <div className="ui-fbl__flow">
            {list[0].kind !== "trigger" && (
              <>
                {addTrigger}
                <span className="ui-fbl__line" />
              </>
            )}
            {renderSteps(list)}
          </div>
        )}
      </div>
    </div>
  );
}
