"use client";

import { useEffect, useRef, useState } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** A note waiting for the next step. */
export interface SteerNote {
  id: string;
  text: string;
  picked?: "next";
}

/** One step of the plan. */
export interface SteerStep {
  id: string;
  title: string;
  status?: "done" | "active" | "pending";
  /** How long it took, in ms. */
  duration?: number;
  /** When the active step began, in ms: it counts on its own without a duration. */
  startedAt?: number;
  notes?: SteerNote[];
}

interface MidRunNotesProps {
  title: string;
  agent: string;
  steps: SteerStep[];
  queue: SteerNote[];
  status?: "running" | "paused" | "done";
  startedAt?: number | Date;
  onQueue?: (text: string) => void;
  onInterrupt?: (text: string, queuedId?: string) => void;
  onRemove?: (id: string) => void;
  onPause?: () => void;
  onResume?: () => void;
  draft?: string;
  onDraftChange?: (text: string) => void;
  labels?: Partial<MidRunNotesLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type MidRunNotesLabels = {
  placeholder: string;
  pause: string;
  resume: string;
  queued: (n: number) => string;
  now: string;
  remove: (note: string) => string;
  hint: string;
  time: (ms: number) => string;
};

const LABELS: MidRunNotesLabels = {
  placeholder: "Steer the agent…",
  pause: "Pause",
  resume: "Resume",
  queued: (n) => `${n} note${n === 1 ? "" : "s"} queued`,
  now: "Send now",
  remove: (note) => `Remove note: ${note}`,
  hint: "↵ queue · ⌘↵ now",
  time: (ms) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`,
};

function toMs(t: number | Date | undefined): number {
  if (t === undefined) return 0;
  return t instanceof Date ? t.getTime() : t;
}

const ASG_CSS = `
.ui-asg, .ui-asg * { box-sizing: border-box; }
:where(.ui-asg :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-asg {
  width: 100%;
  --ui-asg-surface: var(--jk-surface, #ffffff);
  --ui-asg-border: var(--jk-line-strong, #e4e4e7);
  --ui-asg-ink: var(--jk-ink, #18181b);
  --ui-asg-muted: var(--jk-sub, #71717a);
  --ui-asg-blue: var(--jk-blue, #2563eb);
  --ui-asg-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-asg-green: var(--jk-green-text, #15803d);
  --ui-asg-green-fill: var(--jk-green, #0abe3a);
  --ui-asg-amber: var(--jk-warm-text, #b45309);
  --ui-asg-amber-soft: var(--jk-p-fffcf2, #fffcf2);
  --ui-asg-red: var(--jk-red-text, #c81e1e);
  --ui-asg-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-asg-soft: var(--jk-fill, #f6f6f7);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-asg {
  --ui-asg-surface: var(--jk-surface, #18181b);
  --ui-asg-border: var(--jk-line-strong, #3f3f46);
  --ui-asg-ink: var(--jk-ink, #fafafa);
  --ui-asg-muted: var(--jk-sub, #a1a1aa);
  --ui-asg-blue: var(--jk-blue, #60a5fa);
  --ui-asg-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-asg-green: var(--jk-green-text, #4ade80);
  --ui-asg-green-fill: var(--jk-green, #0abe3a);
  --ui-asg-amber: var(--jk-warm-text, #fbbf24);
  --ui-asg-amber-soft: var(--jk-p-fffcf2, #23211a);
  --ui-asg-red: var(--jk-red-text, #f87171);
  --ui-asg-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-asg-soft: var(--jk-fill, #282829);
}
.ui-asg {
  border: 1px solid var(--ui-asg-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-asg-surface);
  color: var(--ui-asg-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
  display: flex; flex-direction: column;
}
.ui-asg__head {
  display: flex; align-items: center; gap: 8px; padding: 8px 12px;
  border-bottom: 1px solid var(--ui-asg-border);
}
.ui-asg__htext { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.ui-asg__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asg__agent { font-size: var(--jk-text-caption, 11px); color: var(--ui-asg-muted); }
.ui-asg__clock {
  margin-left: auto; flex: none; display: inline-flex; align-items: center; gap: 5px;
  font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; color: var(--ui-asg-ink);
}
.ui-asg__pulse { width: 7px; height: 7px; border-radius: 50%; background: var(--ui-asg-green-fill); }
.ui-asg__pulse--off { background: var(--ui-asg-muted); }
.ui-asg__pulse--run { animation: ui-asg-pulse 1.4s ease-in-out infinite; }
@keyframes ui-asg-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
.ui-asg .ui-asg__pause {
  border: 1px solid var(--ui-asg-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer;
  background: var(--ui-asg-surface); color: var(--ui-asg-ink);
}
.ui-asg .ui-asg__pause:hover { border-color: var(--ui-asg-ink); }
.ui-asg__steps { display: flex; flex-direction: column; padding: 4px 7px; }
.ui-asg__step {
  display: flex; flex-direction: column; gap: 4px; padding: 4px 7px; border-radius: var(--jk-radius-s, 8px);
  border: 1px solid transparent;
}
.ui-asg__step--active { border-color: color-mix(in srgb, var(--ui-asg-blue) 35%, var(--ui-asg-border)); background: var(--ui-asg-blue-soft); }
.ui-asg__steprow { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-small, 12.5px); }
.ui-asg__idx {
  width: 18px; height: 18px; border-radius: 50%; flex: none; display: inline-flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-caption, 11px); border: 1px solid var(--ui-asg-border); color: var(--ui-asg-muted);
}
.ui-asg__step--done .ui-asg__idx { background: var(--ui-asg-green-fill); border-color: var(--ui-asg-green-fill); color: var(--ui-asg-surface); }
.ui-asg__step--active .ui-asg__idx { border-color: var(--ui-asg-blue); color: var(--ui-asg-blue); }
.ui-asg__stitle { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asg__step--pending .ui-asg__stitle { color: var(--ui-asg-muted); }
.ui-asg__sdur { margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-asg-muted); font-variant-numeric: tabular-nums; }
.ui-asg__notes { display: flex; flex-direction: column; gap: 3px; padding-left: 26px; }
.ui-asg__note {
  display: flex; align-items: baseline; gap: 5px; font-size: var(--jk-text-caption, 11px); padding: 3px 7px;
  border-radius: var(--jk-radius-xs, 6px); background: var(--ui-asg-amber-soft);
  border: 0;
}
.ui-asg__note--new { animation: ui-asg-glide .5s cubic-bezier(.2,.8,.2,1); }
@keyframes ui-asg-glide { from { transform: translateY(-8px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.ui-asg__notex { color: var(--ui-asg-muted); flex: none; font-size: var(--jk-text-caption, 11px); }
.ui-asg__queue { border-top: 1px solid var(--ui-asg-border); padding: 6px 12px 0; }
.ui-asg__qlabel { font-size: var(--jk-text-caption, 11px); color: var(--ui-asg-muted); margin-bottom: 5px; }
.ui-asg__qrow {
  display: flex; align-items: center; gap: 5px; padding: 4px 7px; border-radius: var(--jk-radius-s, 8px);
  border: 1px solid var(--ui-asg-border); font-size: var(--jk-text-caption, 11px); margin-bottom: 5px;
}
.ui-asg__qtext { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-asg .ui-asg__now {
  margin-left: auto; flex: none; border: 1px solid var(--ui-asg-border);
  border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer;
  background: transparent; color: var(--ui-asg-ink);
}
.ui-asg .ui-asg__now:hover { background: var(--ui-asg-soft); }
.ui-asg .ui-asg__qdel { flex: none; border: none; background: none; cursor: pointer; color: var(--ui-asg-muted); font-size: var(--jk-text-caption, 11px); padding: 2px; }
.ui-asg .ui-asg__qdel:hover { color: var(--ui-asg-ink); }
.ui-asg__field { display: flex; align-items: flex-end; gap: 6px; padding: 6px 12px 8px; flex-wrap: wrap; }
.ui-asg .ui-asg__input {
  flex: 1 1 220px; min-width: 0; resize: none; border: 1px solid var(--ui-asg-border); border-radius: var(--jk-radius, 10px);
  padding: 5px 8px; font: inherit; font-size: var(--jk-text-small, 12.5px); color: var(--ui-asg-ink);
  background: var(--ui-asg-surface); outline: none; field-sizing: content; max-height: 140px;
}
.ui-asg .ui-asg__input:focus { border-color: var(--ui-asg-blue); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-asg-blue) 20%, transparent); }
.ui-asg__hint { font-size: var(--jk-text-caption, 11px); color: var(--ui-asg-muted); flex: none; padding-bottom: 4px; }
@media (prefers-reduced-motion: reduce) {
  .ui-asg__pulse--run, .ui-asg__note--new { animation: none; }
}
`;

export function MidRunNotes({
  title,
  agent,
  steps,
  queue,
  status = "running",
  startedAt,
  onQueue,
  onInterrupt,
  onRemove,
  onPause,
  onResume,
  draft,
  onDraftChange,
  labels,
  className,
}: MidRunNotesProps) {
  const words = { ...LABELS, ...labels };
  const [ownDraft, setOwnDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [pauses, setPauses] = useState<{ from: number; to: number }[]>([]);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const isControlled = draft !== undefined;
  const text = isControlled ? draft : ownDraft;
  const setText = (v: string) => {
    if (!isControlled) setOwnDraft(v);
    onDraftChange?.(v);
  };

  useEffect(() => {
    if (status !== "paused") return;
    const from = Date.now();
    setNow(from);
    return () => setPauses((all) => [...all, { from, to: Date.now() }]);
  }, [status]);

  const ticking = startedAt !== undefined || steps.some((s) => s.status === "active" && s.startedAt !== undefined && s.duration === undefined);
  useEffect(() => {
    if (status !== "running" || !ticking) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [status, ticking]);

  const startMs = toMs(startedAt);
  const worked = (start: number) =>
    pauses.reduce((ms, { from, to }) => ms - Math.max(0, Math.min(to, now) - Math.max(from, start)), now - start);
  const elapsed = startMs > 0 ? worked(startMs) : 0;

  const submit = (interrupt: boolean) => {
    const v = text.trim();
    if (!v) return;
    const send = interrupt && onInterrupt ? onInterrupt : onQueue;
    if (!send) return;
    send(v);
    setText("");
  };

  return (
    <div className={cn("ui-asg", className)}>
      <style href="ui-asg" precedence="default">{ASG_CSS}</style>
      <div className="ui-asg__head">
        <span className="ui-asg__htext">
          <span className="ui-asg__title">{title}</span>
          <span className="ui-asg__agent">{agent}</span>
        </span>
        <span className="ui-asg__clock">
          <span className={cn("ui-asg__pulse", status === "running" && "ui-asg__pulse--run", status === "paused" && "ui-asg__pulse--off")} aria-hidden="true" />
          {startedAt !== undefined ? words.time(Math.max(0, elapsed)) : null}
        </span>
        {(status === "running" && onPause) || (status === "paused" && onResume) ? (
          <button
            type="button"
            className="ui-asg__pause"
            onClick={status === "running" ? onPause : onResume}
          >
            {status === "running" ? words.pause : words.resume}
          </button>
        ) : null}
      </div>
      <div className="ui-asg__steps">
        {steps.map((s, i) => {
          const st = s.status ?? (i === 0 && status === "running" ? "active" : "pending");
          const spent = s.duration ?? (st === "active" && s.startedAt !== undefined ? worked(s.startedAt) : undefined);
          return (
            <div key={s.id} className={cn("ui-asg__step", `ui-asg__step--${st}`)}>
              <div className="ui-asg__steprow">
                <span className="ui-asg__idx" aria-hidden="true">
                  {st === "done" ? "✓" : st === "active" ? "●" : i + 1}
                </span>
                <span className="ui-asg__stitle">{s.title}</span>
                {spent !== undefined ? <span className="ui-asg__sdur">{words.time(Math.max(0, spent))}</span> : null}
              </div>
              {s.notes && s.notes.length > 0 ? (
                <div className="ui-asg__notes">
                  {s.notes.map((n) => (
                    <span key={n.id} className={cn("ui-asg__note", n.picked === "next" && "ui-asg__note--new")}>
                      <span className="ui-asg__notex" aria-hidden="true">↳</span>
                      <span className="ui-asg__qtext">{n.text}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {queue.length > 0 ? (
        <div className="ui-asg__queue">
          <div className="ui-asg__qlabel">
            {words.queued(queue.length)}
          </div>
          {queue.map((n) => (
            <div key={n.id} className="ui-asg__qrow">
              <span className="ui-asg__qtext">{n.text}</span>
              {onInterrupt ? (
                <button type="button" className="ui-asg__now" onClick={() => onInterrupt(n.text, n.id)}>
                  {words.now}
                </button>
              ) : null}
              {onRemove ? (
                <button type="button" className="ui-asg__qdel" aria-label={words.remove(n.text)} onClick={() => onRemove(n.id)}>
                  ✕
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      <div className="ui-asg__field">
        <textarea
          ref={areaRef}
          className="ui-asg__input"
          rows={1}
          value={text}
          placeholder={words.placeholder}
          aria-label={words.placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            submit(e.metaKey || e.ctrlKey);
          }}
        />
        {onInterrupt ? <span className="ui-asg__hint">{words.hint}</span> : null}
      </div>
    </div>
  );
}
