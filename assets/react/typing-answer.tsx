"use client";

import { useEffect, useMemo, useRef, useState, Fragment, type ReactNode, type SVGProps } from "react";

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
const Copy = (props: IconProps) => <Icon {...props}><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const RefreshCw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></Icon>;
const Square = (props: IconProps) => <Icon {...props}><rect width="18" height="18" x="3" y="3" rx="2" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ResponseStatus = "streaming" | "stopped" | "failed" | "done";

export interface ResponseSteer {
  id: string;
  text: string;
  kind: "steer" | "queued";
}

export interface ResponseBend {
  /** Character offset in `text` where the steer bent the answer. */
  at: number;
  text?: string;
}

export interface ResponseAgent {
  id: string;
  name: string;
  color?: string;
}

export interface TypingAnswerProps {
  /** The answer so far — keep appending while it streams. A trailing half word waits until it is whole; ``` fences become code blocks; headings, **bold** and `code` are styled. */
  text: string;
  status: ResponseStatus;
  /** What went wrong, in one sentence — shown when failed. */
  error?: string;
  /** Chips above the answer; the first queued one reads Next; more than three fold behind "+ n more". */
  steer?: ResponseSteer[];
  /** Character offsets where a steer bent the answer — a quiet divider there. */
  bends?: ResponseBend[];
  /** Who answers — the pixel mark is drawn from the id. */
  agent?: ResponseAgent;
  /** Time and tokens in the done footer. */
  meta?: { tokens?: number; ms?: number };
  onStop?: () => void;
  onContinue?: () => void;
  onRetry?: () => void;
  /** Called once the stopped answer has faded out. */
  onDismiss?: () => void;
  onRemoveSteer?: (id: string) => void;
  /** Copy in the done footer — the text is also put on the clipboard. */
  onCopy?: (text: string) => void;
  /** Regenerate in the done footer — the button shows only with it. */
  onRegenerate?: () => void;
  /** Esc stops a streaming answer, unless focus is in a text field. */
  escToStop?: boolean;
  labels?: Partial<TypingAnswerLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type TypingAnswerLabels = {
  steer: string;
  next: string;
  steered: string;
  remove: (note: string) => string;
  more: (n: number) => string;
  streaming: string;
  stopped: string;
  failed: string;
  time: (ms: number) => string;
  tokens: (n: number) => string;
  stop: string;
  resume: string;
  dismiss: string;
  retry: string;
  copy: string;
  copied: string;
  copyFailed: string;
  regenerate: string;
};

const LABELS: TypingAnswerLabels = {
  steer: "steer",
  next: "next",
  steered: "steered",
  remove: (note) => `Remove: ${note}`,
  more: (n) => `+ ${n} more`,
  streaming: "Writing…",
  stopped: "Stopped",
  failed: "The answer stopped with an error.",
  time: (ms) => `${(ms / 1000).toFixed(1)}s`,
  tokens: (n) => `${n.toLocaleString("en")} tokens`,
  stop: "Stop",
  resume: "Continue",
  dismiss: "Dismiss answer",
  retry: "Retry",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Could not copy",
  regenerate: "Regenerate",
};

const RST_DEFAULT_AGENT: ResponseAgent = { id: "assistant", name: "Assistant" };

function rspHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rspPixelRows(seed: string): boolean[] {
  let h = rspHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

const RST_CSS = `
.ui-rst, .ui-rst * { box-sizing: border-box; }
:where(.ui-rst :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rst {
  width: 100%;
  --ui-rst-surface: var(--jk-surface, #ffffff);
  --ui-rst-soft: var(--jk-fill, #f4f4f5);
  --ui-rst-border: var(--jk-line-strong, #e4e4e7);
  --ui-rst-ink: var(--jk-ink, #18181b);
  --ui-rst-muted: var(--jk-sub, #71717a);
  --ui-rst-focus: var(--jk-focus, #2563eb);
  --ui-rst-primary: var(--jk-primary, #18181b);
  --ui-rst-on-primary: var(--jk-on-primary, #ffffff);
  --ui-rst-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rst {
  --ui-rst-surface: var(--jk-surface, #18181b);
  --ui-rst-soft: var(--jk-fill, #27272a);
  --ui-rst-border: var(--jk-line-strong, #3f3f46);
  --ui-rst-ink: var(--jk-ink, #fafafa);
  --ui-rst-muted: var(--jk-sub, #a1a1aa);
  --ui-rst-focus: var(--jk-focus, #60a5fa);
  --ui-rst-primary: var(--jk-primary, #fafafa);
  --ui-rst-on-primary: var(--jk-on-primary, #18181b);
  --ui-rst-red: var(--jk-red-text, #f87171);
}
.ui-rst {
  --ui-rst-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rst-ink); font-size: var(--jk-text-small, 12.5px);
  max-width: 680px;
}
.ui-rst__steers { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 7px; }
.ui-rst__chip {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
  padding: 3px 6px 3px 7px; border-radius: var(--jk-radius-pill, 999px); font-size: var(--jk-text-caption, 11px);
  border: 1px solid var(--ui-rst-border); background: var(--ui-rst-surface);
  color: var(--ui-rst-muted);
}
.ui-rst__chip--steer { border-color: color-mix(in srgb, var(--ui-rst-primary) 45%, var(--ui-rst-border)); }
.ui-rst__chip--next { color: var(--ui-rst-ink); }
.ui-rst__chiptag {
  display: inline-flex; align-items: center; gap: 3px; flex: none;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;
  color: var(--ui-rst-focus);
}
.ui-rst__chiptext { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rst .ui-rst__chipx {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 15px; height: 15px; border-radius: 50%; border: none; background: none;
  cursor: pointer; color: var(--ui-rst-muted);
}
.ui-rst .ui-rst__chipx:hover { background: var(--ui-rst-soft); color: var(--ui-rst-ink); }
.ui-rst .ui-rst__moresteer {
  padding: 3px 7px; border-radius: var(--jk-radius-pill, 999px); border: 1px dashed var(--ui-rst-border);
  background: none; cursor: pointer; font-size: var(--jk-text-caption, 11px); color: var(--ui-rst-muted);
}
.ui-rst .ui-rst__moresteer:hover { color: var(--ui-rst-ink); }
.ui-rst__card {
  border: 1px solid var(--ui-rst-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rst-surface); overflow: hidden;
  transition: opacity 0.4s ease;
}
.ui-rst__card--fade { opacity: 0; }
.ui-rst__body { padding: 8px 12px; line-height: 1.6; }
.ui-rst__body p { margin: 0 0 8px; white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-rst__heading { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-rst__inline { padding: 1px 4px; border-radius: 4px; background: var(--ui-rst-soft); font-family: var(--ui-rst-mono); font-size: 0.9em; }
.ui-rst__body p:last-child { margin-bottom: 0; }
.ui-rst__code {
  margin: 8px 0; padding: 6px 9px; border-radius: var(--jk-radius-s, 8px); background: var(--ui-rst-soft);
  font-family: var(--ui-rst-mono); font-size: var(--jk-text-caption, 11px); line-height: 1.5;
  overflow-x: auto; white-space: pre;
}
.ui-rst__bend {
  display: flex; align-items: center; gap: 6px; margin: 9px 0;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-rst-muted);
}
.ui-rst__bendline { flex: 1; border-top: 1px dashed color-mix(in srgb, var(--ui-rst-muted) 40%, transparent); }
.ui-rst__caret {
  display: inline-block; width: 7px; height: 14px; margin-left: 2px; vertical-align: -2px;
  border-radius: 1.5px; background: var(--ui-rst-primary); animation: rstblink 1s steps(2) infinite;
}
@keyframes rstblink { 50% { opacity: 0; } }
.ui-rst__foot {
  display: flex; align-items: center; gap: 6px; padding: 6px 12px;
  border-top: 1px solid var(--ui-rst-border); font-size: var(--jk-text-caption, 11px);
}
.ui-rst__mark { display: grid; grid-template-columns: repeat(5, 3px); gap: 1px; flex: none; }
.ui-rst__px { width: 3px; height: 3px; }
.ui-rst__who { display: inline-flex; align-items: center; gap: 5px; font-weight: 650; }
.ui-rst__stat { color: var(--ui-rst-muted); font-size: var(--jk-text-caption, 11px); }
.ui-rst__err { color: var(--ui-rst-red); font-size: var(--jk-text-caption, 11px); }
.ui-rst__footacts { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; }
.ui-rst .ui-rst__btn {
  display: inline-flex; align-items: center; gap: 4px; min-height: 24px; padding: 0 8px;
  border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rst-border); background: none;
  cursor: pointer; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-rst-ink);
}
.ui-rst .ui-rst__btn:hover { background: var(--ui-rst-soft); }
.ui-rst .ui-rst__btn:focus-visible { outline: 2px solid var(--ui-rst-focus); outline-offset: 1px; }
.ui-rst .ui-rst__btn--primary {
  background: var(--ui-rst-primary); border-color: var(--ui-rst-primary); color: var(--ui-rst-on-primary);
}
.ui-rst .ui-rst__btn--primary:hover { background: var(--ui-rst-primary); opacity: 0.88; }
.ui-rst .ui-rst__btn--ghost { border-color: transparent; color: var(--ui-rst-muted); }
.ui-rst .ui-rst__btn--ghost:hover { color: var(--ui-rst-ink); }
.ui-rst__meta { display: inline-flex; gap: 7px; color: var(--ui-rst-muted); font-size: var(--jk-text-caption, 11px); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) {
  .ui-rst__caret { animation: none; }
  .ui-rst__card { transition: none; }
}
`;

function rspTrimHalf(s: string): string {
  return s.replace(/(?<!\S)\S{1,20}$/, "");
}

function rspProse(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|`[^`\n]+`)/).map((part, i) =>
    i % 2 === 0 ? part : part[0] === "`" ? <code key={i} className="ui-rst__inline">{part.slice(1, -1)}</code> : <strong key={i}>{part.slice(2, -2)}</strong>,
  );
}

