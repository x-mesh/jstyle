"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const CircleCheck = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const CircleX = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></Icon>;
const FileDiff = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M9 10h6" /><path d="M12 13V7" /><path d="M9 17h6" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const SkipForward = (props: IconProps) => <Icon {...props}><path d="M21 4v16" /><path d="M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" /></Icon>;
const Undo2 = (props: IconProps) => <Icon {...props}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ReviewRisk = "high" | "medium" | "low";

export interface ReviewFlag {
  text: string;
  note: string;
  source?: string;
}

export type ReviewText = string | (string | ReviewFlag)[];

export interface ReviewFile {
  path: string;
  added?: number;
  removed?: number;
  diff?: string;
  start?: number;
}

export interface ReviewStep {
  title: string;
  tool?: string;
  icon?: string;
  detail?: string;
}

export interface ReviewField {
  label: string;
  value: ReviewText;
}

export interface ReviewItem {
  id: string;
  title: string;
  agent: string;
  model?: string;
  icon?: string;
  type: string;
  risk: ReviewRisk;
  confidence: number;
  createdAt: number;
  reasoning?: string;
  fields?: ReviewField[];
  body?: ReviewText;
  bodyLabel?: string;
  format?: "text" | "code";
  files?: ReviewFile[];
  steps?: ReviewStep[];
  sources?: string[];
}

export type ReviewDecision = "approved" | "rejected";

export interface ReviewResult {
  decision: ReviewDecision;
  reason?: string;
  text?: string;
  fields?: Record<string, string>;
}

export type ReviewFilter = "all" | "high" | "unsure";
export type ReviewOrder = "risk" | "oldest" | "given";

export interface ReviewDeskHandle {
  approve: () => void;
  reject: (reason?: string) => void;
  edit: () => void;
  setDraft: (draft: { text?: string; fields?: Record<string, string> }) => void;
  save: () => void;
  cancel: () => void;
  skip: () => void;
  next: () => void;
  previous: () => void;
  undo: () => void;
  peek: (index: number) => ReviewItem | undefined;
  select: (id: string) => void;
}

export interface ReviewDeskProps {
  items: ReviewItem[];
  onDecide?: (item: ReviewItem, result: ReviewResult) => void;
  onUndo?: (item: ReviewItem, result: ReviewResult) => void;
  onSkip?: (item: ReviewItem) => void;
  reviewed?: number;
  total?: number;
  sla?: number;
  now?: number;
  lowConfidence?: number;
  reasons?: string[];
  order?: ReviewOrder;
  filter?: ReviewFilter;
  defaultFilter?: ReviewFilter;
  onFilterChange?: (filter: ReviewFilter) => void;
  title?: string;
  labels?: Partial<ReviewDeskLabels>;
  className?: string;
}

type ReviewDraft = { text?: string; fields?: Record<string, string> };

/** Every text the component writes itself. */
export type ReviewDeskLabels = {
  title: string;
  reviewed: (done: number, total: number) => string;
  filters: string;
  filter: Record<ReviewFilter, string>;
  queue: string;
  emptyQueue: string;
  empty: string;
  risk: Record<ReviewRisk, string>;
  unsure: string;
  skipped: string;
  ago: (ms: number) => string;
  fields: string;
  body: string;
  files: string;
  steps: string;
  sources: string;
  approve: string;
  edit: string;
  doneEditing: string;
  reject: string;
  reasons: string[];
  reasonsLabel: string;
  skip: string;
  move: string;
  firstFlag: string;
  decided: Record<ReviewDecision, string>;
  undo: string;
};

const LABELS: ReviewDeskLabels = {
  title: "Review center",
  reviewed: (done, total) => `${done}/${total} reviewed`,
  filters: "Filter queue",
  filter: { all: "All", high: "High risk", unsure: "Unsure" },
  queue: "Review queue",
  emptyQueue: "Queue is empty.",
  empty: "Nothing to review.",
  risk: { high: "high", medium: "medium", low: "low" },
  unsure: "unsure",
  skipped: "skipped",
  ago: rcAgo,
  fields: "Fields",
  body: "Body",
  files: "Files",
  steps: "Steps",
  sources: "Sources",
  approve: "Approve",
  edit: "Edit",
  doneEditing: "Done",
  reject: "Reject",
  reasons: ["Wrong info", "Tone", "Not allowed", "Other"],
  reasonsLabel: "Reason for rejecting",
  skip: "Skip",
  move: "move",
  firstFlag: "first flag",
  decided: { approved: "approved", rejected: "rejected" },
  undo: "Undo",
};

