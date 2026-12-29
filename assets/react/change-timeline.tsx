"use client";

import { useState, type CSSProperties } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** One edit an agent made. */
export interface DiffEdit {
  /** Seconds since the run started. */
  at: number;
  file: string;
  added: number;
  removed: number;
  diff?: Array<{ type: "add" | "del" | "ctx"; text: string }>;
}

export interface DiffAgent {
  id: string;
  name: string;
}

export interface ChangeTimelineProps {
  agent: DiffAgent;
  /** Quiet text after the name, e.g. the pull request. */
  context?: string;
  /** Every edit — the scales come from all of them, so nothing rescales mid-run. */
  edits: DiffEdit[];
  /** Seconds since the run started — later edits stay hidden. */
  elapsed?: number;
  live?: boolean;
  /** Length of the time axis in seconds; defaults to the run rounded up to a minute. */
  duration?: number;
  maxRows?: number;
  labels?: Partial<ChangeTimelineLabels>;
  className?: string;
}

function hashOf(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): boolean[] {
  const h = hashOf(id);
  return Array.from({ length: 16 }, (_, i) => ((h >> i) & 1) === 1);
}

function niceTicks(span: number) {
  if (span <= 0) return [0];
  const steps = [10, 15, 20, 30, 60, 120, 300, 600, 900, 1800, 3600];
  const target = span / 6;
  const step = steps.find((s) => s >= target) ?? 3600;
  const out: number[] = [];
  for (let t = 0; t <= span; t += step) out.push(t);
  return out;
}