function rspBlocks(s: string, keyBase: string): ReactNode[] {
  return s.split(/\n{2,}|\n(?=#{1,4} )|(?<=^#{1,4} .*)\n/m).filter((block) => block.trim()).map((block, i) => {
    const heading = /^\s*#{1,4} +(.*)$/.exec(block);
    return heading
      ? <p key={`${keyBase}-${i}`} className="ui-rst__heading">{rspProse(heading[1])}</p>
      : <p key={`${keyBase}-${i}`}>{rspProse(block.trim())}</p>;
  });
}

function rspInline(s: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /```(\w*)\n?([\s\S]*?)(?:```|$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s)) != null) {
    if (m.index > last) out.push(...rspBlocks(s.slice(last, m.index), `${keyBase}-t${k}`));
    out.push(<pre key={`${keyBase}-c${k}`} className="ui-rst__code">{m[2]}</pre>);
    last = m.index + m[0].length;
    k += 1;
  }
  if (last < s.length) out.push(...rspBlocks(s.slice(last), `${keyBase}-t${k}`));
  return out;
}

export function TypingAnswer({
  text, status, error, steer, bends, agent = RST_DEFAULT_AGENT, meta,
  onStop, onContinue, onRetry, onDismiss, onRemoveSteer, onCopy, onRegenerate,
  escToStop = true, labels, className,
}: TypingAnswerProps) {
  const words = { ...LABELS, ...labels };
  const [steersOpen, setSteersOpen] = useState(false);
  const [fading, setFading] = useState(false);

  const streaming = status === "streaming";
  const markColor = agent.color ?? "var(--ui-rst-focus)";
  const rows = useMemo(() => rspPixelRows(agent.id), [agent.id]);

  useEffect(() => {
    if (!streaming || !escToStop || !onStop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      const el = document.activeElement;
      const tag = el instanceof HTMLElement ? el.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || (el instanceof HTMLElement && el.isContentEditable)) return;
      e.preventDefault();
      onStop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [streaming, escToStop, onStop]);

  const steerList = steer ?? [];
  const firstQueued = steerList.findIndex((s) => s.kind === "queued");
  const visibleSteers = steersOpen ? steerList : steerList.slice(0, 3);
  const hiddenSteers = steerList.length - visibleSteers.length;

  const segs = useMemo(() => {
    const list = (bends ?? []).filter((b) => b.at <= text.length).sort((a, b) => a.at - b.at);
    const out: { text: string; bend?: ResponseBend }[] = [];
    let start = 0;
    list.forEach((b) => {
      const at = b.at + /^\S*\s?/.exec(/\S$/.test(text.slice(0, b.at)) ? text.slice(b.at) : "")![0].length;
      out.push({ text: text.slice(start, at), bend: b });
      start = at;
    });
    out.push({ text: text.slice(start) });
    return out;
  }, [text, bends]);

  // The same card may show the next answer, so a faded one comes back with it.
  useEffect(() => setFading(false), [status, text]);
  const fadeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(fadeTimer.current), [status, text]);

  const dismiss = () => {
    setFading(true);
    fadeTimer.current = window.setTimeout(() => onDismiss?.(), 420);
  };

  const [copied, setCopied] = useState<boolean | null>(null);
  useEffect(() => {
    if (copied === null) return;
    const timer = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const copy = () => {
    Promise.resolve()
      .then(() => writeClipboard(text))
      .then(() => setCopied(true), () => setCopied(false));
    onCopy?.(text);
  };

  const body = segs.map((seg, i) => {
    const isLast = i === segs.length - 1;
    const raw = isLast && streaming ? rspTrimHalf(seg.text) : seg.text;
    return (
      <Fragment key={i}>
        {rspInline(raw, `s${i}`)}
        {seg.bend && (
          <span className="ui-rst__bend">
            <span className="ui-rst__bendline" />
            {seg.bend.text ?? words.steered}
            <span className="ui-rst__bendline" />
          </span>
        )}
      </Fragment>
    );
  });

  return (
    <div className={cn("ui-rst", className)}>
      <style href="ui-rst" precedence="default">{RST_CSS}</style>
      {steerList.length > 0 && (
        <div className="ui-rst__steers">
          {visibleSteers.map((s, i) => (
            <span key={s.id} className={cn(
              "ui-rst__chip",
              s.kind === "steer" && "ui-rst__chip--steer",
              s.kind === "queued" && i === firstQueued && "ui-rst__chip--next",
            )}>
              {s.kind === "steer" && <span className="ui-rst__chiptag">{words.steer}</span>}
              {s.kind === "queued" && i === firstQueued && <span className="ui-rst__chiptag">{words.next}</span>}
              <span className="ui-rst__chiptext">{s.text}</span>
              {onRemoveSteer && (
                <button type="button" className="ui-rst__chipx"
                  aria-label={words.remove(s.text)}
                  onClick={() => onRemoveSteer(s.id)}>
                  <X size={10} aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
          {hiddenSteers > 0 && (
            <button type="button" className="ui-rst__moresteer"
              onClick={() => setSteersOpen(true)}>
              {words.more(hiddenSteers)}
            </button>
          )}
        </div>
      )}
      <div className={cn("ui-rst__card", fading && "ui-rst__card--fade")}>
        <div className="ui-rst__body">
          {body}
          {streaming && <span className="ui-rst__caret" aria-hidden="true" />}
        </div>
        <div className="ui-rst__foot">
          <span className="ui-rst__who">
            <span className="ui-rst__mark" aria-hidden="true">
              {rows.map((on, i) => (
                <span key={i} className="ui-rst__px"
                  style={{ background: on ? markColor : `color-mix(in srgb, ${markColor} 16%, transparent)` }} />
              ))}
            </span>
            {agent.name}
          </span>
          {status === "streaming" && <span className="ui-rst__stat">{words.streaming}</span>}
          {status === "stopped" && <span className="ui-rst__stat">{words.stopped}</span>}
          {status === "failed" && <span className="ui-rst__err">{error ?? words.failed}</span>}
          {status === "done" && (
            <span className="ui-rst__meta">
              {meta?.ms != null && <span>{words.time(meta.ms)}</span>}
              {meta?.tokens != null && <span>{words.tokens(meta.tokens)}</span>}
            </span>
          )}
          <span className="ui-rst__footacts">
            {status === "streaming" && onStop && (
              <button type="button" className="ui-rst__btn" onClick={onStop}>
                <Square size={10} aria-hidden="true" /> {words.stop}
              </button>
            )}
            {status === "stopped" && (
              <>
                {onContinue && (
                  <button type="button" className="ui-rst__btn ui-rst__btn--primary" onClick={onContinue}>
                    <Play size={10} aria-hidden="true" /> {words.resume}
                  </button>
                )}
                {onDismiss && (
                  <button type="button" className="ui-rst__btn ui-rst__btn--ghost"
                    aria-label={words.dismiss} onClick={dismiss}>
                    <X size={12} aria-hidden="true" />
                  </button>
                )}
              </>
            )}
            {status === "failed" && onRetry && (
              <button type="button" className="ui-rst__btn ui-rst__btn--primary" onClick={onRetry}>
                <RefreshCw size={10} aria-hidden="true" /> {words.retry}
              </button>
            )}
            {status === "done" && (
              <>
                {onCopy && (
                  <button type="button" className="ui-rst__btn" onClick={copy}>
                    <Copy size={10} aria-hidden="true" /> {copied === null ? words.copy : copied ? words.copied : words.copyFailed}
                  </button>
                )}
                {onRegenerate && (
                  <button type="button" className="ui-rst__btn" onClick={onRegenerate}>
                    <RefreshCw size={10} aria-hidden="true" /> {words.regenerate}
                  </button>
                )}
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