const RC_CSS = `
.ui-rc, .ui-rc * { box-sizing: border-box; }
:where(.ui-rc :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rc {
  width: 100%;
  --ui-rc-surface: var(--jk-surface, #ffffff);
  --ui-rc-border: var(--jk-line-strong, #e4e4e7);
  --ui-rc-ink: var(--jk-ink, #18181b);
  --ui-rc-muted: var(--jk-sub, #71717a);
  --ui-rc-focus: var(--jk-focus, #2563eb);
  --ui-rc-green: var(--jk-green-text, #15803d);
  --ui-rc-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-rc-amber: var(--jk-warm-text, #b45309);
  --ui-rc-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-rc-red: var(--jk-red-text, #c81e1e);
  --ui-rc-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-rc-primary: var(--jk-primary, #18181b);
  --ui-rc-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rc-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-rc-chip: var(--jk-surface, #ffffff);
  --ui-rc-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rc {
  --ui-rc-surface: var(--jk-surface, #18181b);
  --ui-rc-border: var(--jk-line-strong, #3f3f46);
  --ui-rc-ink: var(--jk-ink, #fafafa);
  --ui-rc-muted: var(--jk-sub, #a1a1aa);
  --ui-rc-focus: var(--jk-focus, #60a5fa);
  --ui-rc-green: var(--jk-green-text, #4ade80);
  --ui-rc-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-rc-amber: var(--jk-warm-text, #fbbf24);
  --ui-rc-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-rc-red: var(--jk-red-text, #f87171);
  --ui-rc-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-rc-primary: var(--jk-primary, #fafafa);
  --ui-rc-on-primary: var(--jk-on-primary, #18181b);
  --ui-rc-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-rc-chip: var(--jk-surface, #3f3f46);
  --ui-rc-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-rc {
  --ui-rc-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  --ui-rc-flag: color-mix(in srgb, var(--ui-rc-amber) 16%, transparent);
  --ui-rc-hover: color-mix(in srgb, var(--ui-rc-muted) 8%, transparent);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rc-ink); font-size: var(--jk-text-small, 12.5px);
  border: 1px solid var(--ui-rc-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rc-surface); overflow: hidden; box-sizing: border-box;
}
.ui-rc:focus-visible { outline: 2px solid var(--ui-rc-focus); outline-offset: 2px; }
.ui-rc__bar {
  flex-wrap: wrap; display: flex; align-items: center; gap: 8px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-rc-border);
}
.ui-rc__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-rc__count { color: var(--ui-rc-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
.ui-rc__filters { margin-left: auto; display: inline-flex; gap: 2px; padding: 2px; border: 0; border-radius: var(--jk-radius-s, 8px); background: var(--ui-rc-track); }
.ui-rc .ui-rc__filter {
  padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); border: 0; background: transparent;
  cursor: pointer; font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-rc-muted); min-height: 24px; font-weight: 600;
}
.ui-rc .ui-rc__filter:hover { color: var(--ui-rc-ink); }
.ui-rc .ui-rc__filter--on {
  border-color: transparent; background: var(--ui-rc-chip); color: var(--ui-rc-ink);
  font-weight: 650; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08);
}
.ui-rc__grid { display: flex; flex-wrap: wrap; min-height: 420px; }
.ui-rc__list { flex: 1 1 240px; min-width: 0; border-right: 1px solid var(--ui-rc-border); overflow-y: auto; max-height: 560px; }
.ui-rc .ui-rc__row {
  display: block; width: 100%; text-align: left; padding: 6px 10px; border: none;
  border-bottom: 1px solid var(--ui-rc-border); background: none; cursor: pointer;
  font: inherit; color: inherit;
}
.ui-rc .ui-rc__row:hover { background: var(--ui-rc-hover); }
.ui-rc .ui-rc__row--on { background: color-mix(in srgb, var(--ui-rc-primary) 8%, transparent); }
.ui-rc__rowtop { display: flex; align-items: center; gap: 5px; }
.ui-rc__rowtitle { font-weight: 650; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rc__risk {
  flex: none; padding: 1px 5px; border-radius: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700;
  letter-spacing: 0.03em; text-transform: uppercase;
}
.ui-rc__risk--high { color: var(--ui-rc-red); background: var(--ui-rc-red-tint); }
.ui-rc__risk--medium { color: var(--ui-rc-amber); background: var(--ui-rc-amber-tint); }
.ui-rc__risk--low { color: var(--ui-rc-muted); background: var(--ui-rc-hover); }
.ui-rc__rowmeta { display: flex; align-items: center; gap: 6px; margin-top: 3px; font-size: var(--jk-text-caption, 11px); color: var(--ui-rc-muted); }
.ui-rc__unsure { color: var(--ui-rc-amber); font-weight: 650; }
.ui-rc__sla--warn { color: var(--ui-rc-amber); font-weight: 650; }
.ui-rc__sla--late { color: var(--ui-rc-red); font-weight: 650; }
.ui-rc__skipped { font-style: italic; }
.ui-rc__detail { flex: 3 1 340px; min-width: 0; box-sizing: border-box; box-shadow: 0 -1px 0 var(--ui-rc-border); padding: 10px 12px; overflow-y: auto; max-height: 560px; }
.ui-rc__dhead { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.ui-rc__dtitle { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rc__agent { font-size: var(--jk-text-caption, 11px); color: var(--ui-rc-muted); display: inline-flex; align-items: center; gap: 5px; }
.ui-rc__reason {
  margin-top: 8px; padding: 6px 8px; border-radius: var(--jk-radius-s, 8px); font-size: var(--jk-text-caption, 11px); line-height: 1.5;
  background: var(--ui-rc-hover); color: var(--ui-rc-ink);
}
.ui-rc__sec { margin-top: 12px; }
.ui-rc__seclabel {
  font-size: var(--jk-text-caption, 11px); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
  color: var(--ui-rc-muted); margin-bottom: 5px;
}
.ui-rc__fvalue { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.ui-rc__field { display: flex; gap: 8px; padding: 4px 0; font-size: var(--jk-text-small, 12.5px); }
.ui-rc__flabel { flex: none; width: 90px; color: var(--ui-rc-muted); }
.ui-rc__flag {
  position: relative; cursor: help; border-radius: 3px; padding: 0 1px;
  background: var(--ui-rc-flag);
  box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--ui-rc-amber-fill) 55%, transparent);
}
.ui-rc__flag:focus-visible { outline: 2px solid var(--ui-rc-focus); }
.ui-rc__notecard {
  position: absolute; left: 0; top: calc(100% + 5px); z-index: 5; width: 240px;
  padding: 5px 8px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-rc-border);
  background: var(--ui-rc-surface); box-shadow: 0 6px 18px rgb(0 0 0 / 0.12);
  font-size: var(--jk-text-caption, 11px); line-height: 1.45; font-weight: 400; color: var(--ui-rc-ink);
}
.ui-rc__flag:hover .ui-rc__notecard, .ui-rc__flag:focus .ui-rc__notecard { display: block; }
.ui-rc__notecard { display: none; }
.ui-rc__notecard cite { display: block; margin-top: 4px; color: var(--ui-rc-muted); font-size: var(--jk-text-caption, 11px); font-style: normal; }
.ui-rc__body { font-family: inherit; margin: 0; padding: 6px 9px; border-radius: var(--jk-radius-s, 8px); border: 1px solid var(--ui-rc-border); font-size: var(--jk-text-small, 12.5px); line-height: 1.55; white-space: pre-wrap; }
.ui-rc__body--code { font-family: var(--ui-rc-mono); font-size: var(--jk-text-caption, 11px); background: var(--ui-rc-hover); }
.ui-rc__steps { margin: 0; padding: 0 0; list-style: none; counter-reset: rcstep; }
.ui-rc__step { display: flex; gap: 6px; padding: 4px 0; font-size: var(--jk-text-small, 12.5px); }
.ui-rc__stepnum {
  counter-increment: rcstep; flex: none; width: 18px; height: 18px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; background: var(--ui-rc-hover); color: var(--ui-rc-muted);
}
.ui-rc__stepnum::before { content: counter(rcstep); }
.ui-rc__step--flagged .ui-rc__stepnum { background: var(--ui-rc-amber-tint); color: var(--ui-rc-amber); }
.ui-rc__file { border: 1px solid var(--ui-rc-border); border-radius: var(--jk-radius-s, 8px); margin-bottom: 6px; overflow: hidden; }
.ui-rc__filehead {
  display: flex; align-items: center; gap: 6px; padding: 4px 8px; font-family: var(--ui-rc-mono);
  font-size: var(--jk-text-caption, 11px); background: var(--ui-rc-hover);
}
.ui-rc__fadded { color: var(--ui-rc-green); } .ui-rc__fremoved { color: var(--ui-rc-red); }
.ui-rc__diff { margin: 0; font-family: var(--ui-rc-mono); font-size: var(--jk-text-caption, 11px); line-height: 1.55; overflow-x: auto; }
.ui-rc__dline { display: flex; white-space: pre; }
.ui-rc__dnum { flex: none; width: 34px; text-align: right; padding-right: 8px; color: var(--ui-rc-muted); user-select: none; font-size: var(--jk-text-caption, 11px); }
.ui-rc__dtext { flex: 1; padding-right: 10px; }
.ui-rc__dline--add .ui-rc__dtext { background: var(--ui-rc-green-tint); color: var(--ui-rc-green); }
.ui-rc__dline--del .ui-rc__dtext { background: var(--ui-rc-red-tint); color: var(--ui-rc-red); }
.ui-rc__dline--hunk .ui-rc__dtext { color: var(--ui-rc-focus); }
.ui-rc__srcs { display: flex; flex-wrap: wrap; gap: 4px; }
.ui-rc__src { padding: 2px 6px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid var(--ui-rc-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-rc-muted); }
.ui-rc__draft textarea, .ui-rc__draft input {
  width: 100%; box-sizing: border-box; padding: 4px 7px; border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-rc-border); background: var(--ui-rc-surface); color: var(--ui-rc-ink);
  font: inherit; font-size: var(--jk-text-caption, 11px);
}
.ui-rc__draft textarea { min-height: 90px; resize: vertical; }
.ui-rc__foot {
  flex-wrap: wrap; margin: 10px -12px -10px; display: flex; align-items: center; gap: 5px; padding: 6px 12px;
  border-top: 1px solid var(--ui-rc-border);
}
.ui-rc .ui-rc__btn {
  white-space: nowrap; flex: none; display: inline-flex; align-items: center; gap: 4px; min-height: 24px; padding: 0 9px; border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-rc-border); background: none; cursor: pointer;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-rc-ink);
}
.ui-rc .ui-rc__btn:hover { background: var(--ui-rc-hover); }
.ui-rc .ui-rc__btn:focus-visible { outline: 2px solid var(--ui-rc-focus); outline-offset: 1px; }
.ui-rc .ui-rc__btn--approve { background: var(--ui-rc-primary); border-color: var(--ui-rc-primary); color: var(--ui-rc-on-primary); }
.ui-rc .ui-rc__btn--approve:hover { background: color-mix(in srgb, var(--ui-rc-primary) 90%, black); }
.ui-rc .ui-rc__btn--reject { color: var(--ui-rc-red); }
.ui-rc .ui-rc__btn--ghost { border-color: transparent; color: var(--ui-rc-muted); }
.ui-rc .ui-rc__btn--ghost:hover { color: var(--ui-rc-ink); }
.ui-rc__keys { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rc-muted); }
.ui-rc__kbd {
  display: inline-block; padding: 0 4px; border-radius: 4px; border: 1px solid var(--ui-rc-border);
  font-family: var(--ui-rc-mono); font-size: var(--jk-text-caption, 11px);
}
.ui-rc__reasons {
  position: absolute; bottom: calc(100% + 6px); left: 0; z-index: 6; width: 200px;
  border: 1px solid var(--ui-rc-border); border-radius: var(--jk-radius, 10px); background: var(--ui-rc-surface);
  box-shadow: 0 8px 22px rgb(0 0 0 / 0.14); padding: 4px;
}
.ui-rc .ui-rc__reasonbtn {
  display: flex; width: 100%; align-items: center; gap: 6px; padding: 4px 7px; border: none;
  border-radius: var(--jk-radius-xs, 6px); background: none; cursor: pointer; font: inherit; font-size: var(--jk-text-caption, 11px);
  color: var(--ui-rc-ink); text-align: left;
}
.ui-rc .ui-rc__reasonbtn:hover { background: var(--ui-rc-hover); }
.ui-rc__reasonnum { font-family: var(--ui-rc-mono); font-size: var(--jk-text-caption, 11px); color: var(--ui-rc-muted); }
.ui-rc__toast {
  display: flex; align-items: center; gap: 6px; padding: 5px 12px; font-size: var(--jk-text-caption, 11px);
  border-top: 1px solid var(--ui-rc-border); background: var(--ui-rc-hover);
}
.ui-rc__empty { padding: 40px 12px; text-align: center; color: var(--ui-rc-muted); }
.ui-rc__detail { position: relative; }
.ui-rc__rejectwrap { position: relative; display: inline-flex; }
@media (max-width: 560px) {
  .ui-rc__list { border-right: 0; }
  /* The reject button can wrap to either edge, so the menu hangs from the whole button row. */
  .ui-rc__foot { position: relative; }
  .ui-rc__rejectwrap { position: static; }
  .ui-rc__reasons { left: 16px; }
}
@media (prefers-reduced-motion: reduce) { .ui-rc .ui-rc__row, .ui-rc .ui-rc__filter { transition: none; } }
`;

