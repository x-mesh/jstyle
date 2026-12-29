"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

/*
 * Tool Call Card – one tool call of an AI agent, in a single self-contained file.
 * One white card with hairline shadows, no tile and no tray. The header row holds the
 * tool's icon, its name in mono, a short summary and the status: a blue spinner with a live timer,
 * a blue check with the duration, or a red "Failed". Click it open to see the arguments and the
 * result as highlighted JSON on a faint panel, each with a small white copy button; long blocks are
 * capped with a fade and "Show all". Errors show the message and a white Retry button.
 * ToolStepGroup folds several cards into one quiet line: "Used 3 tools · 2.4s".
 * The styles are injected below, so no extra files are needed.
 *
 * Adapted from affectUI (https://www.affectui.com). MIT License, Copyright (c) affectUI.
 */

export type ToolCallStatus = "running" | "success" | "error";

export type ToolStepProps = {
  /** Tool name as the agent calls it, shown in mono – e.g. "search_web" */
  name: string;
  /** Short human summary – e.g. "Searched the web for 'CRM pricing 2026'" */
  summary?: ReactNode;
  /** Icon in the tile on the left – defaults to a wrench */
  icon?: ReactNode;
  status: ToolCallStatus;
  /** Arguments the tool was called with – objects are pretty-printed, JSON strings parsed */
  args?: unknown;
  /** What the tool returned – objects are pretty-printed, JSON strings parsed, other text shown as is */
  result?: unknown;
  /** Error message, shown when status is "error" */
  error?: string;
  /** When the call started (ms since epoch, e.g. Date.now()) – the live timer counts from here */
  startedAt?: number;
  /** Final duration in ms – otherwise measured while the card shows "running" */
  duration?: number;
  /** Start expanded (uncontrolled) */
  defaultOpen?: boolean;
  /** Expanded state (controlled) */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Opens the card when the call fails and closes it again on the next run, unless someone toggled it */
  openOnError?: boolean;
  /** Shows a Retry button next to the error */
  onRetry?: () => void;
  /** Height in px after which arguments and result are capped with a fade and "Show all" */
  maxCodeHeight?: number;
  /** Replaces the built-in English text. */
  labels?: Partial<ToolCallLabels>;
  className?: string;
};

export type ToolCallLabels = {
  /** Formats every length of time. A live time still counts. */
  time: (ms: number, live: boolean) => string;
  running: (name: string) => string;
  finished: (name: string) => string;
  failed: string;
  /** Also read out, so keep the message in it. */
  failedWith: (name: string, error?: string) => string;
  noMessage: string;
  retry: string;
  args: string;
  result: string;
  waiting: string;
  empty: string;
  showAll: string;
  showLess: string;
  copy: (section: string) => string;
  copied: string;
};

const LABELS: ToolCallLabels = {
  time: formatMs,
  running: (name) => `${name} running`,
  finished: (name) => `${name} finished`,
  failed: "Failed",
  failedWith: (name, error) => `${name} failed${error ? `: ${error}` : ""}`,
  noMessage: "The tool call failed.",
  retry: "Retry",
  args: "Arguments",
  result: "Result",
  waiting: "Waiting for result…",
  empty: "No arguments or result.",
  showAll: "Show all",
  showLess: "Show less",
  copy: (section) => `Copy ${section.toLowerCase()}`,
  copied: "Copied",
};

export type ToolStepGroupLabels = {
  /** Formats every length of time. A live time still counts. */
  time: (ms: number, live: boolean) => string;
  used: (count: number) => string;
  failed: (count: number) => string;
};

const GROUP_LABELS: ToolStepGroupLabels = {
  time: formatMs,
  used: (count) => `Used ${count.toLocaleString("en-US")} ${count === 1 ? "tool" : "tools"}`,
  failed: (count) => `${count} failed`,
};

