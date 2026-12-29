"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, type SVGProps } from "react";

/** Copies on pages served over plain http, which have no navigator.clipboard. */
function copyByHand(text: string): boolean {
  const back = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.style.cssText = "position:fixed;opacity:0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (back instanceof HTMLElement) back.focus({ preventScroll: true });
  return copied;
}

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  if (!copyByHand(text)) throw new Error("copy failed");
}

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowLeft = (props: IconProps) => <Icon {...props}><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Copy = (props: IconProps) => <Icon {...props}><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></Icon>;
const CopyPlus = (props: IconProps) => <Icon {...props}><line x1="15" x2="15" y1="12" y2="18" /><line x1="12" x2="18" y1="15" y2="15" /><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></Icon>;
const Eye = (props: IconProps) => <Icon {...props}><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></Icon>;
const FolderOpen = (props: IconProps) => <Icon {...props}><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" /></Icon>;
const Info = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></Icon>;
const LayoutGrid = (props: IconProps) => <Icon {...props}><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></Icon>;
const List = (props: IconProps) => <Icon {...props}><path d="M3 5h.01" /><path d="M3 12h.01" /><path d="M3 19h.01" /><path d="M8 5h13" /><path d="M8 12h13" /><path d="M8 19h13" /></Icon>;
const MoreHorizontal = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const Trash2 = (props: IconProps) => <Icon {...props}><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type FinderStatus = "running" | "waiting" | "failed" | "done" | "idle";

export type FinderFile = {
  id: string;
  name: string;
  /** Defaults to the name's extension. */
  type?: string;
  logo?: ReactNode;
  tool?: string;
  detail?: string;
  size?: string;
  duration?: string;
  updated?: string;
  failed?: boolean;
  request?: string;
  response?: string;
};

export type FinderAgent = {
  id: string;
  name: string;
  /** Its tag and word; idle has none. */
  status?: FinderStatus;
  model?: string;
  logo?: ReactNode;
  task?: string;
  tokens?: number;
  cost?: number;
  updated?: string;
  /** 0–1 — the bar under a running agent's folder; without it the bar shimmers. */
  progress?: number;
  /** Subagents — folders inside this one, on top of its files. */
  children?: FinderAgent[];
  files?: FinderFile[];
};

export type FinderView = "icons" | "list";

/** What the app does with a target; opening, Quick Look and copying the finder does itself. */
export type FinderAction = "info" | "pause" | "start" | "restart" | "retry" | "duplicate" | "remove";

export type FinderTarget = { kind: "agent"; agent: FinderAgent } | { kind: "file"; file: FinderFile };

export type FinderPoint = { x: number; y: number };

export type FinderArrange = {
  /** Where every icon in the folder now sits, in pixels, by "agent:id" or "file:id". Empty once lined up again. */
  positions: Record<string, FinderPoint>;
  /** The open agent, or null at the top. */
  folder: string | null;
};

