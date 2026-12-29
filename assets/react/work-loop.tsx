"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type LoopStepStatus = "queued" | "running" | "done" | "failed";

export type LoopTool = { name: string; logo?: ReactNode };

export type LoopAgent = { id?: string; name?: string; color?: string };

export type LoopStep = {
  id: string;
  label: string;
  status?: LoopStepStatus;
  agent?: LoopAgent;
  model?: string;
  logo?: ReactNode;
  summary?: string;
  time?: number;
  tokens?: number;
  progress?: number;
  tools?: LoopTool[];
};

export type LoopBack = {
  id?: string;
  from: string;
  to: string;
  count: number;
  label?: string;
  reasons?: string[];
};

export type LoopArtifact = {
  id: string;
  title: string;
  kind: "screenshot" | "log";
  step?: string;
  status?: "pass" | "fail";
  src?: string;
  /** Shape of the placeholder drawn while `src` is missing */
  preview?: "desktop" | "phone";
  lines?: string[];
  meta?: string;
  logo?: ReactNode;
};

export type LoopSelection =
  | { step: LoopStep }
  | { loop: LoopBack }
  | { artifact: LoopArtifact };

export interface WorkLoopProps {
  steps: LoopStep[];
  loops?: LoopBack[];
  artifacts?: LoopArtifact[];
  logo?: ReactNode;
  title?: string;
  subtitle?: string;
  iteration?: number;
  onSelect?: (sel: LoopSelection | null) => void;
  children?: ReactNode;
  labels?: Partial<WorkLoopLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type WorkLoopLabels = {
  title: string;
  iteration: (n: number) => string;
  status: Record<LoopStepStatus, string>;
  time: (ms: number) => string;
  tokens: (tokens: string) => string;
  times: (n: number) => string;
  result: Record<"pass" | "fail", string>;
  artifacts: string;
  kind: Record<LoopArtifact["kind"], string>;
  pending: string;
};

const LABELS: WorkLoopLabels = {
  title: "Agent loop",
  iteration: (n) => `Iteration ${n}`,
  status: { queued: "Queued", running: "Running", done: "Done", failed: "Failed" },
  time: defaultFormatTime,
  tokens: (tokens) => `${tokens} tokens`,
  times: (n) => `${n}×`,
  result: { pass: "Pass", fail: "Fail" },
  artifacts: "Artifacts",
  kind: { screenshot: "Screenshot", log: "Log" },
  pending: "Pending",
};

function defaultFormatTime(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}

function formatTokens(n: number) {
  if (n < 1000) return String(n);
  const v = n / 1000;
  return `${v >= 100 ? Math.round(v) : Math.round(v * 10) / 10}K`;
}

const ALP_CSS = `
.ui-alp, .ui-alp * { box-sizing: border-box; }
:where(.ui-alp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-alp {
  width: 100%;
  --ui-alp-soft: color-mix(in srgb, var(--ui-alp-ink) 3.5%, var(--ui-alp-surface));
  --ui-alp-line: color-mix(in srgb, var(--ui-alp-ink) 32%, var(--ui-alp-surface));
  --ui-alp-surface: var(--jk-surface, #ffffff);
  --ui-alp-border: var(--jk-line-strong, #e4e4e7);
  --ui-alp-ink: var(--jk-ink, #18181b);
  --ui-alp-muted: var(--jk-sub, #71717a);
  --ui-alp-focus: var(--jk-focus, #2563eb);
  --ui-alp-blue: var(--jk-blue, #2563eb);
  --ui-alp-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-alp-green: var(--jk-green-text, #15803d);
  --ui-alp-red: var(--jk-red-text, #c81e1e);
  --ui-alp-primary: var(--jk-primary, #18181b);
  --ui-alp-on-primary: var(--jk-on-primary, #ffffff);
  --ui-alp-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-alp {
  --ui-alp-surface: var(--jk-surface, #18181b);
  --ui-alp-border: var(--jk-line-strong, #3f3f46);
  --ui-alp-ink: var(--jk-ink, #fafafa);
  --ui-alp-muted: var(--jk-sub, #a1a1aa);
  --ui-alp-focus: var(--jk-focus, #60a5fa);
  --ui-alp-blue: var(--jk-blue, #60a5fa);
  --ui-alp-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-alp-green: var(--jk-green-text, #4ade80);
  --ui-alp-red: var(--jk-red-text, #f87171);
  --ui-alp-primary: var(--jk-primary, #fafafa);
  --ui-alp-on-primary: var(--jk-on-primary, #18181b);
  --ui-alp-red-fill: var(--jk-red, #f44712);
}
.ui-alp {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 14px;
  border: 1px solid var(--ui-alp-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-alp-surface);
  color: var(--ui-alp-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-alp__head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ui-alp__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-alp__logo { display: inline-flex; align-items: center; color: var(--ui-alp-muted); }
.ui-alp__sub { font-size: var(--jk-text-small, 12.5px); color: var(--ui-alp-muted); }
.ui-alp__iter { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-alp-muted); font-variant-numeric: tabular-nums; }
.ui-alp__scroll { overflow-x: auto; margin: -6px -7px; padding: 6px 7px 10px; }
.ui-alp__row { display: grid; gap: 28px; }
.ui-alp__cell { position: relative; display: grid; min-width: 0; }
.ui-alp__arrow {
  position: absolute;
  left: -18px;
  top: 50%;
  width: 8px;
  height: 11px;
  margin-top: -5px;
  background: var(--ui-alp-line);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}
.ui-alp__arrow--faint { opacity: 0.45; }
.ui-alp .ui-alp__step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  min-height: 112px;
  padding: 9px 12px 12px;
  text-align: left;
  border: 1px solid var(--ui-alp-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-alp-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 5%);
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.ui-alp .ui-alp__step:hover { border-color: var(--ui-alp-line); }
.ui-alp .ui-alp__step--running {
  border-color: color-mix(in srgb, var(--ui-alp-blue) 45%, var(--ui-alp-border));
  isolation: isolate;
  box-shadow: 0 5px 14px -5px color-mix(in srgb, var(--ui-alp-blue) 38%, transparent);
}
.ui-alp__step--running::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: linear-gradient(115deg, color-mix(in srgb, var(--ui-alp-blue) 24%, transparent), transparent 38%, color-mix(in srgb, var(--ui-alp-blue) 20%, transparent) 66%, transparent) 0 0 / 260% 100%;
  animation: ui-alp-drift 4.5s ease-in-out infinite alternate;
}
.ui-alp .ui-alp__step--failed { border-color: color-mix(in srgb, var(--ui-alp-red-fill) 55%, var(--ui-alp-border)); }
.ui-alp .ui-alp__step--queued { background: var(--ui-alp-soft); box-shadow: none; }
.ui-alp__step--queued :is(.ui-alp__mark, .ui-alp__chip) { opacity: 0.5; }
.ui-alp__step--queued .ui-alp__label { color: var(--ui-alp-muted); }
.ui-alp .ui-alp__step[aria-pressed="true"], .ui-alp .ui-alp__loop[aria-pressed="true"] { border-color: var(--ui-alp-primary); }
.ui-alp :is(.ui-alp__step, .ui-alp__loop, .ui-alp__art):focus-visible { outline: 2px solid var(--ui-alp-focus); outline-offset: 2px; }
.ui-alp__stephead { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-alp__mark { flex: none; }
.ui-alp__label { min-width: 0; font-size: var(--jk-text-ui, 13.5px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-alp__status { flex: none; margin-left: auto; color: var(--ui-alp-muted); }
.ui-alp__status--failed { color: var(--ui-alp-red); }
.ui-alp__status--running { color: var(--ui-alp-blue); }
.ui-alp__status--running svg { animation: ui-alp-spin 1.4s linear infinite; }
.ui-alp__status svg { display: block; }
.ui-alp__summary { min-height: 18px; font-size: var(--jk-text-small, 12.5px); line-height: 16px; color: var(--ui-alp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-alp__foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 22px; margin-top: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-alp-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-alp__tools { display: flex; }
.ui-alp__tools .ui-alp__chip + .ui-alp__chip { margin-left: -5px; }
.ui-alp__chip {
  display: grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  border: 1px solid var(--ui-alp-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-alp-surface);
  box-shadow: 0 1px 1px rgb(0 0 0 / 5%);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-alp-ink);
}
.ui-alp__chip svg, .ui-alp__chip img { display: block; width: 13px; height: 13px; }
.ui-alp__prog { position: absolute; inset: auto 14px 8px; height: 4px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-alp-blue-tint); overflow: hidden; }
.ui-alp__progfill { position: relative; display: block; overflow: hidden; transition: width 0.7s ease; height: 100%; border-radius: var(--jk-radius-pill, 999px); background: linear-gradient(90deg, color-mix(in srgb, var(--ui-alp-blue) 45%, transparent), var(--ui-alp-blue)); }
.ui-alp__progfill::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--ui-alp-surface) 75%, transparent), transparent);
  animation: ui-alp-shine 1.7s ease-in-out infinite;
}
.ui-alp__progfill--sweep { width: 35%; animation: ui-alp-sweep 1.6s ease-in-out infinite; }
.ui-alp__loops { position: relative; }
.ui-alp__line {
  position: absolute;
  top: 8px;
  color: var(--ui-alp-line);
}
.ui-alp__wire, .ui-alp__pulse { position: absolute; inset: 0; border: 2px solid currentColor; border-top: 0; border-radius: 0 0 var(--jk-radius-s, 8px) var(--jk-radius-s, 8px); }
.ui-alp__pulse {
  color: var(--ui-alp-blue);
  -webkit-mask: linear-gradient(90deg, transparent, black 35%, black 65%, transparent) no-repeat 0 0 / 96px 100%;
  mask: linear-gradient(90deg, transparent, black 35%, black 65%, transparent) no-repeat 0 0 / 96px 100%;
  animation: ui-alp-pulse 2.8s linear infinite;
}
.ui-alp__tip { position: absolute; top: -4px; width: 12px; height: 9px; background: currentColor; clip-path: polygon(50% 0, 100% 100%, 0 100%); }
.ui-alp__line--idle { opacity: 0.5; }
.ui-alp__hold { position: absolute; display: flex; justify-content: center; padding: 0 12px; pointer-events: none; }
.ui-alp .ui-alp__loop {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  height: 24px;
  padding: 0 9px;
  border: 1px solid var(--ui-alp-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-alp-surface);
  box-shadow: 0 1px 2px rgb(0 0 0 / 6%);
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-alp-muted);
  cursor: pointer;
  pointer-events: auto;
}
.ui-alp .ui-alp__loop:hover { border-color: var(--ui-alp-line); }
.ui-alp__loopname { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-alp__loopcount { flex: none; font-weight: 650; color: var(--ui-alp-ink); font-variant-numeric: tabular-nums; }
.ui-alp__loop--idle .ui-alp__loopcount { color: inherit; font-weight: 500; }
.ui-alp__detail { display: flex; flex-direction: column; gap: 4px; padding: 7px 10px; border-radius: var(--jk-radius, 10px); background: var(--ui-alp-soft); font-size: var(--jk-text-small, 12.5px); line-height: 1.5; color: var(--ui-alp-muted); overflow-wrap: anywhere; }
.ui-alp__detail b { font-weight: 600; color: var(--ui-alp-ink); }
.ui-alp__detail ul { margin: 0; padding: 0 0 0 12px; list-style: disc; }
.ui-alp__detail pre { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); white-space: pre-wrap; }
.ui-alp__arts { display: flex; flex-direction: column; gap: 8px; padding-top: 18px; border-top: 1px solid var(--ui-alp-border); }
.ui-alp__artshead { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-alp__artshead span { margin-left: 5px; font-weight: 400; color: var(--ui-alp-muted); }
.ui-alp__artgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(120px, (100% - 64px) / 5), 1fr)); gap: 12px; }
.ui-alp .ui-alp__art { display: flex; flex-direction: column; gap: 7px; min-width: 0; padding: 0 0; border: 0; border-radius: var(--jk-radius, 10px); background: none; text-align: left; font: inherit; color: inherit; cursor: pointer; }
.ui-alp__thumb { position: relative; display: flex; justify-content: center; align-items: flex-end; height: 112px; padding: 10px 12px 0; border: 1px solid var(--ui-alp-border); border-radius: var(--jk-radius, 10px); background: var(--ui-alp-soft); overflow: hidden; }
.ui-alp .ui-alp__art:hover .ui-alp__thumb { border-color: var(--ui-alp-line); }
.ui-alp .ui-alp__art[aria-pressed="true"] .ui-alp__thumb { border-color: var(--ui-alp-primary); }
.ui-alp__thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; }
.ui-alp__paper { width: 100%; height: 100%; border: 1px solid var(--ui-alp-border); border-bottom: 0; border-radius: var(--jk-radius-s, 8px) var(--jk-radius-s, 8px) 0 0; background: var(--ui-alp-surface); overflow: hidden; }
.ui-alp__paper--phone { width: 62px; }
.ui-alp__paper--log { padding: 8px 8px 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); line-height: 16px; color: var(--ui-alp-muted); }
.ui-alp__paper--log span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: pre; }
.ui-alp__bar { display: flex; gap: 3px; padding: 4px 6px; border-bottom: 1px solid var(--ui-alp-border); }
.ui-alp__bar i { width: 4px; height: 4px; border-radius: 50%; background: var(--ui-alp-border); }
.ui-alp__page { display: flex; flex-direction: column; gap: 5px; padding: 6px 8px; }
.ui-alp__page i { height: 5px; border-radius: 3px; background: var(--ui-alp-border); }
.ui-alp__page i:nth-child(1) { width: 38%; }
.ui-alp__page i:nth-child(2) { width: 74%; height: 26px; opacity: 0.7; }
.ui-alp__page i:nth-child(3) { width: 58%; }
.ui-alp__page i:nth-child(4) { width: 44%; }
.ui-alp__badge { position: absolute; top: 7px; right: 7px; padding: 2px 7px; border-radius: var(--jk-radius-xs, 6px); font-size: var(--jk-text-caption, 11px); font-weight: 600; background: color-mix(in srgb, currentColor 13%, var(--ui-alp-surface)); }
.ui-alp__badge--pass { color: var(--ui-alp-green); }
.ui-alp__badge--fail { color: var(--ui-alp-red); }
.ui-alp__artname { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-alp__artname > span:last-child, .ui-alp__artmeta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-alp__artmeta { margin-top: -4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-alp-muted); }
@keyframes ui-alp-drift { to { background-position: 100% 0; } }
@keyframes ui-alp-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes ui-alp-spin { to { transform: rotate(360deg); } }
@keyframes ui-alp-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(320%); } }
@keyframes ui-alp-pulse {
  from { -webkit-mask-position: calc(100% + 96px) 0; mask-position: calc(100% + 96px) 0; }
  to { -webkit-mask-position: -96px 0; mask-position: -96px 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-alp__progfill--sweep, .ui-alp__status--running svg { animation: none; }
  .ui-alp__step--running::before { animation: none; }
  .ui-alp__progfill { transition: none; }
  .ui-alp__pulse, .ui-alp__progfill::after { display: none; }
}
`;

const GAP = 28;
const LEVEL = 34;
const PORT = 18;

/** 3×3 pixel marks, row by row; steps take them in order so neighbours never look alike */
const MARKS = [
  { cells: "000111111", color: "#a855f7" },
  { cells: "111010101", color: "#22a565" },
  { cells: "000110111", color: "#f08c1a" },
  { cells: "111111111", color: "#2f86eb" },
  { cells: "101010101", color: "#e0609f" },
  { cells: "010111010", color: "#0d9488" },
];

function StepMark({ index, color }: { index: number; color?: string }) {
  const mark = MARKS[index % MARKS.length];
  return (
    <svg className="ui-alp__mark" width="14" height="14" viewBox="0 0 14 14" fill={color ?? mark.color} aria-hidden="true">
      {[...mark.cells].map((on, i) =>
        on === "1" ? <rect key={i} x={0.5 + (i % 3) * 4.75} y={0.5 + Math.floor(i / 3) * 4.75} width="3.5" height="3.5" rx="0.6" /> : null,
      )}
    </svg>
  );
}

function StatusIcon({ status }: { status: LoopStepStatus }) {
  if (status === "done" || status === "failed")
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="7.5" fill="currentColor" />
        <path d={status === "done" ? "M4.8 8.3 7 10.5l4.2-4.7" : "m5.5 5.5 5 5m0-5-5 5"} fill="none" stroke="var(--ui-alp-surface)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {status === "running" ? <path d="M8 1.5A6.5 6.5 0 1 1 1.5 8" strokeLinecap="round" /> : <circle cx="8" cy="8" r="6.5" strokeDasharray="2.6 2.5" />}
    </svg>
  );
}