export type ToolStepGroupProps = {
  /** ToolStep elements – the group reads their name, icon, status and duration */
  children: ReactNode;
  /** Label once all calls are done – defaults to "Used 3 tools" */
  label?: string;
  /** Label while any call is running */
  runningLabel?: string;
  /** Total duration in ms – otherwise the sum of the cards' durations, or the time measured while running */
  duration?: number;
  /** Replaces the built-in English text. */
  labels?: Partial<ToolStepGroupLabels>;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

/* ---------- Card ---------- */

export function ToolStep({
  name,
  summary,
  icon,
  status,
  args,
  result,
  error,
  startedAt,
  duration,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  openOnError = true,
  onRetry,
  maxCodeHeight = 220,
  labels,
  className,
}: ToolStepProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  // Open on failure, close again on the next run – only while nobody has toggled it by hand
  const [prevStatus, setPrevStatus] = useState(status);
  const [autoOpened, setAutoOpened] = useState(false);
  if (status !== prevStatus) {
    setPrevStatus(status);
    if (openProp === undefined && openOnError) {
      if (status === "error" && !openState) {
        setOpenState(true);
        setAutoOpened(true);
      } else if (prevStatus === "error" && autoOpened) {
        setOpenState(false);
        setAutoOpened(false);
      }
    }
  }

  const measured = useStopwatch(status === "running", startedAt, false);
  const ms = status === "running" ? (measured ?? 0) : (duration ?? measured);

  const announce =
    status === "running" ? text.running(name) : status === "success" ? text.finished(name) : text.failedWith(name, error);

  return (
    <div
      className={["ui-tcl", className].filter(Boolean).join(" ")}
      data-status={status}
      data-open={open || undefined}
    >
      {/* React 19 hoists this into <head> once, no matter how many cards render */}
      <style href="ui-tool-call" precedence="default">
        {css}
      </style>
      <span className="ui-tcl-sr" role="status" aria-live="polite">
        {announce}
      </span>

      <button
        type="button"
        className="ui-tcl__head"
        aria-expanded={open}
        aria-controls={`${id}-body`}
        onClick={() => {
          setAutoOpened(false);
          setOpen(!open);
        }}
      >
        <span className="ui-tcl__icon" aria-hidden="true">
          {icon ?? <WrenchIcon />}
        </span>
        <span className="ui-tcl__main">
          <code className="ui-tcl__name" title={name}>
            {name}
          </code>
          {summary != null && (
            <span className="ui-tcl__summary" dir="auto" title={typeof summary === "string" ? summary : undefined}>
              {summary}
            </span>
          )}
        </span>
        <span className="ui-tcl__status" key={status}>
          {status === "running" && <Spinner />}
          {status === "success" && (
            <svg className="ui-tcl__ok" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="7" />
              <path d="M5.1 8.2 7.1 10.1 10.9 6" pathLength={1} />
            </svg>
          )}
          {status === "error" && <ErrorIcon />}
          <span className="ui-tcl__time">
            {status === "error" ? text.failed : ms != null ? text.time(ms, status === "running") : null}
          </span>
        </span>
        <Chevron />
      </button>

      <div className="ui-tcl__body" id={`${id}-body`} inert={!open}>
        <div className="ui-tcl__clip">
          <div className="ui-tcl__sections">
            {status === "error" && (
              <div className="ui-tcl__error">
                <ErrorIcon />
                <p className="ui-tcl__error-text" dir="auto">{error ?? text.noMessage}</p>
                {onRetry && (
                  <button type="button" className="ui-tcl__retry" onClick={onRetry}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77" />
                      <path d="M2.5 2.5v2.75h2.75" />
                    </svg>
                    {text.retry}
                  </button>
                )}
              </div>
            )}
            {args !== undefined && <CodeSection label={text.args} value={args} cap={maxCodeHeight} labels={text} />}
            {result !== undefined ? (
              <CodeSection label={text.result} value={result} cap={maxCodeHeight} labels={text} />
            ) : status === "running" ? (
              <div className="ui-tcl__section">
                <div className="ui-tcl__section-head">
                  <span className="ui-tcl__label">{text.result}</span>
                </div>
                <p className="ui-tcl__pending">{text.waiting}</p>
              </div>
            ) : null}
            {args === undefined && result === undefined && status === "success" && (
              <p className="ui-tcl__pending">{text.empty}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Group ---------- */

export function ToolStepGroup({
  children,
  label,
  runningLabel = "Using tools…",
  duration,
  labels,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  className,
}: ToolStepGroupProps) {
  const text = { ...GROUP_LABELS, ...labels };
  const id = useId();
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;

  // Read the cards' props to summarise them in the header
  const calls = Children.toArray(children)
    .filter(isValidElement)
    .map((c) => (c as ReactElement<Partial<ToolStepProps>>).props);
  const running = calls.some((c) => c.status === "running");
  const failed = calls.filter((c) => c.status === "error").length;

  // Time spent with tools running, added up across stretches (e.g. a pause before a retry)
  // Counts from the earliest running card that knows when it started, so the group never shows less than its cards
  const since = calls.reduce<number | undefined>(
    (min, c) => (c.status === "running" && c.startedAt != null && (min == null || c.startedAt < min) ? c.startedAt : min),
    undefined,
  );
  const measured = useStopwatch(running, since, true);
  const sum = calls.length && calls.every((c) => c.duration != null) ? calls.reduce((t, c) => t + (c.duration ?? 0), 0) : null;
  const ms = running ? measured : (duration ?? sum ?? measured);

  const count = text.used(calls.length);
  const title = running ? runningLabel : (label ?? count);
  const icons = calls.slice(-3);

  return (
    <div
      className={["ui-tcl-group", className].filter(Boolean).join(" ")}
      data-running={running || undefined}
      data-open={open || undefined}
    >
      <style href="ui-tool-call" precedence="default">
        {css}
      </style>
      <span className="ui-tcl-sr" role="status" aria-live="polite">
        {running ? runningLabel : `${count}${failed ? `, ${text.failed(failed)}` : ""}`}
      </span>

      <button
        type="button"
        className="ui-tcl-group__head"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => {
          if (openProp === undefined) setOpenState(!open);
          onOpenChange?.(!open);
        }}
      >
        <span className="ui-tcl-group__stack" aria-hidden="true">
          {icons.map((c, i) => (
            <span className="ui-tcl__icon" key={calls.length - icons.length + i}>
              {c.icon ?? <WrenchIcon />}
            </span>
          ))}
        </span>
        <span className="ui-tcl-group__title" key={running ? "busy" : "done"}>
          <span className={running ? "ui-tcl-group__label ui-tcl__shine" : "ui-tcl-group__label"} data-text={title}>
            {title}
          </span>
          {!running && failed > 0 && <span className="ui-tcl-group__failed">· {text.failed(failed)}</span>}
          {ms != null && <span className="ui-tcl-group__time">· {text.time(ms, running)}</span>}
        </span>
        <Chevron />
      </button>

      <div className="ui-tcl__body" id={`${id}-list`} inert={!open}>
        <div className="ui-tcl__clip">
          <div className="ui-tcl-group__list">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Pieces ---------- */

const OPEN_MAX = 640;

function CodeSection({ label, value, cap, labels }: { label: string; value: unknown; cap: number; labels: ToolCallLabels }) {
  const { text, json } = toText(value);
  const pre = useRef<HTMLPreElement>(null);
  const [full, setFull] = useState(false);
  const [height, setHeight] = useState(0);

  // Natural height of the block – decides whether it needs the cap and how far "Show all" opens
  useLayoutEffect(() => {
    const el = pre.current;
    const inner = el?.firstElementChild;
    if (!el || !inner) return;
    const measure = () => setHeight(el.scrollHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [text]);

  const capped = height > cap + 24;

  return (
    <div className="ui-tcl__section">
      <div className="ui-tcl__section-head">
        <span className="ui-tcl__label">{label}</span>
        <CopyButton text={text} label={labels.copy(label)} copiedLabel={labels.copied} />
      </div>
      <pre
        ref={pre}
        className="ui-tcl__code"
        data-capped={(capped && !full) || undefined}
        data-scroll={(capped && full && height > OPEN_MAX) || undefined}
        // Open, a very long block stops at a few screens and scrolls inside – no 200,000px card
        style={capped ? { maxHeight: full ? Math.min(height, OPEN_MAX) : cap } : undefined}
      >
        <code>{json ? highlight(text) : text}</code>
      </pre>
      {capped && (
        <button type="button" className="ui-tcl__more" aria-expanded={full} onClick={() => setFull(!full)}>
          {full ? labels.showLess : labels.showAll}
        </button>
      )}
    </div>
  );
}

function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);

  return (
    <button
      type="button"
      className="ui-tcl__copy"
      data-copied={copied || undefined}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      onClick={() => copyText(text).then((ok) => ok && setCopied(true))}
    >
      <svg className="ui-tcl__copy-icon" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2" />
        <path d="M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25" />
      </svg>
      <svg className="ui-tcl__copy-done" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 8.4 6.6 11.3 12.5 4.9" pathLength={1} />
      </svg>
    </button>
  );
}

function Spinner() {
  return (
    <svg className="ui-tcl__spinner" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 2a6 6 0 0 1 6 6" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg className="ui-tcl__err" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" />
      <path d="M8 4.9v3.5M8 10.9v.1" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="ui-tcl__chevron" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3.5 5.25 6 7.75l2.5-2.5" />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg viewBox="0 0 16 16">
      <path d="M10.2 2.4a3.5 3.5 0 0 0-4.3 4.6L2.6 10.3a1.4 1.4 0 0 0 2 2L7.9 9a3.5 3.5 0 0 0 4.6-4.3l-2 2-1.6-.4-.4-1.6 1.7-2.3Z" />
    </svg>
  );
}

/* ---------- Helpers ---------- */

/** Live ms while running, the final value after. accumulate = add up several running stretches. */
function useStopwatch(running: boolean, startedAt: number | undefined, accumulate: boolean) {
  const start = useRef<number | null>(null);
  const base = useRef(0);
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    if (!running) {
      if (start.current !== null) {
        base.current += Date.now() - start.current;
        start.current = null;
        setMs(base.current);
      }
      return;
    }
    if (!accumulate) base.current = 0;
    start.current = startedAt ?? Date.now();
    const tick = () => setMs(base.current + Date.now() - (start.current ?? Date.now()));
    tick();
    const t = window.setInterval(tick, 100);
    return () => window.clearInterval(t);
  }, [running, startedAt, accumulate]);
  return ms;
}

/** 0.4s, 12.3s, 2m 05s, 3h 12m, 2d 4h – the live timer always shows tenths below a minute */
function formatMs(ms: number, live: boolean) {
  if (!live && ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  if (ms < 60_000) return `${(Math.floor(ms / 100) / 10).toFixed(1)}s`;
  const s = Math.floor(ms / 1000);
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(s / 3600);
  if (h < 24) return `${h}h ${String(Math.floor(s / 60) % 60).padStart(2, "0")}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

function toText(value: unknown): { text: string; json: boolean } {
  if (typeof value === "string") {
    const t = value.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        return { text: JSON.stringify(JSON.parse(t), null, 2), json: true };
      } catch {
        /* not JSON – shown as plain text */
      }
    }
    return { text: value, json: false };
  }
  try {
    const s = JSON.stringify(value, null, 2);
    return s === undefined ? { text: String(value), json: false } : { text: s, json: true };
  } catch {
    return { text: String(value), json: false };
  }
}

// Strings (keys when followed by a colon), literals and numbers – everything else stays punctuation
const TOKEN = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

function highlight(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(TOKEN.source, "g");
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] && m[2]) {
      out.push(
        <span key={m.index} className="ui-tcl__t-key">
          {m[1]}
        </span>,
        m[2],
      );
    } else {
      const kind = m[1] ? "str" : /^[tfn]/.test(m[0]) ? "lit" : "num";
      out.push(
        <span key={m.index} className={`ui-tcl__t-${kind}`}>
          {m[0]}
        </span>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and non-secure contexts
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

const css = `
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
/* Colors and motion as variables – override them on .ui-tcl / .ui-tcl-group */
.ui-tcl,
.ui-tcl-group {
  --ui-tcl-card: var(--jk-surface, #ffffff);
  --ui-tcl-border: var(--jk-line-strong, #dfe1e3);
  --ui-tcl-strong: var(--jk-ink, #242a30);
  --ui-tcl-ink: var(--jk-ink, #242a30);
  --ui-tcl-text: var(--jk-sub, #61666a);
  --ui-tcl-muted: var(--jk-sub, #61666a);
  --ui-tcl-faint: var(--jk-sub, #61666a);
  --ui-tcl-icon: var(--jk-sub, #61666a);
  --ui-tcl-line: var(--jk-line, #ececed);
  --ui-tcl-wash: var(--jk-fill, #f6f6f7);
  --ui-tcl-wash-big: var(--jk-fill, #f6f6f7);
  /* The code panel: kept opaque so the fade of capped blocks can end on it */
  --ui-tcl-code: var(--jk-fill, #f6f6f7);
  --ui-tcl-ok: var(--jk-primary, #0abe3a);
  --ui-tcl-accent: var(--jk-primary-text, #0a7d17);
  --ui-tcl-mark: var(--jk-on-primary, #ffffff);
  --ui-tcl-red: var(--jk-red-text, #c8360a);
  --ui-tcl-red-bg: var(--jk-pink-tint, #fde8ee);
  --ui-tcl-red-line: var(--jk-line-strong, #dfe1e3);
  --ui-tcl-key: var(--jk-ink, #242a30);
  --ui-tcl-str: var(--jk-blue, #1a6cbd);
  --ui-tcl-num: var(--jk-warm-text, #8a5a00);
  --ui-tcl-lit: var(--jk-pink, #c22d52);
  --ui-tcl-shine: rgba(255, 255, 255, 0.82);
  --ui-tcl-shadow: var(--jk-shadow-control, 0 1px 2px rgb(0 0 0 / .04));
  --ui-tcl-focus: var(--jk-focus, #0a7d17);
  --ui-tcl-ease: var(--jk-ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-tcl-mono: ui-monospace, "SF Mono", Menlo, monospace;
  box-sizing: border-box;
  min-width: 0;
  color: var(--ui-tcl-ink);
  font-family: var(--jk-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  -webkit-font-smoothing: antialiased;
}
.ui-tcl *,
.ui-tcl-group * { box-sizing: border-box; }

.ui-tcl {
  position: relative;
  border: 1px solid var(--ui-tcl-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tcl-card);
}
.ui-tcl-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Header row: icon, name + summary, status, chevron – everything truncates before it overflows */
.ui-tcl .ui-tcl__head {
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--jk-radius-l, 12px);
  cursor: pointer;
  transition: background-color 160ms ease, border-radius 0ms linear 380ms;
}
.ui-tcl[data-open] .ui-tcl__head {
  border-radius: var(--jk-radius-l, 12px) var(--jk-radius-l, 12px) 0 0;
  transition: background-color 160ms ease;
}
.ui-tcl .ui-tcl__head:focus-visible,
.ui-tcl-group .ui-tcl-group__head:focus-visible,
.ui-tcl .ui-tcl__copy:focus-visible,
.ui-tcl .ui-tcl__more:focus-visible,
.ui-tcl .ui-tcl__retry:focus-visible {
  outline: 2px solid var(--ui-tcl-focus);
  outline-offset: 2px;
}
@media (hover: hover) {
  .ui-tcl .ui-tcl__head:hover { background: var(--ui-tcl-wash-big); }
  .ui-tcl .ui-tcl__head:hover .ui-tcl__chevron { stroke: var(--ui-tcl-ink); }
  .ui-tcl-group .ui-tcl-group__head:hover { background: var(--ui-tcl-wash); color: var(--ui-tcl-ink); }
  .ui-tcl .ui-tcl__copy:hover { background: var(--ui-tcl-wash-big); color: var(--ui-tcl-ink); }
  .ui-tcl .ui-tcl__more:hover { color: var(--ui-tcl-ink); }
  .ui-tcl .ui-tcl__retry:hover { background: var(--ui-tcl-wash-big); }
}

/* The tool's icon: a plain 16px glyph, no tile */
.ui-tcl__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--ui-tcl-icon);
}
.ui-tcl__icon > svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }

.ui-tcl__main {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.ui-tcl__name {
  flex: 0 1 auto;
  max-width: 55%;
  overflow: hidden;
  color: var(--ui-tcl-strong);
  font-family: var(--ui-tcl-mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-tcl__summary {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  color: var(--ui-tcl-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-tcl__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  color: var(--ui-tcl-muted);
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  animation: ui-tcl-in 360ms var(--ui-tcl-ease) backwards;
}
.ui-tcl[data-status="error"] .ui-tcl__status { color: var(--ui-tcl-red); font-weight: 500; }
.ui-tcl__status > svg { width: 14px; height: 14px; flex: none; fill: none; stroke-linecap: round; stroke-linejoin: round; }
.ui-tcl__spinner circle { stroke: var(--ui-tcl-line); stroke-width: 1.6; }
.ui-tcl__spinner path { stroke: var(--ui-tcl-accent); stroke-width: 1.6; }
.ui-tcl__spinner { animation: ui-tcl-spin 800ms linear infinite; }
/* Done: follows the kit primary/completed color */
.ui-tcl__ok { animation: ui-tcl-pop 460ms var(--jk-ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1)) both; }
.ui-tcl__ok circle { fill: var(--ui-tcl-ok); }
.ui-tcl__ok path { stroke: var(--ui-tcl-mark); stroke-width: 1.5; stroke-dasharray: 1; stroke-dashoffset: 1; animation: ui-tcl-draw 360ms var(--ui-tcl-ease) 160ms forwards; }
.ui-tcl__err circle { fill: var(--ui-tcl-red); }
.ui-tcl__err path { stroke: var(--ui-tcl-card); stroke-width: 1.6; stroke-linecap: round; }

.ui-tcl__chevron {
  flex: none;
  width: 12px;
  height: 12px;
  fill: none;
  stroke: var(--ui-tcl-icon);
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 360ms var(--ui-tcl-ease), stroke 160ms ease;
}
.ui-tcl[data-open] > .ui-tcl__head .ui-tcl__chevron,
.ui-tcl-group[data-open] > .ui-tcl-group__head .ui-tcl__chevron { transform: rotate(180deg); }

/* Body: grows from 0fr to 1fr, so the height animates without measuring */
.ui-tcl__body {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 380ms var(--ui-tcl-ease), opacity 240ms ease;
}
.ui-tcl[data-open] > .ui-tcl__body,
.ui-tcl-group[data-open] > .ui-tcl__body {
  grid-template-rows: 1fr;
  opacity: 1;
}
.ui-tcl__clip { min-height: 0; overflow: hidden; }
.ui-tcl__sections {
  display: grid;
  gap: 14px;
  padding: 12px 14px 14px;
  border-top: 0.5px solid var(--ui-tcl-line);
}

.ui-tcl__section { display: grid; gap: 6px; min-width: 0; }
.ui-tcl__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
}
/* Tiny uppercase labels: "ARGUMENTS", "RESULT" */
.ui-tcl__label {
  color: var(--ui-tcl-muted);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}
.ui-tcl__pending { margin: 0; color: var(--ui-tcl-muted); font-size: 12px; line-height: 16px; }

/* Copy: a small white icon button with the card's hairline */
.ui-tcl .ui-tcl__copy {
  all: unset;
  position: relative;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tcl-card);
  box-shadow: var(--ui-tcl-shadow);
  color: var(--ui-tcl-icon);
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-tcl .ui-tcl__copy svg {
  position: absolute;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: opacity 200ms ease, transform 320ms var(--ui-tcl-ease), filter 200ms ease;
}
.ui-tcl .ui-tcl__copy-icon rect { fill: currentColor; stroke: none; }
.ui-tcl .ui-tcl__copy-done { opacity: 0; transform: scale(0.6); filter: blur(2px); stroke-width: 1.7; }
.ui-tcl .ui-tcl__copy[data-copied] { color: var(--ui-tcl-accent); }
.ui-tcl .ui-tcl__copy[data-copied] .ui-tcl__copy-icon { opacity: 0; transform: scale(0.6); filter: blur(2px); }
.ui-tcl .ui-tcl__copy[data-copied] .ui-tcl__copy-done { opacity: 1; transform: none; filter: none; }

/* Code: a faint panel with a hairline frame; wraps instead of scrolling sideways, capped blocks fade out */
.ui-tcl__code {
  position: relative;
  margin: 0;
  padding: 10px 12px;
  overflow: hidden;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-tcl-code);
  box-shadow: inset 0 0 0 0.5px var(--ui-tcl-line);
  color: var(--ui-tcl-muted);
  font-family: var(--ui-tcl-mono);
  font-size: 12px;
  line-height: 20px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  tab-size: 2;
  transition: max-height 420ms var(--ui-tcl-ease);
}
.ui-tcl__code code { display: block; font: inherit; }
.ui-tcl__code::after {
  content: "";
  position: absolute;
  left: 1px;
  right: 1px;
  bottom: 1px;
  height: 56px;
  border-radius: 0 0 var(--jk-radius-s, 8px) var(--jk-radius-s, 8px);
  background: linear-gradient(to bottom, transparent, var(--ui-tcl-code));
  opacity: 0;
  transition: opacity 240ms ease;
  pointer-events: none;
}
.ui-tcl__code[data-capped]::after { opacity: 1; }
.ui-tcl__code[data-scroll] { overflow-y: auto; }
.ui-tcl__t-key { color: var(--ui-tcl-key); }
.ui-tcl__t-str { color: var(--ui-tcl-str); }
.ui-tcl__t-num { color: var(--ui-tcl-num); }
.ui-tcl__t-lit { color: var(--ui-tcl-lit); }

.ui-tcl .ui-tcl__more {
  all: unset;
  justify-self: start;
  padding: 2px 4px;
  margin-left: -4px;
  border-radius: var(--jk-radius-xs, 6px);
  color: var(--ui-tcl-text);
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: color 160ms ease;
}

/* Error: the message on a faint red panel and an optional white Retry button */
.ui-tcl__error {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 8px 8px 12px;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-tcl-red-bg);
  box-shadow: inset 0 0 0 0.5px var(--ui-tcl-red-line);
}
.ui-tcl__error > .ui-tcl__err { flex: none; align-self: flex-start; width: 16px; height: 16px; margin-top: 6px; }
.ui-tcl__error-text {
  flex: 1;
  min-width: 0;
  /* A stack trace stops at 10 lines and scrolls, so Retry and the arguments stay close */
  max-height: 200px;
  margin: 0;
  overflow-y: auto;
  white-space: pre-line;
  color: var(--ui-tcl-red);
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;
}
.ui-tcl .ui-tcl__retry {
  all: unset;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  height: 28px;
  padding: 0 10px 0 6px;
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tcl-card);
  box-shadow: var(--ui-tcl-shadow);
  color: var(--ui-tcl-strong);
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 160ms ease;
}
.ui-tcl .ui-tcl__retry svg { width: 16px; height: 16px; fill: none; stroke: var(--ui-tcl-icon); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.ui-tcl .ui-tcl__retry:active svg { transform: rotate(-60deg); transition: transform 200ms var(--ui-tcl-ease); }

/* Group: one quiet line with the tool icons stacked on small white tiles, the cards below */
.ui-tcl-group { display: grid; }
.ui-tcl-group .ui-tcl-group__head {
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  justify-self: start;
  max-width: 100%;
  min-height: 32px;
  margin-left: -6px;
  padding: 4px 10px 4px 6px;
  border-radius: var(--jk-radius-s, 8px);
  color: var(--ui-tcl-ink);
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-tcl-group__stack { display: flex; align-items: center; gap: 4px; flex: none; padding: 1px; }
.ui-tcl-group__stack .ui-tcl__icon {
  width: 24px;
  height: 24px;
  border: 1px solid var(--ui-tcl-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tcl-card);
  animation: ui-tcl-pop 420ms var(--ui-tcl-ease) both;
}
.ui-tcl-group__stack .ui-tcl__icon > svg { width: 13px; height: 13px; stroke-width: 1.6; }
.ui-tcl-group__title {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
  animation: ui-tcl-in 360ms var(--ui-tcl-ease) backwards;
}
.ui-tcl-group__label {
  position: relative;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: inherit;
  font-weight: 500;
}
.ui-tcl-group__label.ui-tcl__shine { color: var(--ui-tcl-muted); }
.ui-tcl-group__failed { flex: none; color: var(--ui-tcl-red); }
.ui-tcl-group__time { flex: none; color: var(--ui-tcl-faint); font-variant-numeric: tabular-nums; }
.ui-tcl-group__list { display: grid; gap: 8px; padding: 6px 4px 4px; }
.ui-tcl-group > .ui-tcl__body > .ui-tcl__clip { margin-inline: -4px; }

/* A soft light sweeping over "Using tools…" */
.ui-tcl__shine::after {
  content: attr(data-text);
  content: attr(data-text) / "";
  position: absolute;
  inset: 0;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, transparent 38%, var(--ui-tcl-shine) 50%, transparent 62%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  animation: ui-tcl-sweep 1.8s linear infinite;
  pointer-events: none;
}

@keyframes ui-tcl-in {
  from { opacity: 0; transform: translateY(3px); filter: blur(2px); }
  to { opacity: 1; transform: none; filter: none; }
}
@keyframes ui-tcl-pop {
  from { opacity: 0; transform: scale(0.6); }
  to { opacity: 1; transform: none; }
}
@keyframes ui-tcl-spin { to { transform: rotate(360deg); } }
@keyframes ui-tcl-draw { to { stroke-dashoffset: 0; } }
@keyframes ui-tcl-sweep {
  from { background-position: 100% 0; }
  to { background-position: 0% 0; }
}

/* Touch screens: bigger tap targets */
@media (pointer: coarse) {
  .ui-tcl .ui-tcl__head { min-height: 52px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-tcl *,
  .ui-tcl-group *,
  .ui-tcl *::after,
  .ui-tcl-group *::after {
    animation-duration: 1ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
  }
  .ui-tcl__shine::after { display: none; }
  .ui-tcl__ok path { stroke-dashoffset: 0; }
}

/* Dark mode: follows .dark, data-theme="dark" or the kit's data-jk-scheme="dark" on any ancestor */
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tcl,
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tcl-group {
  --ui-tcl-card: var(--jk-surface, #1b1c1f);
  --ui-tcl-border: var(--jk-line-strong, #393c40);
  --ui-tcl-strong: var(--jk-ink, #fafafa);
  --ui-tcl-ink: var(--jk-ink, #fafafa);
  --ui-tcl-text: var(--jk-sub, #a1a1aa);
  --ui-tcl-muted: var(--jk-sub, #a1a1aa);
  --ui-tcl-faint: var(--jk-sub, #a1a1aa);
  --ui-tcl-icon: var(--jk-sub, #a1a1aa);
  --ui-tcl-line: var(--jk-line, #2e2f33);
  --ui-tcl-wash: var(--jk-fill, #242528);
  --ui-tcl-wash-big: var(--jk-fill, #242528);
  --ui-tcl-code: var(--jk-fill, #242528);
  --ui-tcl-ok: var(--jk-primary, #0abe3a);
  --ui-tcl-accent: var(--jk-primary-text, #64c563);
  --ui-tcl-red: var(--jk-red-text, #ff6c47);
  --ui-tcl-red-bg: var(--jk-pink-tint, #3b2c30);
  --ui-tcl-red-line: var(--jk-line-strong, #393c40);
  --ui-tcl-key: var(--jk-ink, #fafafa);
  --ui-tcl-str: var(--jk-blue, #5eabff);
  --ui-tcl-num: var(--jk-warm-text, #d6a25b);
  --ui-tcl-lit: var(--jk-pink, #ff6985);
  --ui-tcl-shine: #ffffff;
  --ui-tcl-shadow: var(--jk-shadow-control, 0 1px 2px rgb(0 0 0 / .3));
  --ui-tcl-focus: var(--jk-focus, #64c563);
}
`;