const FINDER_CSS = `
.ui-af, .ui-af * { box-sizing: border-box; }
:where(.ui-af :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-af {
  width: 100%;
  --ui-af-surface: var(--jk-surface, #ffffff);
  --ui-af-soft: var(--jk-fill, #f4f4f5);
  --ui-af-border: var(--jk-line-strong, #e4e4e7);
  --ui-af-ink: var(--jk-ink, #18181b);
  --ui-af-muted: var(--jk-sub, #71717a);
  --ui-af-focus: var(--jk-focus, #2563eb);
  --ui-af-blue: var(--jk-blue, #2563eb);
  --ui-af-green: var(--jk-green-text, #15803d);
  --ui-af-green-fill: var(--jk-green, #0abe3a);
  --ui-af-amber: var(--jk-warm-text, #b45309);
  --ui-af-amber-fill: var(--jk-yellow, #f9b000);
  --ui-af-red: var(--jk-red-text, #c81e1e);
  --ui-af-red-fill: var(--jk-red, #f44712);
  --ui-af-primary: var(--jk-primary, #18181b);
  --ui-af-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-af {
  --ui-af-surface: var(--jk-surface, #18181b);
  --ui-af-soft: var(--jk-fill, #27272a);
  --ui-af-border: var(--jk-line-strong, #3f3f46);
  --ui-af-ink: var(--jk-ink, #fafafa);
  --ui-af-muted: var(--jk-sub, #a1a1aa);
  --ui-af-focus: var(--jk-focus, #60a5fa);
  --ui-af-blue: var(--jk-blue, #60a5fa);
  --ui-af-green: var(--jk-green-text, #4ade80);
  --ui-af-green-fill: var(--jk-green, #0abe3a);
  --ui-af-amber: var(--jk-warm-text, #fbbf24);
  --ui-af-amber-fill: var(--jk-yellow, #f9b000);
  --ui-af-red: var(--jk-red-text, #f87171);
  --ui-af-red-fill: var(--jk-red, #f44712);
  --ui-af-primary: var(--jk-primary, #fafafa);
  --ui-af-on-primary: var(--jk-on-primary, #18181b);
}
.ui-af {
  width: 100%;
  container-type: inline-size;
  color: var(--ui-af-ink);
  font-size: var(--jk-text-small, 12.5px);
}
.ui-af * { box-sizing: border-box; }
.ui-af button { font: inherit; color: inherit; cursor: pointer; }
.ui-af button:focus-visible { outline: 2px solid var(--ui-af-focus); outline-offset: 1px; }
.ui-af__win { position: relative; overflow: hidden; border: 1px solid var(--ui-af-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-af-surface); }
.ui-af__chrome { display: flex; align-items: center; gap: 8px; min-height: 42px; padding: 6px 10px; border-bottom: 1px solid var(--ui-af-border); }
.ui-af__lights { display: flex; gap: 5px; flex: none; }
.ui-af__light { width: 10px; height: 10px; border-radius: 50%; opacity: 0.7; }
.ui-af__light--close { background: var(--ui-af-red-fill); }
.ui-af__light--min { background: var(--ui-af-amber-fill); }
.ui-af__light--zoom { background: var(--ui-af-green-fill); }
.ui-af__head { flex: 1; min-width: 0; }
.ui-af__title, .ui-af__subtitle { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-af__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-af__subtitle { font-size: var(--jk-text-caption, 11px); color: var(--ui-af-muted); }
.ui-af .ui-af__tool { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0 0; border: 1px solid var(--ui-af-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-af-surface); }
.ui-af .ui-af__tool:hover, .ui-af .ui-af__tool[aria-pressed="true"], .ui-af .ui-af__tool[aria-expanded="true"] { background: color-mix(in srgb, var(--ui-af-ink) 9%, var(--ui-af-surface)); }
.ui-af__views { display: flex; gap: 4px; flex: none; }
.ui-af__body { position: relative; min-height: 230px; padding: 10px 12px; overflow-x: auto; background: var(--ui-af-soft); }
.ui-af__grid { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 5px; }
.ui-af .ui-af__item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 96px;
  padding: 6px 4px 5px;
  border: 1px solid transparent;
  border-radius: var(--jk-radius-s, 8px);
  background: none;
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
}
.ui-af .ui-af__item--moved { position: absolute; }
.ui-af .ui-af__item[aria-pressed="true"], .ui-af .ui-af__row[aria-pressed="true"] { background: color-mix(in srgb, var(--ui-af-primary) 14%, transparent); border-color: var(--ui-af-primary); }
.ui-af__iconwrap { position: relative; width: 56px; height: 48px; display: flex; align-items: flex-end; justify-content: center; }
.ui-af__folder { position: relative; width: 54px; height: 40px; border-radius: 3px var(--jk-radius-s, 8px) var(--jk-radius-s, 8px) var(--jk-radius-s, 8px); background: color-mix(in srgb, var(--ui-af-blue) 38%, var(--ui-af-surface)); }
.ui-af__folder::before { content: ""; position: absolute; top: -6px; left: 0; width: 24px; height: 8px; border-radius: 4px var(--jk-radius-s, 8px) 0 0; background: color-mix(in srgb, var(--ui-af-blue) 50%, var(--ui-af-surface)); }
.ui-af__folderlogo { position: absolute; right: -8px; bottom: -6px; display: flex; padding: 2px; border-radius: 50%; background: var(--ui-af-soft); }
.ui-af__mark { display: inline-flex; align-items: center; justify-content: center; flex: none; border-radius: 50%; color: white; font-weight: 700; line-height: 1; }
.ui-af__file { position: relative; display: flex; align-items: center; justify-content: center; width: 38px; height: 46px; border: 1px solid var(--ui-af-border); border-radius: 4px; background: var(--ui-af-surface); color: var(--ui-af-muted); font-size: var(--jk-text-caption, 11px); font-weight: 700; }
.ui-af__file--failed { border-color: var(--ui-af-red-fill); color: var(--ui-af-red); }
.ui-af__file--small { width: 24px; height: 22px; font-size: var(--jk-text-caption, 11px); }
.ui-af__label { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; max-width: 88px; font-size: var(--jk-text-caption, 11px); line-height: 1.3; text-align: center; overflow-wrap: anywhere; }
.ui-af__status { display: inline-flex; align-items: center; gap: 4px; flex: none; font-size: var(--jk-text-caption, 11px); line-height: 1.3; white-space: nowrap; }
.ui-af__status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ui-af__status--running { color: var(--ui-af-blue); }
.ui-af__status--waiting { color: var(--ui-af-amber); }
.ui-af__status--failed { color: var(--ui-af-red); }
.ui-af__status--done { color: var(--ui-af-green); }
.ui-af__prog { display: block; position: relative; overflow: hidden; width: 56px; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-af-ink) 14%, transparent); }
.ui-af__progfill { display: block; height: 100%; border-radius: 2px; background: var(--ui-af-blue); transition: width 0.3s ease; }
.ui-af__progfill--open { width: 40%; animation: ui-af-shimmer 1.4s linear infinite; }
@keyframes ui-af-shimmer { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
.ui-af__listhead { display: flex; gap: 8px; padding: 0 8px 5px; border-bottom: 1px solid var(--ui-af-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-af-muted); }
.ui-af__list { display: flex; flex-direction: column; padding-top: 4px; }
.ui-af .ui-af__row { display: flex; align-items: center; gap: 8px; padding: 4px 7px; border: 1px solid transparent; border-radius: var(--jk-radius-xs, 6px); background: none; text-align: left; user-select: none; -webkit-user-select: none; }
.ui-af__namecol { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; }
.ui-af__rowname, .ui-af__kind { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-af__kind { flex: none; width: 140px; font-size: var(--jk-text-caption, 11px); color: var(--ui-af-muted); }
.ui-af__size { flex: none; width: 96px; font-size: var(--jk-text-caption, 11px); color: var(--ui-af-muted); text-align: right; white-space: nowrap; }
.ui-af__empty { padding: 24px 7px; text-align: center; font-size: var(--jk-text-caption, 11px); color: var(--ui-af-muted); }
.ui-af__foot { display: flex; flex-wrap: wrap; gap: 2px 8px; min-height: 28px; padding: 5px 10px; border-top: 1px solid var(--ui-af-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-af-muted); }
.ui-af__said { margin-left: auto; }
.ui-af__shade { position: absolute; inset: 0; z-index: 15; }
.ui-af__menu { position: absolute; z-index: 20; width: 190px; max-height: calc(100% - 16px); overflow-y: auto; padding: 4px; border: 1px solid var(--ui-af-border); border-radius: var(--jk-radius, 10px); background: var(--ui-af-surface); box-shadow: 0 8px 24px color-mix(in srgb, black 18%, transparent); }
.ui-af .ui-af__menuitem { display: flex; align-items: center; gap: 6px; width: 100%; padding: 4px 7px; border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; text-align: left; }
.ui-af button.ui-af__menuitem { font-size: var(--jk-text-caption, 11px); }
.ui-af .ui-af__menuitem:is(:hover, :focus-visible) { background: color-mix(in srgb, var(--ui-af-focus) 14%, transparent); }
.ui-af__menuitem svg { color: var(--ui-af-muted); }
.ui-af__ql { position: absolute; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, black 45%, transparent); }
.ui-af__qlwin { display: flex; flex-direction: column; width: min(480px, calc(100% - 24px)); max-height: calc(100% - 24px); border: 1px solid var(--ui-af-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-af-surface); }
.ui-af__qlhead { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-bottom: 1px solid var(--ui-af-border); }
.ui-af__qltitle { flex: 1; min-width: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-af__qlbody { overflow: auto; padding: 7px 10px; display: flex; flex-direction: column; gap: 8px; }
.ui-af__qlmeta { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; margin: 0; font-size: var(--jk-text-caption, 11px); }
.ui-af__qlmeta dt { color: var(--ui-af-muted); }
.ui-af__qlmeta dd { margin: 0; overflow-wrap: anywhere; }
.ui-af__qlpane { border: 1px solid var(--ui-af-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-af-soft); }
.ui-af__qlpanehead { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 8px; border-bottom: 1px solid var(--ui-af-border); font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-af-muted); }
.ui-af .ui-af__copy { display: inline-flex; align-items: center; gap: 4px; min-height: 24px; padding: 0 8px; border: 1px solid var(--ui-af-border); border-radius: var(--jk-radius-xs, 6px); background: var(--ui-af-surface); }
.ui-af__qlpre { margin: 0; padding: 6px 8px; max-height: 180px; overflow: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
@container (max-width: 520px) {
  .ui-af__kind { display: none; }
  .ui-af__lights { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-af__progfill { transition: none; }
  .ui-af__progfill--open { width: 100%; opacity: 0.4; animation: none; }
}
`;