type Route = { loop: LoopBack; key: string; from: number; to: number; level: number; fromX: number; toX: number };

/** Gives every loop its own depth and its own foot under each card, so lines nest instead of crossing. */
function routeLoops(loops: LoopBack[], steps: LoopStep[]) {
  const at = new Map(steps.map((step, i) => [step.id, i]));
  const routes: Route[] = loops.flatMap((loop, i) => {
    const from = at.get(loop.from);
    const to = at.get(loop.to);
    if (from === undefined || to === undefined) return [];
    return [{ loop, key: `loop:${loop.id ?? i}`, from, to, level: 0, fromX: 0, toX: 0 }];
  });
  const range = ({ from, to }: Route) => (from === to ? [from - 0.4, to + 0.4] : [Math.min(from, to), Math.max(from, to)]);
  const placed: Route[] = [];
  for (const route of [...routes].sort((a, b) => Math.abs(a.from - a.to) - Math.abs(b.from - b.to))) {
    const [lo, hi] = range(route);
    const below = placed.filter((other) => range(other)[0] < hi && lo < range(other)[1]);
    route.level = below.length ? Math.max(...below.map((other) => other.level)) + 1 : 0;
    placed.push(route);
  }
  steps.forEach((_, step) => {
    const feet = routes
      .flatMap((route) => [
        ...(route.from === step ? [{ route, end: "fromX" as const, side: route.to <= step ? -1 : 1 }] : []),
        ...(route.to === step ? [{ route, end: "toX" as const, side: route.from < step ? -1 : 1 }] : []),
      ])
      .sort((a, b) => a.side - b.side || (a.side < 0 ? a.route.level - b.route.level : b.route.level - a.route.level));
    feet.forEach(({ route, end }, i) => {
      route[end] = (i - (feet.length - 1) / 2) * PORT;
    });
    const own = routes.filter((route) => route.from === step && route.to === step);
    for (const route of own) if (route.fromX < route.toX) [route.fromX, route.toX] = [route.toX, route.fromX];
  });
  return routes;
}