interface RcSegment { s: string; flag?: ReviewFlag; flagKey?: string }

function rcSegments(text: ReviewText): RcSegment[] {
  if (typeof text === "string") return [{ s: text }];
  return text.map((part, i) =>
    typeof part === "string" ? { s: part } : { s: part.text, flag: part, flagKey: `f${i}` });
}

function rcPlain(text: ReviewText): string {
  return rcSegments(text).map((seg) => seg.s).join("");
}

function rcChanged(item: ReviewItem, draft: ReviewDraft): boolean {
  if (draft.text !== undefined && draft.text !== rcPlain(item.body ?? "")) return true;
  return Object.entries(draft.fields ?? {}).some(([label, value]) => value !== rcPlain(item.fields?.find((f) => f.label === label)?.value ?? ""));
}

function rcFlagged(text: ReviewText): boolean {
  return Array.isArray(text) && text.some((p) => typeof p !== "string");
}

function rcAgo(ms: number): string {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function rcSlaClass(ago: number, sla: number): string | undefined {
  if (ago >= sla) return "ui-rc__sla--late";
  if (ago >= sla * 0.75) return "ui-rc__sla--warn";
  return undefined;
}

function rcDiffLines(diff: string, start = 1): ReactNode[] {
  let n = start;
  return diff.split("\n").map((line, i) => {
    const isHunk = line.startsWith("@@");
    const isAdd = line.startsWith("+");
    const isDel = line.startsWith("-");
    const hunk = isHunk ? /\+(\d+)/.exec(line) : null;
    if (hunk) n = Number(hunk[1]);
    const num = isHunk ? "…" : isDel ? "" : String(n);
    if (!isHunk && !isDel) n += 1;
    return (
      <span key={i} className={cn("ui-rc__dline",
        isAdd && "ui-rc__dline--add", isDel && "ui-rc__dline--del", isHunk && "ui-rc__dline--hunk")}>
        <span className="ui-rc__dnum">{num}</span>
        <span className="ui-rc__dtext">{line || " "}</span>
      </span>
    );
  });
}

function rcRenderText(text: ReviewText, draft?: string): ReactNode {
  if (draft !== undefined && draft !== rcPlain(text)) return draft;
  return rcSegments(text).map((seg, i) => {
    if (!seg.flag) return <span key={i}>{seg.s}</span>;
    return (
      <span key={i} className="ui-rc__flag" tabIndex={0} data-rc-flag>
        {seg.s}
        <span className="ui-rc__notecard" role="tooltip">
          {seg.flag.note}
          {seg.flag.source && <cite>{seg.flag.source}</cite>}
        </span>
      </span>
    );
  });
}

export const ReviewDesk = forwardRef<ReviewDeskHandle, ReviewDeskProps>(function ReviewDesk(
  {
    items, onDecide, onUndo, onSkip, reviewed = 0, total, sla = 1_800_000, now,
    lowConfidence = 0.7, reasons, order = "risk",
    filter, defaultFilter = "all", onFilterChange, title, labels, className,
  },
  ref,
) {
  const words = { ...LABELS, ...labels };
  const reasonList = reasons ?? words.reasons;
  const [filterIn, setFilterIn] = useState<ReviewFilter>(defaultFilter);
  const filterCur = filter ?? filterIn;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [work, setWork] = useState<{ id: string; editing: boolean; draft: ReviewDraft } | null>(null);
  const [results, setResults] = useState<ReadonlyMap<string, ReviewResult>>(new Map());
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<{ item: ReviewItem; result: ReviewResult } | null>(null);
  const [reasonsOpen, setReasonsOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (now != null) return;
    const t = window.setInterval(() => setNowTick(Date.now()), 10_000);
    return () => window.clearInterval(t);
  }, [now]);

  const queue = useMemo(() => {
    const waiting = items.filter((it) => !results.has(it.id));
    const filtered = waiting.filter((it) =>
      filterCur === "all"
      || (filterCur === "high" && it.risk === "high")
      || (filterCur === "unsure" && it.confidence < lowConfidence));
    if (order === "given") return filtered;
    const rank: Record<ReviewRisk, number> = { high: 0, medium: 1, low: 2 };
    return [...filtered].sort((a, b) =>
      order === "risk"
        ? rank[a.risk] - rank[b.risk] || a.createdAt - b.createdAt
        : a.createdAt - b.createdAt);
  }, [items, results, filterCur, lowConfidence, order]);

  const selected = queue.find((it) => it.id === selectedId) ?? queue[0] ?? null;
  const selectedIdCur = selected?.id ?? null;

  const mine = work !== null && work.id === selectedIdCur ? work : null;
  const editing = mine?.editing ?? false;
  const draft: ReviewDraft = mine?.draft ?? {};
  const changeDraft = (change: (draft: ReviewDraft) => ReviewDraft) => {
    if (selected != null) setWork({ id: selected.id, editing, draft: change(draft) });
  };
  const finishEdit = () => setWork(mine && { ...mine, editing: false });

  const setFilter = (f: ReviewFilter) => {
    setFilterIn(f);
    onFilterChange?.(f);
  };

  const select = (id: string) => {
    setSelectedId(id);
    setReasonsOpen(false);
    if (id !== work?.id) setWork(null);
  };

  const decide = (decision: ReviewDecision, reason?: string) => {
    if (selected == null) return;
    const result: ReviewResult = { decision };
    if (reason != null) result.reason = reason;
    if (rcChanged(selected, draft)) {
      if (draft.text !== undefined) result.text = draft.text;
      if (draft.fields !== undefined) result.fields = draft.fields;
    }
    const at = queue.indexOf(selected);
    setSelectedId((queue[at + 1] ?? queue[at - 1])?.id ?? null);
    setResults((m) => new Map(m).set(selected.id, result));
    setSkipped((s) => new Set([...s].filter((id) => id !== selected.id)));
    setWork(null);
    setReasonsOpen(false);
    setToast({ item: selected, result });
    onDecide?.(selected, result);
  };

  const undo = () => {
    if (toast == null) return;
    setResults((m) => new Map([...m].filter(([id]) => id !== toast.item.id)));
    setToast(null);
    select(toast.item.id);
    onUndo?.(toast.item, toast.result);
  };

  const move = (dir: 1 | -1) => {
    const next = queue[queue.findIndex((it) => it.id === selectedIdCur) + dir];
    if (next != null) select(next.id);
    return next;
  };

  const skip = () => {
    if (selected == null) return;
    const at = queue.indexOf(selected);
    const next = [...queue.slice(at + 1), ...queue.slice(0, at)].find((it) => !skipped.has(it.id));
    setSkipped((s) => new Set(s).add(selected.id));
    if (next != null) select(next.id);
    onSkip?.(selected);
  };

  const startEdit = () => {
    if (selected == null) return;
    const fields = Object.fromEntries((selected.fields ?? []).map((f) => [f.label, draft.fields?.[f.label] ?? rcPlain(f.value)]));
    setWork({ id: selected.id, editing: true, draft: { text: draft.text ?? (selected.body == null ? undefined : rcPlain(selected.body)), fields } });
  };

  useImperativeHandle(ref, () => ({
    approve: () => decide("approved"),
    reject: (reason?: string) => decide("rejected", reason),
    edit: startEdit,
    setDraft: (d) => changeDraft((prev) => ({ ...prev, ...d })),
    save: finishEdit,
    cancel: () => setWork(null),
    skip,
    next: () => void move(1),
    previous: () => void move(-1),
    undo,
    peek: (index: number) => queue[index],
    select,
  }));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = e.target instanceof HTMLElement ? e.target : null;
    const typing = el != null && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      if (reasonsOpen) setReasonsOpen(false);
      else if (editing) {
        setWork(null);
        rootRef.current?.focus();
      }
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (el?.getAttribute("role") !== "option") return;
      e.preventDefault();
      const next = move(e.key === "ArrowDown" ? 1 : -1);
      if (next != null) rootRef.current?.querySelector<HTMLElement>(`[data-rc-item="${CSS.escape(next.id)}"]`)?.focus();
      return;
    }
    if (e.repeat) return;
    if (reasonsOpen && /^[1-9]$/.test(e.key)) {
      const r = reasonList[Number(e.key) - 1];
      if (r != null) decide("rejected", r);
      return;
    }
    switch (e.key.toLowerCase()) {
      case "a": decide("approved"); break;
      case "r": setReasonsOpen((o) => !o); break;
      case "e": e.preventDefault(); startEdit(); break;
      case "s": skip(); break;
      case "u": undo(); break;
      case "n": case "]": move(1); break;
      case "p": case "[": move(-1); break;
      case "f": rootRef.current?.querySelector<HTMLElement>("[data-rc-flag]")?.focus(); break;
      default: break;
    }
  };

  const clock2 = now ?? nowTick;
  const done = reviewed + items.filter((it) => results.has(it.id)).length;
  const doneTotal = total ?? reviewed + items.length;

  return (
    <div
      ref={rootRef}
      className={cn("ui-rc", className)}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <style href="ui-rc" precedence="default">{RC_CSS}</style>
      <div className="ui-rc__bar">
        <span className="ui-rc__title">{title ?? words.title}</span>
        <span className="ui-rc__count">{words.reviewed(done, doneTotal)}</span>
        <div className="ui-rc__filters" role="group" aria-label={words.filters}>
          {(["all", "high", "unsure"] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={cn("ui-rc__filter", filterCur === f && "ui-rc__filter--on")}
              aria-pressed={filterCur === f}
              onClick={() => setFilter(f)}
            >
              {words.filter[f]}
            </button>
          ))}
        </div>
      </div>
      <div className="ui-rc__grid">
        <div className="ui-rc__list" role="listbox" aria-label={words.queue}>
          {queue.length === 0 && (
            <div className="ui-rc__empty">{words.emptyQueue}</div>
          )}
          {queue.map((it) => {
            const ago = clock2 - it.createdAt;
            return (
              <button
                key={it.id}
                type="button"
                role="option"
                aria-selected={it.id === selectedIdCur}
                className={cn("ui-rc__row", it.id === selectedIdCur && "ui-rc__row--on")}
                data-rc-item={it.id}
                onClick={() => select(it.id)}
              >
                <span className="ui-rc__rowtop">
                  <span className="ui-rc__rowtitle">{it.title}</span>
                  {it.risk !== "low" && (
                    <span className={cn("ui-rc__risk", `ui-rc__risk--${it.risk}`)}>{words.risk[it.risk]}</span>
                  )}
                </span>
                <span className="ui-rc__rowmeta">
                  <span>{it.agent}</span>
                  <span>{Math.round(it.confidence * 100)}%</span>
                  {it.confidence < lowConfidence && <span className="ui-rc__unsure">{words.unsure}</span>}
                  <span className={rcSlaClass(ago, sla)}>{words.ago(ago)}</span>
                  {skipped.has(it.id) && <span className="ui-rc__skipped">{words.skipped}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <div className="ui-rc__detail">
          {selected == null ? (
            <div className="ui-rc__empty">{words.empty}</div>
          ) : (
            <>
              <div className="ui-rc__dhead">
                <span className="ui-rc__dtitle">{selected.title}</span>
                <span className="ui-rc__agent">
                  {selected.icon && <span aria-hidden="true">{selected.icon}</span>}
                  {selected.agent}
                  {selected.model && <span>· {selected.model}</span>}
                </span>
                <span className={cn("ui-rc__risk", `ui-rc__risk--${selected.risk}`)}>{words.risk[selected.risk]}</span>
                <span className="ui-rc__agent">{selected.type}</span>
              </div>
              {selected.reasoning && <div className="ui-rc__reason">{selected.reasoning}</div>}
              {selected.fields != null && selected.fields.length > 0 && (
                <div className="ui-rc__sec">
                  <div className="ui-rc__seclabel">{words.fields}</div>
                  {selected.fields.map((f) => (
                    <div key={f.label} className="ui-rc__field">
                      <span className="ui-rc__flabel">{f.label}</span>
                      <span className={cn("ui-rc__fvalue", editing && "ui-rc__draft")}>
                        {editing && draft.fields?.[f.label] !== undefined ? (
                          <input
                            type="text"
                            aria-label={f.label}
                            value={draft.fields[f.label]}
                            onChange={(e) => changeDraft((d) => ({
                              ...d, fields: { ...(d.fields ?? {}), [f.label]: e.target.value },
                            }))}
                          />
                        ) : rcRenderText(f.value, draft.fields?.[f.label])}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {selected.body != null && (
                <div className="ui-rc__sec">
                  <div className="ui-rc__seclabel">{selected.bodyLabel ?? words.body}</div>
                  {editing && draft.text !== undefined ? (
                    <div className="ui-rc__draft">
                      <textarea
                        autoFocus
                        aria-label={selected.bodyLabel ?? words.body}
                        value={draft.text}
                        onChange={(e) => changeDraft((d) => ({ ...d, text: e.target.value }))}
                      />
                    </div>
                  ) : (
                    <pre className={cn("ui-rc__body", selected.format === "code" && "ui-rc__body--code")}>
                      {rcRenderText(selected.body, draft.text)}
                    </pre>
                  )}
                </div>
              )}
              {selected.files != null && selected.files.length > 0 && (
                <div className="ui-rc__sec">
                  <div className="ui-rc__seclabel">{words.files}</div>
                  {selected.files.map((f) => (
                    <div key={f.path} className="ui-rc__file">
                      <div className="ui-rc__filehead">
                        <FileDiff size={12} aria-hidden="true" />
                        <span style={{ flex: 1 }}>{f.path}</span>
                        {f.added != null && <span className="ui-rc__fadded">+{f.added}</span>}
                        {f.removed != null && <span className="ui-rc__fremoved">−{f.removed}</span>}
                      </div>
                      {f.diff != null && (
                        <pre className="ui-rc__diff">{rcDiffLines(f.diff, f.start ?? 1)}</pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {selected.steps != null && selected.steps.length > 0 && (
                <div className="ui-rc__sec">
                  <div className="ui-rc__seclabel">{words.steps}</div>
                  <ol className="ui-rc__steps">
                    {selected.steps.map((s, i) => (
                      <li key={i} className={cn("ui-rc__step", rcFlagged(s.title) && "ui-rc__step--flagged")}>
                        <span className="ui-rc__stepnum" aria-hidden="true" />
                        <span>
                          {rcRenderText(s.title)}
                          {s.detail && <span style={{ color: "var(--ui-rc-muted)" }}> · {s.detail}</span>}
                          {s.tool && <span className="ui-rc__src" style={{ marginLeft: 6 }}>{s.tool}</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {selected.sources != null && selected.sources.length > 0 && (
                <div className="ui-rc__sec">
                  <div className="ui-rc__seclabel">{words.sources}</div>
                  <div className="ui-rc__srcs">
                    {selected.sources.map((s) => <span key={s} className="ui-rc__src">{s}</span>)}
                  </div>
                </div>
              )}
              <div className="ui-rc__foot">
                <button type="button" className="ui-rc__btn ui-rc__btn--approve" onClick={() => decide("approved")}>
                  <CircleCheck size={13} aria-hidden="true" /> {words.approve} <span className="ui-rc__kbd">A</span>
                </button>
                <button type="button" className="ui-rc__btn" onClick={editing ? finishEdit : startEdit}>
                  <Pencil size={12} aria-hidden="true" /> {editing ? words.doneEditing : words.edit} <span className="ui-rc__kbd">E</span>
                </button>
                <span className="ui-rc__rejectwrap">
                  <button
                    type="button"
                    className="ui-rc__btn ui-rc__btn--reject"
                    aria-expanded={reasonsOpen}
                    onClick={() => setReasonsOpen((o) => !o)}
                  >
                    <CircleX size={12} aria-hidden="true" /> {words.reject} <span className="ui-rc__kbd">R</span>
                  </button>
                  {reasonsOpen && (
                    <div className="ui-rc__reasons" role="group" aria-label={words.reasonsLabel}>
                      {reasonList.map((r, i) => (
                        <button
                          key={r}
                          type="button"
                          className="ui-rc__reasonbtn"
                          onClick={() => decide("rejected", r)}
                        >
                          <span className="ui-rc__reasonnum">{i + 1}</span> {r}
                        </button>
                      ))}
                    </div>
                  )}
                </span>
                <button type="button" className="ui-rc__btn ui-rc__btn--ghost" onClick={skip}>
                  <SkipForward size={12} aria-hidden="true" /> {words.skip} <span className="ui-rc__kbd">S</span>
                </button>
                <span className="ui-rc__keys">
                  <span className="ui-rc__kbd">[</span> <span className="ui-rc__kbd">]</span> {words.move} · <span className="ui-rc__kbd">F</span> {words.firstFlag}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
      {toast != null && (
        <div className="ui-rc__toast" role="status">
          {toast.result.decision === "approved"
            ? <CircleCheck size={13} aria-hidden="true" style={{ color: "var(--ui-rc-green)" }} />
            : <CircleX size={13} aria-hidden="true" style={{ color: "var(--ui-rc-red)" }} />}
          <span>
            {toast.item.title} · {words.decided[toast.result.decision]}
            {toast.result.reason ? ` (${toast.result.reason})` : ""}
          </span>
          <button
            type="button"
            className="ui-rc__btn ui-rc__btn--ghost"
            style={{ marginLeft: "auto" }}
            onClick={undo}
          >
            <Undo2 size={12} aria-hidden="true" /> {words.undo} <span className="ui-rc__kbd">U</span>
          </button>
        </div>
      )}
    </div>
  );
});