const MARK_INKS = ["#4f6bed", "#0d9488", "#c2410c", "#7c3aed", "#be185d", "#15803d", "#a16207", "#0369a1"];

function Mark({ agent, size }: { agent: FinderAgent; size: number }) {
  if (agent.logo) return <span className="ui-af__mark" style={{ width: size, height: size, color: "inherit" }}>{agent.logo}</span>;
  const hash = [...agent.id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 0);
  return (
    <span className="ui-af__mark" style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.5)), background: MARK_INKS[hash % MARK_INKS.length] }} aria-hidden="true">
      {agent.name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}

function FileIcon({ file, small = false }: { file: FinderFile; small?: boolean }) {
  const dot = file.name.lastIndexOf(".");
  const type = file.type ?? (dot > 0 ? file.name.slice(dot + 1) : "");
  return (
    <span className={cn("ui-af__file", file.failed && "ui-af__file--failed", small && "ui-af__file--small")} aria-hidden="true">
      {file.logo ?? type.slice(0, 4).toUpperCase()}
    </span>
  );
}

const keyOf = (target: FinderTarget) => (target.kind === "agent" ? `agent:${target.agent.id}` : `file:${target.file.id}`);
const nameOf = (target: FinderTarget) => (target.kind === "agent" ? target.agent.name : target.file.name);
const ITEM_W = 96;
const ITEM_H = 108;