function Thumb({ art, blank }: { art: LoopArtifact; blank: boolean }) {
  if (art.src) return <img src={art.src} alt="" loading="lazy" />;
  if (art.kind === "log")
    return art.lines?.length ? (
      <span className="ui-alp__paper ui-alp__paper--log">
        {art.lines.slice(0, 5).map((line, i) => <span key={i}>{line}</span>)}
      </span>
    ) : null;
  if (blank) return null;
  return (
    <span className={cn("ui-alp__paper", art.preview === "phone" && "ui-alp__paper--phone")}>
      <span className="ui-alp__bar"><i /><i /><i /></span>
      <span className="ui-alp__page"><i /><i /><i /><i /></span>
    </span>
  );
}

export function WorkLoop({
  steps,
  loops = [],
  artifacts = [],
  logo,
  title,
  subtitle,
  iteration,
  onSelect,
  children,
  labels,
  className,
}: WorkLoopProps) {
  const words = { ...LABELS, ...labels };
  const [selKey, setSelKey] = useState<string | null>(null);
  const byId = new Map(steps.map((s) => [s.id, s]));
  const routes = routeLoops(loops, steps);
  const live = steps.some((s) => s.status === "running");
  const name = (id: string) => byId.get(id)?.label ?? id;
  const loopName = (loop: LoopBack) => loop.label ?? loop.reasons?.join(", ") ?? `${name(loop.from)} → ${name(loop.to)}`;

  const toggle = (key: string, sel: LoopSelection) => {
    const open = selKey !== key;
    setSelKey(open ? key : null);
    onSelect?.(open ? sel : null);
  };
  const footX = (step: number, shift: number) => `(100% + ${GAP}px) * ${(step + 0.5) / steps.length} - ${GAP / 2 - shift}px`;

  const openStep = steps.find((s) => selKey === `step:${s.id}`);
  const openRoute = routes.find((r) => r.key === selKey);
  const openArt = artifacts.find((a) => selKey === `art:${a.id}`);
  const facts = openStep && [
    openStep.agent?.name,
    openStep.model,
    openStep.time !== undefined && words.time(openStep.time),
    openStep.tools?.map((tool) => tool.name).join(", "),
  ].filter(Boolean).join(" · ");

  return (
    <section className={cn("ui-alp", className)} aria-label={title ?? words.title}>
      <style href="ui-alp" precedence="default">{ALP_CSS}</style>
      {(title || logo || subtitle || iteration !== undefined) && (
        <div className="ui-alp__head">
          {logo && <span className="ui-alp__logo">{logo}</span>}
          {title && <span className="ui-alp__title">{title}</span>}
          {subtitle && <span className="ui-alp__sub">{subtitle}</span>}
          {iteration !== undefined && <span className="ui-alp__iter">{words.iteration(iteration)}</span>}
        </div>
      )}
      <div className="ui-alp__scroll">
        <div style={{ minWidth: steps.length * 148 + (steps.length - 1) * GAP }}>
          <div className="ui-alp__row" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((step, i) => {
              const status = step.status ?? "done";
              return (
                <div key={step.id} className="ui-alp__cell">
                  {i > 0 && <span className={cn("ui-alp__arrow", status === "queued" && "ui-alp__arrow--faint")} aria-hidden="true" />}
                  <button
                    type="button"
                    className={cn("ui-alp__step", `ui-alp__step--${status}`)}
                    aria-pressed={selKey === `step:${step.id}`}
                    onClick={() => toggle(`step:${step.id}`, { step })}
                  >
                    <span className="ui-alp__stephead">
                      <StepMark index={i} color={step.agent?.color} />
                      <span className="ui-alp__label">{step.label}</span>
                      {step.logo && <span className="ui-alp__chip" aria-hidden="true">{step.logo}</span>}
                      <span className={`ui-alp__status ui-alp__status--${status}`} role="img" aria-label={words.status[status]}>
                        <StatusIcon status={status} />
                      </span>
                    </span>
                    <span className="ui-alp__summary">{step.summary ?? step.model ?? step.agent?.name ?? words.status[status]}</span>
                    <span className="ui-alp__foot">
                      <span>
                        {step.tokens !== undefined ? words.tokens(formatTokens(step.tokens)) : step.time !== undefined ? words.time(step.time) : "–"}
                      </span>
                      {step.tools && step.tools.length > 0 && (
                        <span className="ui-alp__tools">
                          {step.tools.map((tool) => (
                            <span key={tool.name} className="ui-alp__chip" role="img" aria-label={tool.name} title={tool.name}>
                              {tool.logo ?? tool.name.slice(0, 1).toUpperCase()}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                    {status === "running" && (
                      <span className="ui-alp__prog" aria-hidden="true">
                        {step.progress !== undefined ? (
                          <span className="ui-alp__progfill" style={{ width: `${Math.round(Math.min(1, Math.max(0, step.progress)) * 100)}%` }} />
                        ) : (
                          <span className="ui-alp__progfill ui-alp__progfill--sweep" />
                        )}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
          {routes.length > 0 && (
            <div className="ui-alp__loops" style={{ height: (Math.max(...routes.map((r) => r.level)) + 1) * LEVEL + 20 }}>
              {[...routes].sort((a, b) => b.level - a.level).map(({ loop, key, from, to, level, fromX, toX }) => {
                const back = to <= from;
                const box = {
                  left: `calc(${back ? footX(to, toX) : footX(from, fromX)})`,
                  right: `calc(100% - (${back ? footX(from, fromX) : footX(to, toX)}))`,
                };
                const depth = (level + 1) * LEVEL - 4;
                return (
                  <div key={key} data-loop={`${loop.from}>${loop.to}`} data-level={level}>
                    <span className={cn("ui-alp__line", loop.count === 0 && "ui-alp__line--idle")} style={{ ...box, height: depth }} aria-hidden="true">
                      <span className="ui-alp__wire" />
                      {live && loop.count > 0 && (
                        <span className="ui-alp__pulse" style={{ animationDirection: back ? "normal" : "reverse", animationDelay: `${level * -0.9}s` }} />
                      )}
                      <span className="ui-alp__tip" style={back ? { left: -5 } : { right: -5 }} />
                    </span>
                    <span className="ui-alp__hold" style={{ ...box, top: depth - 7 }}>
                      <button
                        type="button"
                        className={cn("ui-alp__loop", loop.count === 0 && "ui-alp__loop--idle")}
                        aria-pressed={selKey === key}
                        title={loopName(loop)}
                        onClick={() => toggle(key, { loop })}
                      >
                        <span className="ui-alp__loopname">{loopName(loop)}</span>
                        <span className="ui-alp__loopcount">{words.times(loop.count)}</span>
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {openStep && (
        <div className="ui-alp__detail" role="status">
          <span><b>{openStep.label}</b> {words.status[openStep.status ?? "done"]}</span>
          {openStep.summary && <span>{openStep.summary}</span>}
          {facts && <span>{facts}</span>}
        </div>
      )}
      {openRoute && (
        <div className="ui-alp__detail" role="status">
          <span><b>{name(openRoute.loop.from)} → {name(openRoute.loop.to)}</b> {loopName(openRoute.loop)} {words.times(openRoute.loop.count)}</span>
          {openRoute.loop.label && openRoute.loop.reasons && openRoute.loop.reasons.length > 0 && (
            <ul>{openRoute.loop.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul>
          )}
        </div>
      )}
      {artifacts.length > 0 && (
        <div className="ui-alp__arts">
          <div className="ui-alp__artshead">{words.artifacts}<span>{artifacts.length}</span></div>
          <div className="ui-alp__artgrid">
            {artifacts.map((art) => {
              const waiting = art.step !== undefined && byId.get(art.step)?.status === "queued" && !art.status;
              return (
                <button
                  key={art.id}
                  type="button"
                  className="ui-alp__art"
                  aria-pressed={selKey === `art:${art.id}`}
                  onClick={() => toggle(`art:${art.id}`, { artifact: art })}
                >
                  <span className="ui-alp__thumb">
                    <span style={{ display: "contents" }} aria-hidden="true"><Thumb art={art} blank={waiting} /></span>
                    {art.status && <span className={`ui-alp__badge ui-alp__badge--${art.status}`}>{words.result[art.status]}</span>}
                  </span>
                  <span className="ui-alp__artname">
                    {art.logo && <span className="ui-alp__chip" aria-hidden="true">{art.logo}</span>}
                    <span>{art.title}</span>
                  </span>
                  <span className="ui-alp__artmeta">
                    {[art.meta ?? (waiting ? words.pending : words.kind[art.kind]), art.step && name(art.step)].filter(Boolean).join(" · ")}
                  </span>
                </button>
              );
            })}
          </div>
          {openArt && (
            <div className="ui-alp__detail" role="status">
              <b>{openArt.title}</b>
              {openArt.lines && <pre>{openArt.lines.join("\n")}</pre>}
            </div>
          )}
        </div>
      )}
      {children}
    </section>
  );
}
