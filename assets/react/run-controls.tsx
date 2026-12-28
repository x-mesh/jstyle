"use client";

import { useMemo, useRef, useState } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const Icon = ({ d, size, className }: { d: string; size?: number; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ArrowUp = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 19V5m-7 7 7-7 7 7" />;
const Ban = (p: { size?: number; className?: string }) => <Icon {...p} d="M5.6 5.6l12.8 12.8M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />;
const Check = (p: { size?: number; className?: string }) => <Icon {...p} d="M20 6 9 17l-5-5" />;
const CornerDownLeft = (p: { size?: number; className?: string }) => <Icon {...p} d="M20 4v7a4 4 0 0 1-4 4H4m5-5-5 5 5 5" />;
const ListPlus = (p: { size?: number; className?: string }) => <Icon {...p} d="M3 6h18M3 12h9M3 18h9m6-6v8m-4-4h8" />;
const OctagonX = (p: { size?: number; className?: string }) => <Icon {...p} d="M8 3h8l5 5v8l-5 5H8l-5-5V8zM15 9l-6 6m0-6 6 6" />;
const RotateCcw = (p: { size?: number; className?: string }) => <Icon {...p} d="M3 4v5h5M3.5 9a9 9 0 1 1-.4 5" />;
const ShieldAlert = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 8v4m0 3v.1" />;
const ShieldCheck = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" />;
const ShieldQuestion = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM10 9.5a2 2 0 1 1 2 2.5m0 3v.1" />;
const X = (p: { size?: number; className?: string }) => <Icon {...p} d="M18 6 6 18M6 6l12 12" />;

export interface RunControlsAgent {
  id: string;
  name: string;
}

export interface RunSteer {
  /** Character index in the answer where the steer landed. */
  at: number;
  text: string;
}

export interface RunQueued {
  id: string;
  text: string;
}

export type RunStatus = "idle" | "running" | "stopped" | "error" | "done";
export type RunMode = "chat" | "act";
export type RunPermission = "ask" | "edits" | "full";

export interface RunControlsProps {
  agent?: RunControlsAgent;
  /** What was asked; without it the run area shows a quiet start. */
  prompt?: string;
  /** The answer so far — it streams in as you update it. */
  answer?: string;
  status?: RunStatus;
  /** Notes sent while it ran, drawn into the answer where they landed. */
  steers?: RunSteer[];
  /** Messages waiting for the run to finish, above the composer. */
  queue?: RunQueued[];
  mode?: RunMode;
  defaultMode?: RunMode;
  onModeChange?: (mode: RunMode) => void;
  permission?: RunPermission;
  defaultPermission?: RunPermission;
  onPermissionChange?: (permission: RunPermission) => void;
  /** Share of the context window in use (0–1); orange from 80%. */
  context?: number;
  /** Seconds the run took, for "Done in 0:14". */
  took?: number;
  onSend?: (text: string) => void;
  onSteer?: (text: string) => void;
  onQueue?: (text: string) => void;
  onUnqueue?: (id: string) => void;
  onStop?: () => void;
  onResume?: () => void;
  onRetry?: () => void;
  onDismiss?: () => void;
  placeholder?: string;
  /** Replaces the built-in English text. */
  labels?: Partial<RunLabels>;
  className?: string;
}

export type RunLabels = {
  modes: Record<RunMode, string>;
  permission: string;
  permissions: Record<RunPermission, string>;
  placeholder: string;
  steerPlaceholder: string;
  quiet: string;
  stop: string;
  queueNext: string;
  resume: string;
  retry: string;
  doneIn: (clock: string) => string;
  dismiss: string;
  queued: string;
  unqueue: string;
  send: string;
  steer: string;
  newline: string;
};

const LABELS: RunLabels = {
  modes: { chat: "Chat", act: "Act" },
  permission: "Permission",
  permissions: { ask: "Ask", edits: "Edits", full: "Full access" },
  placeholder: "Ask anything…",
  steerPlaceholder: "Steer the run…",
  quiet: "Ask anything to start a run.",
  stop: "Stop",
  queueNext: "Queue next",
  resume: "Resume from here",
  retry: "Retry",
  doneIn: (clock) => `Done in ${clock}`,
  dismiss: "Dismiss",
  queued: "Queued for next",
  unqueue: "Remove from queue",
  send: "Send",
  steer: "Steer",
  newline: "New line",
};

function rnHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rnPixelRows(seed: string): boolean[] {
  let h = rnHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

function rnDur(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

interface RnSeg {
  text?: string;
  steer?: RunSteer;
}

function rnSegments(answer: string, steers: RunSteer[]): RnSeg[] {
  const segs: RnSeg[] = [];
  let cursor = 0;
  const sorted = [...steers].sort((a, b) => a.at - b.at);
  for (const s of sorted) {
    const at = Math.min(Math.max(s.at, 0), answer.length);
    if (at > cursor) segs.push({ text: answer.slice(cursor, at) });
    segs.push({ steer: s });
    cursor = at;
  }
  if (cursor < answer.length) segs.push({ text: answer.slice(cursor) });
  return segs;
}

const RNC_CSS = `
.ui-rnc, .ui-rnc * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rnc {
  --ui-rnc-surface: var(--jk-surface, #ffffff);
  --ui-rnc-border: var(--jk-line-strong, #e4e4e7);
  --ui-rnc-ink: var(--jk-ink, #18181b);
  --ui-rnc-muted: var(--jk-sub, #71717a);
  --ui-rnc-focus: var(--jk-focus, #3b82f6);
  --ui-rnc-primary: var(--jk-primary, #18181b);
  --ui-rnc-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rnc-warn: var(--jk-yellow, #ea580c);
  --ui-rnc-hot: var(--jk-red-text, #dc2626);
  background: var(--ui-rnc-surface); border: 1px solid var(--ui-rnc-border); border-radius: var(--jk-radius-l, 12px); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rnc-ink);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rnc {
  --ui-rnc-surface: var(--jk-surface, #18181b);
  --ui-rnc-border: var(--jk-line-strong, #3f3f46);
  --ui-rnc-ink: var(--jk-ink, #fafafa);
  --ui-rnc-muted: var(--jk-sub, #a1a1aa);
  --ui-rnc-focus: var(--jk-focus, #60a5fa);
  --ui-rnc-primary: var(--jk-primary, #fafafa);
  --ui-rnc-on-primary: var(--jk-on-primary, #18181b);
  --ui-rnc-warn: var(--jk-yellow, #fb923c);
  --ui-rnc-hot: var(--jk-red-text, #f87171);
}
.ui-rnc__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 14px; border-bottom: 1px solid var(--ui-rnc-border); }
.ui-rnc__mark { display: grid; grid-template-columns: repeat(5, 1fr); gap: 1px; width: 20px; height: 20px; }
.ui-rnc__mark i { border-radius: 1px; background: color-mix(in srgb, var(--ui-rnc-muted) 14%, transparent); }
.ui-rnc__mark i.i--on { background: var(--ui-rnc-ink); }
.ui-rnc__agent { font-size: 13px; font-weight: 600; }
.ui-rnc__ctx { display: flex; align-items: center; gap: 6px; margin-left: auto; font-size: 11px; color: var(--ui-rnc-muted); font-variant-numeric: tabular-nums; }
.ui-rnc__ctxbar { width: 56px; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-rnc-muted) 18%, transparent); overflow: hidden; }
.ui-rnc__ctxfill { display: block; height: 100%; border-radius: 2px; background: var(--ui-rnc-ink); transition: width .3s; }
.ui-rnc__ctxfill--hot { background: var(--ui-rnc-warn); }
.ui-rnc__modes { display: flex; border: 1px solid var(--ui-rnc-border); border-radius: var(--jk-radius-s, 7px); overflow: hidden; }
.ui-rnc .ui-rnc__mode { font: inherit; font-size: 11px; font-weight: 600; padding: 3px 10px; border: 0; background: var(--ui-rnc-surface); color: var(--ui-rnc-muted); cursor: pointer; }
.ui-rnc .ui-rnc__mode--on { background: color-mix(in srgb, var(--ui-rnc-ink) 8%, var(--ui-rnc-surface)); color: var(--ui-rnc-ink); }
.ui-rnc__perm { position: relative; }
.ui-rnc .ui-rnc__permbtn { display: inline-flex; align-items: center; gap: 5px; font: inherit; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: var(--jk-radius-s, 7px); border: 1px solid var(--ui-rnc-border); background: var(--ui-rnc-surface); color: var(--ui-rnc-muted); cursor: pointer; }
.ui-rnc .ui-rnc__permbtn--full { color: var(--ui-rnc-hot); border-color: color-mix(in srgb, var(--ui-rnc-hot) 45%, var(--ui-rnc-border)); }
.ui-rnc__menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 5; min-width: 140px; border: 1px solid var(--ui-rnc-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-rnc-surface); box-shadow: var(--jk-shadow-popover, 0 8px 20px rgb(0 0 0 / .12)); padding: 4px; display: flex; flex-direction: column; }
.ui-rnc .ui-rnc__mi { display: flex; align-items: center; gap: 7px; font: inherit; font-size: 12px; text-align: left; padding: 5px 8px; border: 0; border-radius: var(--jk-radius-xs, 6px); background: none; color: var(--ui-rnc-ink); cursor: pointer; }
.ui-rnc .ui-rnc__mi:hover { background: color-mix(in srgb, var(--ui-rnc-ink) 6%, transparent); }
.ui-rnc .ui-rnc__mi--full { color: var(--ui-rnc-hot); }
.ui-rnc .ui-rnc__mi .ui-rnc__michk { margin-left: auto; }
.ui-rnc__run { padding: 14px; border-bottom: 1px solid var(--ui-rnc-border); }
.ui-rnc__quiet { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--ui-rnc-muted); padding: 6px 2px; }
.ui-rnc .ui-rnc__q { font-size: 13px; font-weight: 600; margin: 0 0 8px; }
.ui-rnc .ui-rnc__answer { font-size: 13.5px; line-height: 1.65; white-space: pre-wrap; margin: 0; }
.ui-rnc__caret { display: inline-block; width: 7px; height: 15px; border-radius: 1.5px; background: var(--ui-rnc-ink); vertical-align: -2px; margin-left: 2px; animation: ui-rnc-blink 1s step-end infinite; }
.ui-rnc__steer { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; color: var(--ui-rnc-ink); background: color-mix(in srgb, var(--ui-rnc-ink) 7%, var(--ui-rnc-surface)); border: 1px dashed color-mix(in srgb, var(--ui-rnc-ink) 35%, var(--ui-rnc-border)); border-radius: var(--jk-radius-xs, 6px); padding: 1px 7px; margin: 0 3px; vertical-align: 1px; }
.ui-rnc__steer svg { color: var(--ui-rnc-muted); }
.ui-rnc__ctlrow { display: flex; align-items: center; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
.ui-rnc .ui-rnc__ctl { display: inline-flex; align-items: center; gap: 5px; font: inherit; font-size: 12px; font-weight: 500; padding: 4px 10px; border-radius: var(--jk-radius-s, 7px); border: 1px solid var(--ui-rnc-border); background: var(--ui-rnc-surface); color: var(--ui-rnc-ink); cursor: pointer; }
.ui-rnc .ui-rnc__ctl:hover { border-color: var(--ui-rnc-focus); }
.ui-rnc .ui-rnc__ctl:focus-visible, .ui-rnc .ui-rnc__mode:focus-visible, .ui-rnc .ui-rnc__permbtn:focus-visible, .ui-rnc .ui-rnc__mi:focus-visible, .ui-rnc .ui-rnc__qx:focus-visible, .ui-rnc .ui-rnc__send:focus-visible { outline: 2px solid var(--ui-rnc-focus); outline-offset: 1px; }
.ui-rnc .ui-rnc__ctl--stop { color: var(--ui-rnc-hot); }
.ui-rnc__took { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--ui-rnc-muted); font-variant-numeric: tabular-nums; }
.ui-rnc__queue { padding: 10px 14px; border-bottom: 1px solid var(--ui-rnc-border); display: flex; flex-direction: column; gap: 6px; }
.ui-rnc__qhead { font-size: 10.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--ui-rnc-muted); }
.ui-rnc__qitem { display: flex; align-items: center; gap: 8px; font-size: 12.5px; border: 1px solid var(--ui-rnc-border); border-radius: var(--jk-radius-s, 8px); padding: 5px 6px 5px 10px; background: color-mix(in srgb, var(--ui-rnc-muted) 5%, var(--ui-rnc-surface)); }
.ui-rnc__qtext { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rnc .ui-rnc__qx { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border: 0; border-radius: var(--jk-radius-xs, 5px); background: none; color: var(--ui-rnc-muted); cursor: pointer; }
.ui-rnc .ui-rnc__qx:hover { background: color-mix(in srgb, var(--ui-rnc-ink) 8%, transparent); color: var(--ui-rnc-ink); }
.ui-rnc__composer { display: flex; align-items: flex-end; gap: 8px; padding: 10px 14px; }
.ui-rnc .ui-rnc__field { flex: 1; min-height: 38px; max-height: 160px; resize: none; border: 1px solid var(--ui-rnc-border); border-radius: var(--jk-radius, 10px); background: var(--ui-rnc-surface); color: var(--ui-rnc-ink); font: inherit; font-size: 13.5px; line-height: 1.5; padding: 9px 12px; }
.ui-rnc .ui-rnc__field::placeholder { color: var(--ui-rnc-muted); }
.ui-rnc .ui-rnc__field:focus { outline: 2px solid var(--ui-rnc-focus); outline-offset: -1px; }
.ui-rnc .ui-rnc__send { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: var(--jk-radius, 10px); border: 1px solid transparent; background: var(--ui-rnc-primary); color: var(--ui-rnc-on-primary); cursor: pointer; }
.ui-rnc .ui-rnc__send:hover { opacity: .88; }
.ui-rnc .ui-rnc__send:disabled { opacity: .4; cursor: default; }
.ui-rnc__hint { display: flex; gap: 10px; padding: 0 14px 10px; font-size: 10.5px; color: var(--ui-rnc-muted); }
.ui-rnc__hint kbd { font-family: inherit; font-size: 10px; border: 1px solid var(--ui-rnc-border); border-radius: 4px; padding: 0 4px; }
@keyframes ui-rnc-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .ui-rnc__caret { animation: none; } }
`;

const RN_PERMS: RunPermission[] = ["ask", "edits", "full"];

function rnPermIcon(p: RunPermission) {
  if (p === "full") return <ShieldCheck size={12} />;
  if (p === "edits") return <ShieldAlert size={12} />;
  return <ShieldQuestion size={12} />;
}

export function RunControls({
  agent,
  prompt,
  answer = "",
  status = "idle",
  steers = [],
  queue = [],
  mode,
  defaultMode,
  onModeChange,
  permission,
  defaultPermission,
  onPermissionChange,
  context,
  took,
  onSend,
  onSteer,
  onQueue,
  onUnqueue,
  onStop,
  onResume,
  onRetry,
  onDismiss,
  placeholder,
  labels,
  className,
}: RunControlsProps) {
  const text = { ...LABELS, ...labels };
  const [draft, setDraft] = useState("");
  const [innerMode, setInnerMode] = useState<RunMode>(defaultMode ?? "chat");
  const [innerPerm, setInnerPerm] = useState<RunPermission>(
    defaultPermission ?? "ask",
  );
  const [permOpen, setPermOpen] = useState(false);
  const permBoxRef = useRef<HTMLDivElement>(null);
  const modeNow = mode ?? innerMode;
  const permNow = permission ?? innerPerm;
  const running = status === "running";
  const ctxPct = context != null ? Math.round(context * 100) : null;
  const pixels = useMemo(
    () => rnPixelRows(agent?.id ?? "run"),
    [agent?.id],
  );

  function setMode(m: RunMode) {
    setInnerMode(m);
    onModeChange?.(m);
  }
  function setPerm(p: RunPermission) {
    setInnerPerm(p);
    setPermOpen(false);
    onPermissionChange?.(p);
  }
  function submit() {
    const message = draft.trim();
    const deliver = running ? (onSteer ?? onQueue) : onSend;
    if (!message || !deliver) return;
    setDraft("");
    deliver(message);
  }
  function queueDraft() {
    const message = draft.trim();
    if (!message) return;
    setDraft("");
    onQueue?.(message);
  }

  const prompter = placeholder ?? (running ? text.steerPlaceholder : text.placeholder);

  return (
    <div className={cn("ui-rnc", className)}>
      <style href="ui-rnc" precedence="default">{RNC_CSS}</style>
      <div className="ui-rnc__bar">
        {agent && (
          <>
            <span className="ui-rnc__mark" aria-hidden>
              {pixels.map((on, i) => (
                <i key={i} className={cn(on && "i--on")} />
              ))}
            </span>
            <span className="ui-rnc__agent">{agent.name}</span>
          </>
        )}
        {ctxPct != null && (
          <span className="ui-rnc__ctx">
            <span className="ui-rnc__ctxbar">
              <span
                className={cn(
                  "ui-rnc__ctxfill",
                  ctxPct >= 80 && "ui-rnc__ctxfill--hot",
                )}
                style={{ width: `${Math.min(ctxPct, 100)}%` }}
              />
            </span>
            {ctxPct}%
          </span>
        )}
        <span className="ui-rnc__modes">
          {(["chat", "act"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={cn(
                "ui-rnc__mode",
                modeNow === m && "ui-rnc__mode--on",
              )}
              aria-pressed={modeNow === m}
              onClick={() => setMode(m)}
            >
              {text.modes[m]}
            </button>
          ))}
        </span>
        <span
          className="ui-rnc__perm"
          ref={permBoxRef}
          onBlur={(e) => {
            const next = e.relatedTarget as Node | null;
            if (permOpen && next && !permBoxRef.current?.contains(next)) {
              setPermOpen(false);
            }
          }}
        >
          <button
            type="button"
            className={cn(
              "ui-rnc__permbtn",
              permNow === "full" && "ui-rnc__permbtn--full",
            )}
            aria-expanded={permOpen}
            aria-label={`${text.permission}: ${text.permissions[permNow]}`}
            onClick={() => setPermOpen((v) => !v)}
          >
            {rnPermIcon(permNow)} {text.permissions[permNow]}
          </button>
          {permOpen && (
            <span className="ui-rnc__menu">
              {RN_PERMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={cn("ui-rnc__mi", p === "full" && "ui-rnc__mi--full")}
                  aria-pressed={permNow === p}
                  onClick={() => setPerm(p)}
                >
                  {rnPermIcon(p)} {text.permissions[p]}
                  {permNow === p && <Check size={12} className="ui-rnc__michk" />}
                </button>
              ))}
            </span>
          )}
        </span>
      </div>
      {(prompt || answer || status !== "idle") && (
        <div className="ui-rnc__run">
          {prompt && <p className="ui-rnc__q">{prompt}</p>}
          <p className="ui-rnc__answer">
            {answer === "" && status === "idle" && !prompt
              ? null
              : rnSegments(answer, steers).map((seg, i) =>
                  seg.steer ? (
                    <span key={`s${i}`} className="ui-rnc__steer">
                      <CornerDownLeft size={10} /> {seg.steer.text}
                    </span>
                  ) : (
                    <span key={`t${i}`}>{seg.text}</span>
                  ),
                )}
            {running && <span className="ui-rnc__caret" />}
          </p>
          <div className="ui-rnc__ctlrow">
            {running && onStop && (
              <button
                type="button"
                className="ui-rnc__ctl ui-rnc__ctl--stop"
                onClick={onStop}
              >
                <OctagonX size={12} /> {text.stop}
              </button>
            )}
            {running && onQueue && (
              <button type="button" className="ui-rnc__ctl" onClick={queueDraft}>
                <ListPlus size={12} /> {text.queueNext}
              </button>
            )}
            {status === "stopped" && (
              <>
                {onResume && (
                  <button
                    type="button"
                    className="ui-rnc__ctl"
                    onClick={onResume}
                  >
                    <CornerDownLeft size={12} /> {text.resume}
                  </button>
                )}
                {onRetry && (
                  <button
                    type="button"
                    className="ui-rnc__ctl"
                    onClick={onRetry}
                  >
                    <RotateCcw size={12} /> {text.retry}
                  </button>
                )}
              </>
            )}
            {status === "error" && onRetry && (
              <button
                type="button"
                className="ui-rnc__ctl ui-rnc__ctl--stop"
                onClick={onRetry}
              >
                <RotateCcw size={12} /> {text.retry}
              </button>
            )}
            {status === "done" && (
              <span className="ui-rnc__took">
                <Check size={12} /> {text.doneIn(rnDur(took ?? 0))}
              </span>
            )}
            {onDismiss && (status === "done" || status === "stopped" || status === "error") && (
              <button
                type="button"
                className="ui-rnc__ctl"
                onClick={onDismiss}
                aria-label={text.dismiss}
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      )}
      {status === "idle" && !prompt && !answer && (
        <div className="ui-rnc__run">
          <p className="ui-rnc__quiet">
            <CornerDownLeft size={12} /> {text.quiet}
          </p>
        </div>
      )}
      {queue.length > 0 && (
        <div className="ui-rnc__queue">
          <span className="ui-rnc__qhead">{text.queued}</span>
          {queue.map((q) => (
            <div key={q.id} className="ui-rnc__qitem">
              <span className="ui-rnc__qtext">{q.text}</span>
              {onUnqueue && (
                <button
                  type="button"
                  className="ui-rnc__qx"
                  onClick={() => onUnqueue(q.id)}
                  aria-label={text.unqueue}
                >
                  <Ban size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="ui-rnc__composer">
        <textarea
          className="ui-rnc__field"
          rows={1}
          value={draft}
          placeholder={prompter}
          aria-label={prompter}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button
          type="button"
          className="ui-rnc__send"
          onClick={submit}
          disabled={!draft.trim()}
          aria-label={running ? text.steer : text.send}
        >
          {running ? <CornerDownLeft size={15} /> : <ArrowUp size={15} />}
        </button>
      </div>
      <div className="ui-rnc__hint">
        <span>
          <kbd>Enter</kbd> {running ? text.steer : text.send}
        </span>
        <span>
          <kbd>Shift+Enter</kbd> {text.newline}
        </span>
      </div>
    </div>
  );
}