export type AgentSearchListProps = {
  title?: string;
  /** Line under the title at the top level; inside a folder the way there stands in its place. */
  subtitle?: string;
  /** Initial view; icons is the default. */
  defaultView?: FinderView;
  /** Agents shown in the window; children render as sub-folders. */
  agents: FinderAgent[];
  /** Files at the top level. A folder's own files are in its agent. */
  files?: FinderFile[];
  view?: FinderView;
  onViewChange?: (view: FinderView) => void;
  /** Called when an agent's folder opens. */
  onOpen?: (agent: FinderAgent) => void;
  /** Called when a file opens. A file with a request or response opens in Quick Look too; without this, others don't open. */
  onOpenFile?: (file: FinderFile) => void;
  onSelect?: (target: FinderTarget | null) => void;
  /** Shows Pause, Retry, Duplicate, Remove and Info in the menu — the app carries them out. */
  onAction?: (action: FinderAction, target: FinderTarget) => void;
  /** Reports icon positions after a drag or lining up. */
  onArrange?: (arrange: FinderArrange) => void;
  labels?: Partial<AgentSearchListLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type AgentSearchListLabels = {
  title: string;
  back: string;
  icons: string;
  list: string;
  lineUp: string;
  actions: string;
  name: string;
  kind: string;
  size: string;
  agent: string;
  file: string;
  empty: string;
  status: Record<Exclude<FinderStatus, "idle">, string>;
  action: Record<FinderAction, string>;
  open: string;
  quickLook: string;
  close: string;
  copy: string;
  copyId: string;
  copyRequest: string;
  copyResponse: string;
  copied: string;
  copyFailed: string;
  request: string;
  response: string;
  tool: string;
  duration: string;
  updated: string;
  count: (agents: number, files: number) => string;
  tokens: (n: number) => string;
  cost: (usd: number) => string;
};

const LABELS: AgentSearchListLabels = {
  title: "Agents",
  back: "Back",
  icons: "Icon view",
  list: "List view",
  lineUp: "Line up",
  actions: "Actions",
  name: "Name",
  kind: "Kind",
  size: "Size",
  agent: "Agent",
  file: "File",
  empty: "This folder is empty",
  status: { running: "Running", waiting: "Waiting", failed: "Failed", done: "Done" },
  action: { info: "Info", pause: "Pause", start: "Start", restart: "Run again", retry: "Try again", duplicate: "Duplicate", remove: "Remove" },
  open: "Open",
  quickLook: "Quick Look",
  close: "Close",
  copy: "Copy",
  copyId: "Copy ID",
  copyRequest: "Copy request",
  copyResponse: "Copy response",
  copied: "Copied",
  copyFailed: "Couldn't copy",
  request: "Request",
  response: "Response",
  tool: "Tool",
  duration: "Duration",
  updated: "Updated",
  count: (agents, files) => `${agents} ${agents === 1 ? "agent" : "agents"}, ${files} ${files === 1 ? "file" : "files"}`,
  tokens: (n) => `${n.toLocaleString("en-US")} tokens`,
  cost: (usd) => `$${usd.toFixed(2)}`,
};

type Item = { key: string; target: FinderTarget };
type MenuAt = { x: number; y: number; pointer: boolean };

const MENU_ITEMS = '[role^="menuitem"]:not(:disabled), [role="option"]:not([aria-disabled="true"]):not(:disabled)';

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

export function AgentSearchList({
  title,
  subtitle,
  defaultView = "icons",
  agents,
  files = [],
  view,
  onViewChange,
  onOpen,
  onOpenFile,
  onSelect,
  onAction,
  onArrange,
  labels,
  className,
}: AgentSearchListProps) {
  const words = { ...LABELS, ...labels };
  const [path, setPath] = useState<string[]>([]);
  const [innerView, setInnerView] = useState<FinderView>(defaultView);
  const [picked, setPicked] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const [looking, setLooking] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, Record<string, FinderPoint>>>({});
  const [said, setSaid] = useState("");
  const winRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ key: string; x: number; y: number; from: Record<string, FinderPoint>; now: Record<string, FinderPoint> | null } | null>(null);
  const dragged = useRef(false);
  const touched = useRef(false);
  const focusNext = useRef<string | null>(null);

  // The open folder is found again on every render, so it shows what the app knows now
  const trail: FinderAgent[] = [];
  for (const id of path) {
    const next = (trail.at(-1)?.children ?? (trail.length ? [] : agents)).find((agent) => agent.id === id);
    if (!next) break;
    trail.push(next);
  }
  const folder = trail.at(-1);
  const folderKey = trail.map((agent) => agent.id).join("/");
  const shownAgents = folder ? (folder.children ?? []) : agents;
  const shownFiles = folder ? (folder.files ?? []) : files;
  const items: Item[] = [
    ...shownAgents.map((agent) => ({ kind: "agent" as const, agent })),
    ...shownFiles.map((file) => ({ kind: "file" as const, file })),
  ].map((target) => ({ key: keyOf(target), target }));
  const selected = items.find((item) => item.key === picked)?.target;
  const looked = shownFiles.find((file) => file.id === looking);
  const activeView = view ?? innerView;

  const spots = placed[folderKey];
  const lowest = Math.max(0, ...Object.values(spots ?? {}).map((spot) => spot.y));
  const late = spots ? items.filter((item) => !spots[item.key]).map((item) => item.key) : [];
  const spotOf = (key: string): FinderPoint | undefined =>
    spots && (spots[key] ?? { x: (late.indexOf(key) % 3) * (ITEM_W + 6), y: lowest + ITEM_H * (1 + Math.floor(late.indexOf(key) / 3)) });
  const floor = spots ? Math.max(...items.map((item) => spotOf(item.key)?.y ?? 0)) + ITEM_H : undefined;

  const itemEl = (key: string) => [...(bodyRef.current?.querySelectorAll<HTMLElement>("[data-key]") ?? [])].find((el) => el.dataset.key === key);
  useEffect(() => {
    if (focusNext.current === null) return;
    const el = itemEl(focusNext.current) ?? bodyRef.current?.querySelector<HTMLElement>("[data-key]") ?? winRef.current?.querySelector<HTMLElement>("button");
    focusNext.current = null;
    el?.focus();
  }, [folderKey, looking]);
  useLayoutEffect(() => {
    const el = menuRef.current;
    const win = winRef.current;
    if (!menu || !el || !win) return;
    el.style.left = `${Math.max(8, Math.min(menu.x, win.clientWidth - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(menu.y, win.clientHeight - el.offsetHeight - 8))}px`;
    if (menu.pointer) el.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [menu]);

  const select = (target: FinderTarget) => {
    setSaid("");
    if (picked === keyOf(target)) return;
    setPicked(keyOf(target));
    onSelect?.(target);
  };
  const goTo = (next: string[], focus: string) => {
    setPath(next);
    setPicked(null);
    setSaid("");
    focusNext.current = focus;
    onSelect?.(null);
  };
  const canLook = (file: FinderFile) => Boolean(file.request || file.response);
  const canOpen = (target: FinderTarget) => target.kind === "agent" || canLook(target.file) || onOpenFile !== undefined;
  const open = (target: FinderTarget) => {
    if (target.kind === "agent") {
      goTo([...trail.map((agent) => agent.id), target.agent.id], "");
      onOpen?.(target.agent);
      return;
    }
    if (canLook(target.file)) setLooking(target.file.id);
    onOpenFile?.(target.file);
  };
  const closeLook = () => {
    focusNext.current = `file:${looking}`;
    setLooking(null);
  };
  const copy = async (text: string) => {
    try {
      await writeClipboard(text);
      setSaid(words.copied);
    } catch {
      setSaid(words.copyFailed);
    }
  };

  type Entry = { label: string; icon: ReactNode; run: () => void };
  const entries = (target: FinderTarget): Entry[] => {
    const ask = (action: FinderAction, icon: ReactNode): Entry => ({ label: words.action[action], icon, run: () => onAction?.(action, target) });
    const list: Entry[] = canOpen(target)
      ? [target.kind === "file" && canLook(target.file) ? { label: words.quickLook, icon: <Eye size={13} />, run: () => open(target) } : { label: words.open, icon: <FolderOpen size={13} />, run: () => open(target) }]
      : [];
    const status = target.kind === "agent" ? target.agent.status : target.file.failed ? "failed" : undefined;
    if (onAction) {
      if (status === "running") list.push(ask("pause", <Pause size={13} />));
      if (status === "waiting" || (status === "idle" && target.kind === "agent")) list.push(ask("start", <Play size={13} />));
      if (status === "failed") list.push(ask("retry", <RotateCcw size={13} />));
      if (status === "done") list.push(ask("restart", <RotateCcw size={13} />));
      list.push(ask("info", <Info size={13} />));
    }
    if (target.kind === "agent") {
      list.push({ label: words.copyId, icon: <Copy size={13} />, run: () => void copy(target.agent.id) });
      if (onAction) list.push(ask("duplicate", <CopyPlus size={13} />));
    } else {
      const { request, response } = target.file;
      if (request) list.push({ label: words.copyRequest, icon: <Copy size={13} />, run: () => void copy(request) });
      if (response) list.push({ label: words.copyResponse, icon: <Copy size={13} />, run: () => void copy(response) });
    }
    if (onAction) list.push(ask("remove", <Trash2 size={13} />));
    return list;
  };
  const actions = selected ? entries(selected) : [];

  const startDrag = (e: PointerEvent<HTMLElement>, key: string) => {
    touched.current = e.pointerType === "touch";
    dragged.current = false;
    const body = bodyRef.current;
    if (e.button !== 0 || touched.current || !body) return;
    const base = body.getBoundingClientRect();
    const zoom = body.currentCSSZoom ?? 1;
    const from = Object.fromEntries(
      [...body.querySelectorAll<HTMLElement>("[data-key]")].map((el) => {
        const box = el.getBoundingClientRect();
        const spot = spots?.[el.dataset.key ?? ""];
        return [el.dataset.key ?? "", spot ?? { x: (box.left - base.left) / zoom + body.scrollLeft, y: (box.top - base.top) / zoom }];
      }),
    );
    drag.current = { key, x: e.clientX, y: e.clientY, from, now: null };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveDrag = (e: PointerEvent<HTMLElement>) => {
    const one = drag.current;
    if (!one) return;
    const zoom = e.currentTarget.currentCSSZoom ?? 1;
    const dx = (e.clientX - one.x) / zoom;
    const dy = (e.clientY - one.y) / zoom;
    if (!one.now && Math.abs(dx) + Math.abs(dy) < 4) return;
    const start = one.from[one.key];
    const widest = (bodyRef.current?.clientWidth ?? 0) - ITEM_W;
    one.now = { ...one.from, [one.key]: { x: Math.max(0, Math.min(widest, start.x + dx)), y: Math.max(0, start.y + dy) } };
    dragged.current = true;
    setPlaced((all) => ({ ...all, [folderKey]: one.now ?? {} }));
  };
  const endDrag = (cancelled: boolean) => {
    const one = drag.current;
    drag.current = null;
    if (!one?.now) return;
    if (cancelled) setPlaced((all) => ({ ...all, [folderKey]: one.from }));
    else onArrange?.({ positions: one.now, folder: folder?.id ?? null });
  };

  const moveFocus = (e: KeyboardEvent<HTMLElement>) => {
    const els = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-key]")];
    const at = els.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    let to: HTMLElement | undefined;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const target = items.find((item) => item.key === els[at].dataset.key)?.target;
      if (!target) return;
      select(target);
      if (canOpen(target)) open(target);
      return;
    }
    if (e.key === "Home") to = els[0];
    else if (e.key === "End") to = els.at(-1);
    else if (activeView === "list" && (e.key === "ArrowDown" || e.key === "ArrowUp")) to = els[at + (e.key === "ArrowDown" ? 1 : -1)];
    else if (activeView === "icons" && e.key.startsWith("Arrow")) {
      const here = els[at].getBoundingClientRect();
      const across = e.key === "ArrowLeft" || e.key === "ArrowRight";
      const sign = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      let best = Infinity;
      for (const el of els) {
        const box = el.getBoundingClientRect();
        const dx = box.left - here.left;
        const dy = box.top - here.top;
        const ahead = (across ? dx : dy) * sign;
        const far = ahead + 2 * Math.abs(across ? dy : dx);
        if (ahead > 8 && (!across || Math.abs(dy) < ITEM_H / 2) && far < best) {
          best = far;
          to = el;
        }
      }
    } else return;
    e.preventDefault();
    const target = items.find((item) => item.key === to?.dataset.key)?.target;
    to?.focus();
    if (target) select(target);
  };

  const handlers = ({ key, target }: Item) => ({
    type: "button" as const,
    "data-key": key,
    "aria-pressed": picked === key,
    tabIndex: key === (selected ? picked : items[0]?.key) ? 0 : -1,
    onClick: () => {
      if (dragged.current) return;
      if (touched.current && picked === key && canOpen(target)) open(target);
      else select(target);
    },
    onDoubleClick: () => {
      if (!touched.current && !dragged.current && canOpen(target)) open(target);
    },
    onContextMenu: (e: MouseEvent) => {
      const win = winRef.current?.getBoundingClientRect();
      const zoom = winRef.current?.currentCSSZoom ?? 1;
      if (!win || entries(target).length === 0) return;
      e.preventDefault();
      endDrag(true);
      select(target);
      setMenu({ x: (e.clientX - win.left) / zoom, y: (e.clientY - win.top) / zoom, pointer: true });
    },
  });
  const status = (target: FinderTarget) => {
    const now = target.kind === "agent" ? target.agent.status : target.file.failed ? "failed" : undefined;
    return now && now !== "idle" ? <span className={cn("ui-af__status", `ui-af__status--${now}`)}>{words.status[now]}</span> : null;
  };
  const progress = (agent: FinderAgent) => {
    const known = Number.isFinite(agent.progress) ? Math.round(Math.max(0, Math.min(1, agent.progress ?? 0)) * 100) : undefined;
    return (
      <span className="ui-af__prog" role="progressbar" aria-label={agent.name} aria-valuenow={known} aria-valuemin={0} aria-valuemax={100}>
        <span className={cn("ui-af__progfill", known === undefined && "ui-af__progfill--open")} style={known === undefined ? undefined : { width: `${known}%` }} />
      </span>
    );
  };
  const size = (target: FinderTarget) => {
    if (target.kind === "file") return target.file.size ?? target.file.duration ?? target.file.updated ?? "";
    const { tokens, cost, updated } = target.agent;
    return tokens !== undefined ? words.tokens(tokens) : cost !== undefined ? words.cost(cost) : (updated ?? "");
  };
  const about = selected ? (selected.kind === "agent" ? selected.agent.task : selected.file.detail) : undefined;

  const icon = (item: Item) => {
    const { key, target } = item;
    const spot = spotOf(key);
    const place: CSSProperties | undefined = spot && { left: `${spot.x}px`, top: `${spot.y}px` };
    return (
      <button
        key={key}
        {...handlers(item)}
        className={cn("ui-af__item", spot && "ui-af__item--moved")}
        style={place}
        title={nameOf(target)}
        onPointerDown={(e) => startDrag(e, key)}
        onPointerMove={moveDrag}
        onPointerUp={() => endDrag(false)}
        onPointerCancel={() => endDrag(true)}
      >
        <span className="ui-af__iconwrap">
          {target.kind === "agent" ? (
            <span className="ui-af__folder">
              <span className="ui-af__folderlogo">
                <Mark agent={target.agent} size={18} />
              </span>
            </span>
          ) : (
            <FileIcon file={target.file} />
          )}
        </span>
        <span className="ui-af__label">{nameOf(target)}</span>
        {status(target)}
        {target.kind === "agent" && target.agent.status === "running" ? progress(target.agent) : null}
      </button>
    );
  };
  const row = (item: Item) => {
    const { key, target } = item;
    return (
      <button key={key} {...handlers(item)} className="ui-af__row" onPointerDown={(e) => {
        touched.current = e.pointerType === "touch";
        dragged.current = false;
      }}>
        <span className="ui-af__namecol">
          {target.kind === "agent" ? <Mark agent={target.agent} size={20} /> : <FileIcon file={target.file} small />}
          <span className="ui-af__rowname" title={nameOf(target)}>{nameOf(target)}</span>
          {status(target)}
        </span>
        <span className="ui-af__kind">{target.kind === "agent" ? (target.agent.model ?? words.agent) : (target.file.tool ?? target.file.type ?? words.file)}</span>
        <span className="ui-af__size">{size(target)}</span>
      </button>
    );
  };

  return (
    <div className={cn("ui-af", className)}>
      <style href="ui-af" precedence="default">{FINDER_CSS}</style>
      <div className="ui-af__win" ref={winRef}>
        <div inert={looked !== undefined}>
          <div className="ui-af__chrome">
            <span className="ui-af__lights" aria-hidden="true">
              <span className="ui-af__light ui-af__light--close" />
              <span className="ui-af__light ui-af__light--min" />
              <span className="ui-af__light ui-af__light--zoom" />
            </span>
            {folder && (
              <button type="button" className="ui-af__tool" onClick={() => goTo(trail.slice(0, -1).map((agent) => agent.id), `agent:${folder.id}`)} aria-label={words.back} title={words.back}>
                <ArrowLeft size={14} />
              </button>
            )}
            <span className="ui-af__head">
              <span className="ui-af__title">{folder?.name ?? title ?? words.title}</span>
              {folder ? (
                <span className="ui-af__subtitle">{[title ?? words.title, ...trail.map((agent) => agent.name)].join(" › ")}</span>
              ) : subtitle ? (
                <span className="ui-af__subtitle">{subtitle}</span>
              ) : null}
            </span>
            {actions.length > 0 && (
              <span
                onKeyDown={(e) => {
                  onMenuKeys(e);
                  if (e.key === "Escape") setMenu(null);
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
                }}
              >
                <button
                  type="button"
                  className="ui-af__tool"
                  aria-haspopup="menu"
                  aria-expanded={menu !== null}
                  aria-label={selected ? `${words.actions}: ${nameOf(selected)}` : words.actions}
                  onClick={(e) => setMenu(menu ? null : { x: e.currentTarget.offsetLeft - 150, y: e.currentTarget.offsetTop + 32, pointer: false })}
                >
                  <MoreHorizontal size={14} />
                </button>
                {menu && (
                  <>
                    <span className="ui-af__shade" onClick={() => setMenu(null)} onContextMenu={(e) => {
                      e.preventDefault();
                      setMenu(null);
                    }} />
                    <div className="ui-af__menu" role="menu" aria-label={words.actions} ref={menuRef}>
                      {actions.map((entry) => (
                        <button key={entry.label} type="button" className="ui-af__menuitem" role="menuitem" tabIndex={-1} onClick={() => {
                          setMenu(null);
                          entry.run();
                        }}>
                          {entry.icon}
                          {entry.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </span>
            )}
            <span className="ui-af__views">
              {spots && activeView === "icons" ? (
                <button type="button" className="ui-af__copy" onClick={() => {
                  setPlaced((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== folderKey)));
                  onArrange?.({ positions: {}, folder: folder?.id ?? null });
                }}>
                  {words.lineUp}
                </button>
              ) : null}
              {(["icons", "list"] as const).map((one) => (
                <button key={one} type="button" className="ui-af__tool" aria-pressed={activeView === one} aria-label={words[one]} title={words[one]} onClick={() => {
                  setInnerView(one);
                  if (one !== activeView) onViewChange?.(one);
                }}>
                  {one === "icons" ? <LayoutGrid size={14} /> : <List size={14} />}
                </button>
              ))}
            </span>
          </div>
          <div className="ui-af__body" ref={bodyRef} onKeyDown={moveFocus}>
            {items.length === 0 ? (
              <div className="ui-af__empty">{words.empty}</div>
            ) : activeView === "icons" ? (
              <div className="ui-af__grid" style={{ minHeight: floor }}>{items.map(icon)}</div>
            ) : (
              <>
                <div className="ui-af__listhead" aria-hidden="true">
                  <span className="ui-af__namecol">{words.name}</span>
                  <span className="ui-af__kind">{words.kind}</span>
                  <span className="ui-af__size">{words.size}</span>
                </div>
                <div className="ui-af__list">{items.map(row)}</div>
              </>
            )}
          </div>
        </div>
        <div className="ui-af__foot">
          <span>{selected && about ? `${nameOf(selected)} · ${about}` : words.count(shownAgents.length, shownFiles.length)}</span>
          <span className="ui-af__said" role="status">{said}</span>
        </div>
        {looked && (
          <div
            className="ui-af__ql"
            role="dialog"
            aria-modal="true"
            aria-label={`${words.quickLook}: ${looked.name}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLook();
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeLook();
            }}
          >
            <div className="ui-af__qlwin">
              <div className="ui-af__qlhead">
                <FileIcon file={looked} small />
                <span className="ui-af__qltitle">{looked.name}</span>
                <button type="button" className="ui-af__tool" onClick={closeLook} aria-label={words.close} autoFocus>
                  <X size={14} />
                </button>
              </div>
              <div className="ui-af__qlbody">
                <dl className="ui-af__qlmeta">
                  {([[words.tool, looked.tool], [words.size, looked.size], [words.duration, looked.duration], [words.updated, looked.updated]] as const).map(([name, value]) =>
                    value ? [<dt key={name}>{name}</dt>, <dd key={`${name}=`}>{value}</dd>] : null,
                  )}
                </dl>
                {([[words.request, looked.request], [words.response, looked.response]] as const).map(([name, text]) =>
                  text ? (
                    <div key={name} className="ui-af__qlpane">
                      <div className="ui-af__qlpanehead">
                        <span>{name}</span>
                        <button type="button" className="ui-af__copy" aria-label={`${words.copy}: ${name}`} onClick={() => void copy(text)}>
                          {said === words.copied ? <Check size={11} /> : <Copy size={11} />}
                          {words.copy}
                        </button>
                      </div>
                      <pre className="ui-af__qlpre">{text}</pre>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