function fmtSec(seconds: number) {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function baseName(file: string) {
  const i = file.lastIndexOf("/");
  return i === -1 ? file : file.slice(i + 1);
}

const DTL_CSS = `
.ui-dtl, .ui-dtl * { box-sizing: border-box; }
:where(.ui-dtl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dtl {
  width: 100%;
  --ui-dtl-surface: var(--jk-surface, #ffffff);
  --ui-dtl-border: var(--jk-line-strong, #e4e4e7);
  --ui-dtl-ink: var(--jk-ink, #18181b);
  --ui-dtl-muted: var(--jk-sub, #71717a);
  --ui-dtl-blue: var(--jk-blue, #2563eb);
  --ui-dtl-green: var(--jk-green-text, #15803d);
  --ui-dtl-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-dtl-red: var(--jk-red-text, #c81e1e);
  --ui-dtl-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dtl {
  --ui-dtl-surface: var(--jk-surface, #18181b);
  --ui-dtl-border: var(--jk-line-strong, #3f3f46);
  --ui-dtl-ink: var(--jk-ink, #fafafa);
  --ui-dtl-muted: var(--jk-sub, #a1a1aa);
  --ui-dtl-blue: var(--jk-blue, #60a5fa);
  --ui-dtl-green: var(--jk-green-text, #4ade80);
  --ui-dtl-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-dtl-red: var(--jk-red-text, #f87171);
  --ui-dtl-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-dtl {
  border: 1px solid var(--ui-dtl-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-dtl-surface);
  color: var(--ui-dtl-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
}
.ui-dtl__bar {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-dtl-border);
}
.ui-dtl__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 15px; height: 15px; }
.ui-dtl__mc { border-radius: 1px; background: var(--ui-dtl-border); }
.ui-dtl__mc--on { background: var(--ui-dtl-blue); }
.ui-dtl--live .ui-dtl__mc--on { animation: ui-dtl-twinkle 1.2s ease-in-out infinite; }
@keyframes ui-dtl-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
.ui-dtl__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-dtl__ctx { font-size: var(--jk-text-small, 12.5px); color: var(--ui-dtl-muted); }
.ui-dtl__status { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); color: var(--ui-dtl-muted); }
.ui-dtl__dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ui-dtl-blue); animation: ui-dtl-pulse 1.6s ease-in-out infinite; }
@keyframes ui-dtl-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.ui-dtl__axis { position: relative; height: 64px; margin: 14px 18px 6px; }
.ui-dtl__lane { position: absolute; left: 0; right: 0; top: 18px; height: 2px; background: var(--ui-dtl-border); border-radius: 1px; }
.ui-dtl__tick { position: absolute; top: 14px; width: 1px; height: 10px; background: var(--ui-dtl-border); }
.ui-dtl__ticklabel {
  white-space: nowrap;
  position: absolute; top: 26px; transform: translateX(-50%);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-dtl-muted); font-variant-numeric: tabular-nums;
}
.ui-dtl .ui-dtl__pt {
  position: absolute; top: 19px; width: 9px; height: 9px; border-radius: 50%;
  transform: translate(-50%, -50%); border: 2px solid var(--ui-dtl-surface);
  background: var(--ui-dtl-blue); cursor: pointer; padding: 0 0;
  box-shadow: 0 0 0 1px var(--ui-dtl-border); transition: transform .12s;
}
.ui-dtl .ui-dtl__pt:hover, .ui-dtl .ui-dtl__pt--sel { transform: translate(-50%, -50%) scale(1.35); }
.ui-dtl .ui-dtl__pt--sel { box-shadow: 0 0 0 1px var(--ui-dtl-blue); }
.ui-dtl .ui-dtl__pt:focus-visible { outline: 2px solid var(--ui-dtl-blue); outline-offset: 2px; }
.ui-dtl .ui-dtl__pt--head { animation: ui-dtl-headglow 1.4s ease-in-out infinite; }
@keyframes ui-dtl-headglow { 0%, 100% { box-shadow: 0 0 0 1px var(--ui-dtl-blue), 0 0 8px 2px color-mix(in srgb, var(--ui-dtl-blue) 55%, transparent); } 50% { box-shadow: 0 0 0 1px var(--ui-dtl-blue), 0 0 2px 0 color-mix(in srgb, var(--ui-dtl-blue) 30%, transparent); } }
.ui-dtl__tip {
  position: absolute; top: -8px; transform: translate(-50%, -100%); z-index: 5;
  padding: 4px 7px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-dtl-ink); color: var(--ui-dtl-surface);
  font-size: var(--jk-text-caption, 11px); white-space: nowrap; pointer-events: none;
}
.ui-dtl__rows { max-height: calc(var(--ui-dtl-rows) * 30px); overflow-y: auto; padding: 4px 12px 7px; }
.ui-dtl__row { display: flex; align-items: center; gap: 6px; height: 26px; }
.ui-dtl__file {
  width: min(170px, 36%); flex: none; font-size: var(--jk-text-small, 12.5px); white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; color: var(--ui-dtl-muted);
}
.ui-dtl__bar2 { flex: 1; display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: color-mix(in srgb, var(--ui-dtl-border) 45%, transparent); }
.ui-dtl__seg--add { background: color-mix(in srgb, var(--ui-dtl-green) 75%, transparent); }
.ui-dtl__seg--del { background: color-mix(in srgb, var(--ui-dtl-red) 70%, transparent); }
.ui-dtl__counts { flex: none; width: 74px; font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; color: var(--ui-dtl-muted); text-align: right; }
.ui-dtl__counts b { font-weight: 600; }
.ui-dtl__cadd { color: var(--ui-dtl-green); }
.ui-dtl__cdel { color: var(--ui-dtl-red); }
.ui-dtl__diff { margin: 4px 14px 12px; border: 1px solid var(--ui-dtl-border); border-radius: var(--jk-radius, 10px); overflow: hidden; }
.ui-dtl__dhead {
  display: flex; align-items: center; gap: 6px; padding: 4px 8px; font-size: var(--jk-text-small, 12.5px);
  border-bottom: 1px solid var(--ui-dtl-border); background: color-mix(in srgb, var(--ui-dtl-border) 22%, transparent);
}
.ui-dtl__dfile { font-weight: 600; }
.ui-dtl__dtime { margin-left: auto; color: var(--ui-dtl-muted); font-variant-numeric: tabular-nums; }
.ui-dtl__none { margin: 0; padding: 6px 8px; font-size: var(--jk-text-small, 12.5px); color: var(--ui-dtl-muted); }
.ui-dtl__lines { overflow-x: auto; }
.ui-dtl__line { display: flex; gap: 5px; padding: 1px 8px; font: 11.5px/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; white-space: pre; width: max-content; min-width: 100%; }
.ui-dtl__line--add { background: var(--ui-dtl-green-tint); color: var(--ui-dtl-green); }
.ui-dtl__line--del { background: var(--ui-dtl-red-tint); color: var(--ui-dtl-red); }
.ui-dtl__line--ctx { color: var(--ui-dtl-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-dtl--live .ui-dtl__mc--on, .ui-dtl__dot, .ui-dtl .ui-dtl__pt--head { animation: none; }
  .ui-dtl .ui-dtl__pt { transition: none; }
}
`;

/** Every text the component writes itself. */
export type ChangeTimelineLabels = {
  editing: (file: string) => string;
  starting: string;
  edit: (time: string, file: string) => string;
  noPreview: string;
  time: (seconds: number) => string;
};

const LABELS: ChangeTimelineLabels = {
  editing: (file) => `Editing ${file}`,
  starting: "Starting",
  edit: (time, file) => `Edit at ${time}: ${file}`,
  noPreview: "No preview of this edit",
  time: fmtSec,
};

export function ChangeTimeline({
  agent,
  context,
  edits,
  elapsed,
  live = false,
  duration,
  maxRows = 7,
  labels,
  className,
}: ChangeTimelineProps) {
  const [sel, setSel] = useState<number | null>(null);

  const words = { ...LABELS, ...labels };
  const lastAt = Math.max(0, ...edits.map((e) => e.at));
  const span = duration !== undefined && duration > 0 ? duration : Math.max(60, Math.ceil((lastAt + 1) / 60) * 60);
  const shown = elapsed ?? lastAt;
  const points = edits
    .map((e, i) => ({ e, i }))
    .filter((p) => p.e.at <= shown)
    .sort((a, b) => a.e.at - b.e.at);

  const files: Array<{ file: string; added: number; removed: number }> = [];
  for (const { e } of points) {
    const f = files.find((x) => x.file === e.file);
    if (f) {
      f.added += e.added;
      f.removed += e.removed;
    } else {
      files.push({ file: e.file, added: e.added, removed: e.removed });
    }
  }
  const maxFile = Math.max(1, ...files.map((f) => f.added + f.removed));
  const ticks = niceTicks(span);
  const selEdit = points.find((p) => p.i === sel)?.e;
  const place = (at: number) => `${Math.min(100, Math.max(0, (at / span) * 100))}%`;
  const nameOf = (file: string) =>
    files.some((f) => f.file !== file && baseName(f.file) === baseName(file)) ? file.split("/").slice(-2).join("/") : baseName(file);
  const headIdx = points.length - 1;
  const headFile =
    points.length > 0 ? nameOf(points[headIdx].e.file) : undefined;

  return (
    <div
      className={cn("ui-dtl", live && "ui-dtl--live", className)}
      style={{ "--ui-dtl-rows": String(maxRows) } as CSSProperties}
    >
      <style href="ui-dtl" precedence="default">
        {DTL_CSS}
      </style>
      <div className="ui-dtl__bar">
        <span className="ui-dtl__mark" aria-hidden="true">
          {markCells(agent.id).map((on, i) => (
            <span key={i} className={cn("ui-dtl__mc", on && "ui-dtl__mc--on")} />
          ))}
        </span>
        <span className="ui-dtl__name">{agent.name}</span>
        {context ? <span className="ui-dtl__ctx">{context}</span> : null}
        <span className="ui-dtl__status">
          {live ? (
            <>
              <span className="ui-dtl__dot" aria-hidden="true" />
              {headFile !== undefined ? words.editing(headFile) : words.starting}
            </>
          ) : (
            words.time(shown)
          )}
        </span>
      </div>
      <div className="ui-dtl__axis">
        <div className="ui-dtl__lane" aria-hidden="true" />
        {ticks.map((t) => (
          <span key={t}>
            <span
              className="ui-dtl__tick"
              style={{ left: `${(t / span) * 100}%` }}
              aria-hidden="true"
            />
            <span className="ui-dtl__ticklabel" style={{ left: `${(t / span) * 100}%` }}>
              {words.time(t)}
            </span>
          </span>
        ))}
        {points.map(({ e, i }, k) => (
          <button
            key={i}
            type="button"
            className={cn(
              "ui-dtl__pt",
              sel === i && "ui-dtl__pt--sel",
              live && k === headIdx && "ui-dtl__pt--head",
            )}
            style={{ left: place(e.at) }}
            title={`${e.file} · ${words.time(e.at)} · +${e.added} −${e.removed}`}
            aria-label={words.edit(words.time(e.at), e.file)}
            aria-pressed={sel === i}
            onClick={() => setSel(sel === i ? null : i)}
          />
        ))}
      </div>
      <div className="ui-dtl__rows">
        {files.map((f) => (
          <div key={f.file} className="ui-dtl__row">
            <span className="ui-dtl__file" title={f.file}>
              {nameOf(f.file)}
            </span>
            <span className="ui-dtl__bar2" title={`${f.file} · +${f.added} −${f.removed}`}>
              <span className="ui-dtl__seg--add" style={{ width: `${(f.added / maxFile) * 100}%` }} />
              <span className="ui-dtl__seg--del" style={{ width: `${(f.removed / maxFile) * 100}%` }} />
            </span>
            <span className="ui-dtl__counts">
              <b className="ui-dtl__cadd">+{f.added}</b> <b className="ui-dtl__cdel">−{f.removed}</b>
            </span>
          </div>
        ))}
      </div>
      {selEdit !== undefined && (
        <div className="ui-dtl__diff">
          <div className="ui-dtl__dhead">
            <span className="ui-dtl__dfile">{nameOf(selEdit.file)}</span>
            <span className="ui-dtl__counts">
              <b className="ui-dtl__cadd">+{selEdit.added}</b>{" "}
              <b className="ui-dtl__cdel">−{selEdit.removed}</b>
            </span>
            <span className="ui-dtl__dtime">{words.time(selEdit.at)}</span>
          </div>
          {(selEdit.diff ?? []).length === 0 && <p className="ui-dtl__none">{words.noPreview}</p>}
          <div className="ui-dtl__lines">
          {(selEdit.diff ?? []).map((l, i) => (
            <div
              key={i}
              className={cn(
                "ui-dtl__line",
                l.type === "add" && "ui-dtl__line--add",
                l.type === "del" && "ui-dtl__line--del",
                l.type === "ctx" && "ui-dtl__line--ctx",
              )}
            >
              <span aria-hidden="true">
                {l.type === "add" ? "+" : l.type === "del" ? "−" : " "}
              </span>
              <span>{l.text}</span>
            </div>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
