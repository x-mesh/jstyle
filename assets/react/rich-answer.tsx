"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type SVGProps } from "react";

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
const ArrowRight = (props: IconProps) => <Icon {...props}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Copy = (props: IconProps) => <Icon {...props}><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></Icon>;
const ExternalLink = (props: IconProps) => <Icon {...props}><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></Icon>;
const Globe = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Icon>;
const RefreshCw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></Icon>;
const Square = (props: IconProps) => <Icon {...props}><rect width="18" height="18" x="3" y="3" rx="2" /></Icon>;
const ThumbsDown = (props: IconProps) => <Icon {...props}><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88" /><path d="M17 14V2" /></Icon>;
const ThumbsUp = (props: IconProps) => <Icon {...props}><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88" /><path d="M7 10v12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const AIA_CSS = `
.ui-aia, .ui-aia * { box-sizing: border-box; }
:where(.ui-aia :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aia {
  width: 100%;
  --ui-aia-surface: var(--jk-surface, #ffffff);
  --ui-aia-soft: var(--jk-fill, #f4f4f5);
  --ui-aia-border: var(--jk-line-strong, #e4e4e7);
  --ui-aia-ink: var(--jk-ink, #18181b);
  --ui-aia-muted: var(--jk-sub, #71717a);
  --ui-aia-focus: var(--jk-focus, #2563eb);
  --ui-aia-primary: var(--jk-primary, #18181b);
  --ui-aia-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aia {
  --ui-aia-surface: var(--jk-surface, #18181b);
  --ui-aia-soft: var(--jk-fill, #27272a);
  --ui-aia-border: var(--jk-line-strong, #3f3f46);
  --ui-aia-ink: var(--jk-ink, #fafafa);
  --ui-aia-muted: var(--jk-sub, #a1a1aa);
  --ui-aia-focus: var(--jk-focus, #60a5fa);
  --ui-aia-primary: var(--jk-primary, #fafafa);
  --ui-aia-on-primary: var(--jk-on-primary, #18181b);
}
.ui-aia {
  color: var(--ui-aia-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px); line-height: 1.55; display: flex; flex-direction: column; gap: 8px; }
.ui-aia--framed { border: 1px solid var(--ui-aia-border); border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-aia-surface); padding: 14px 22px; box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-aia-ink) 5%, transparent); }
.ui-aia__answer { position: relative; }
.ui-aia .ui-aia__p { margin: 0 0 8px; }
.ui-aia .ui-aia__p:last-child { margin-bottom: 0; }
.ui-aia .ui-aia__list { margin: 0 0 8px; padding-left: 20px; display: flex; flex-direction: column; gap: 4px; }
.ui-aia .ui-aia__list:last-child { margin-bottom: 0; }
.ui-aia__caret { display: inline-block; width: 7px; height: 15px; margin-left: 2px; vertical-align: text-bottom;
  border-radius: 2px; background: var(--ui-aia-primary); }
.ui-aia__caret--idle { animation: ui-aia-blink 1.1s steps(2, start) infinite; }
@keyframes ui-aia-blink { 50% { opacity: 0; } }
.ui-aia__toolbar { display: flex; align-items: center; gap: 4px; margin-top: 2px; }
.ui-aia__spacer { flex: 1; }
.ui-aia .ui-aia__tool { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border: 0;
  border-radius: var(--jk-radius-s, 8px); background: transparent; color: var(--ui-aia-muted); font: inherit; font-size: var(--jk-text-small, 12.5px);
  font-weight: 550; cursor: pointer; }
.ui-aia .ui-aia__tool:hover { background: var(--ui-aia-soft); color: var(--ui-aia-ink); }
.ui-aia .ui-aia__tool:focus-visible { outline: 2px solid var(--ui-aia-focus); outline-offset: 1px; }
.ui-aia .ui-aia__tool--icon { padding: 4px 6px; }
.ui-aia .ui-aia__tool--on { color: var(--ui-aia-focus); background: color-mix(in srgb, var(--ui-aia-primary) 12%, transparent); }
.ui-aia__tool-icon { width: 14px; height: 14px; }
.ui-aia__reasons { display: flex; flex-wrap: wrap; gap: 5px; animation: ui-aia-in 180ms ease; }
@keyframes ui-aia-in { from { opacity: 0; transform: translateY(-3px); } }
.ui-aia .ui-aia__reason { display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border: 1px solid var(--ui-aia-border);
  border-radius: var(--jk-radius-pill, 999px); background: var(--ui-aia-surface); color: var(--ui-aia-ink); font: inherit; font-size: var(--jk-text-caption, 11px);
  font-weight: 500; cursor: pointer; }
.ui-aia .ui-aia__reason:hover { background: var(--ui-aia-soft); }
.ui-aia .ui-aia__reason:focus-visible { outline: 2px solid var(--ui-aia-focus); outline-offset: 1px; }
.ui-aia .ui-aia__reason--on { border-color: var(--ui-aia-primary); color: var(--ui-aia-focus);
  background: color-mix(in srgb, var(--ui-aia-primary) 10%, transparent); }
.ui-aia__reason-check { width: 12px; height: 12px; }
.ui-aia__sources { display: flex; flex-direction: column; gap: 6px; }
.ui-aia__sources-title { margin: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 600; text-transform: uppercase;
  letter-spacing: 0.04em; color: var(--ui-aia-muted); }
.ui-aia__grid { margin: 0; padding: 0 0; list-style: none; display: grid; gap: 6px;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
.ui-aia .ui-aia__card { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 7px 10px;
  border: 1px solid var(--ui-aia-border); border-radius: var(--jk-radius, 10px); background: var(--ui-aia-surface);
  color: var(--ui-aia-ink); text-decoration: none; }
.ui-aia a.ui-aia__card:hover { border-color: color-mix(in srgb, var(--ui-aia-primary) 45%, var(--ui-aia-border));
  background: var(--ui-aia-soft); }
.ui-aia a.ui-aia__card:focus-visible { outline: 2px solid var(--ui-aia-focus); outline-offset: 1px; }
.ui-aia__card-top { display: flex; align-items: center; gap: 5px; }
.ui-aia__card-index { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px;
  padding: 0 3px; border-radius: var(--jk-radius-pill, 999px); background: color-mix(in srgb, var(--ui-aia-primary) 14%, transparent);
  color: var(--ui-aia-focus); font-size: var(--jk-text-caption, 11px); font-weight: 650; }
.ui-aia__card-globe { width: 13px; height: 13px; color: var(--ui-aia-muted); }
.ui-aia__card-name { font-size: var(--jk-text-small, 12.5px); font-weight: 600; color: var(--ui-aia-muted); }
.ui-aia__card-ext { width: 12px; height: 12px; margin-left: auto; color: var(--ui-aia-muted);
  opacity: 0; transition: opacity 140ms ease; }
.ui-aia__card:hover .ui-aia__card-ext { opacity: 1; }
.ui-aia__card-title { font-weight: 550; font-size: var(--jk-text-small, 12.5px); }
.ui-aia__card-snip { color: var(--ui-aia-muted); font-size: var(--jk-text-caption, 11px); display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ui-aia__follow { display: flex; flex-direction: column; gap: 5px; }
.ui-aia__follow-title { margin: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 600; text-transform: uppercase;
  letter-spacing: 0.04em; color: var(--ui-aia-muted); }
.ui-aia__follow-list { display: flex; flex-direction: column; gap: 5px; }
.ui-aia .ui-aia__follow-btn { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid var(--ui-aia-border);
  border-radius: var(--jk-radius-s, 8px); background: var(--ui-aia-surface); color: var(--ui-aia-ink); font: inherit; font-size: var(--jk-text-small, 12.5px);
  text-align: left; cursor: pointer; }
.ui-aia .ui-aia__follow-btn:hover { background: var(--ui-aia-soft); border-color: color-mix(in srgb, var(--ui-aia-primary) 45%, var(--ui-aia-border)); }
.ui-aia .ui-aia__follow-btn:focus-visible { outline: 2px solid var(--ui-aia-focus); outline-offset: 1px; }
.ui-aia__follow-arrow { width: 14px; height: 14px; margin-left: auto; flex-shrink: 0; color: var(--ui-aia-muted);
  transition: transform 140ms ease; }
.ui-aia .ui-aia__follow-btn:hover .ui-aia__follow-arrow { transform: translateX(2px); color: var(--ui-aia-focus); }
.ui-aia__cite-wrap { position: relative; display: inline-block; }
.ui-aia .ui-aia__cite { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px;
  padding: 0 3px; margin: 0 2px; border: 0; border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-aia-primary) 14%, transparent); color: var(--ui-aia-focus);
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 650; line-height: 1; vertical-align: 2px; cursor: pointer; }
.ui-aia .ui-aia__cite:hover, .ui-aia .ui-aia__cite:focus-visible { background: color-mix(in srgb, var(--ui-aia-focus) 26%, transparent);
  outline: none; }
.ui-aia__pop { position: absolute; bottom: calc(100% + 8px); left: 50%; translate: -50% 0; z-index: 20;
  display: flex; flex-direction: column; gap: 3px; width: 260px; padding: 7px 10px; border: 1px solid var(--ui-aia-border);
  border-radius: var(--jk-radius, 10px); background: var(--ui-aia-surface); box-shadow: 0 8px 24px color-mix(in srgb, var(--ui-aia-ink) 14%, transparent);
  animation: ui-aia-in 140ms ease; }
.ui-aia__pop-name { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-aia__pop-name svg { width: 13px; height: 13px; color: var(--ui-aia-muted); }
.ui-aia__pop-title { font-size: var(--jk-text-small, 12.5px); font-weight: 550; }
.ui-aia__pop-snip { color: var(--ui-aia-muted); font-size: var(--jk-text-caption, 11px); display: -webkit-box;
  -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
@media (prefers-reduced-motion: reduce) {
  .ui-aia__caret--idle, .ui-aia__reasons, .ui-aia__pop { animation: none; }
  .ui-aia__follow-arrow, .ui-aia__card-ext { transition: none; }
}
`;

/*
 * AI Answer – a single self-contained file.
 * A streamed answer with source cards below it: [1] citation chips preview their source on hover,
 * **bold** and "- " lines parse, and the text reveals at `speed` words per second with a caret that
 * keeps blinking while `streaming` holds more text back. The toolbar carries copy (plain text plus a
 * numbered source list), regenerate, stop, and thumbs feedback with a reason picker after a thumbs
 * down. `framed` puts the answer on its own card; off, it blends into the thread it sits in.
 */

export type AnswerSource = {
  /** Page title shown on the card */
  title: string;
  /** Short label shown on the citation chip */
  name: string;
  href?: string;
  icon?: ReactNode;
  snippet?: string;
};

export type AnswerFeedback = "up" | "down";

export type RichAnswerProps = {
  /** Shown as the title above the sources */
  question?: string;
  sources?: AnswerSource[];
  /** Blank lines make paragraphs, "- " lines a list, **bold**, [1] or [1,2] cite sources (1-based); may grow while streaming – a different text starts over */
  answer: string;
  /** More text is still coming – keeps the caret going once the reveal has caught up */
  streaming?: boolean;
  /** Stream the text in; false shows it at once – defaults to true */
  animate?: boolean;
  /** Words per second while streaming in – defaults to 38 */
  speed?: number;
  /** Related questions shown below the finished answer */
  followUps?: string[];
  /** A follow-up was clicked */
  onFollowUp?: (question: string) => void;
  /** Regenerate was clicked – the answer streams in again; pass a new answer to replace it */
  onRegenerate?: () => void;
  /** Stop was clicked while writing – cancel your request here */
  onStop?: () => void;
  /** Thumbs up, thumbs down and then the reason that was picked, or null when the thumb is taken back */
  onFeedback?: (value: AnswerFeedback | null, reason?: string) => void;
  /** Called with the copied text: the answer without markup plus a numbered source list */
  onCopy?: (text: string) => void;
  /** Puts the answer on its own white card in a gray tray */
  framed?: boolean;
  labels?: Partial<RichAnswerLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type RichAnswerLabels = {
  copy: string;
  copied: string;
  copyFailed: string;
  regenerate: string;
  stop: string;
  helpful: string;
  notHelpful: string;
  wrong: string;
  reasons: string[];
  related: string;
  sources: string;
  source: (n: number, name?: string) => string;
};

const LABELS: RichAnswerLabels = {
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Could not copy",
  regenerate: "Regenerate",
  stop: "Stop",
  helpful: "Helpful",
  notHelpful: "Not helpful",
  wrong: "What was wrong?",
  reasons: ["Not accurate", "Wrong source", "Too long", "Out of date"],
  related: "Related questions",
  sources: "Sources",
  source: (n, name?) => (name ? `Source ${n}: ${name}` : `Source ${n}`),
};

type Inline =
  | { kind: "text"; value: string }
  | { kind: "bold"; value: string }
  | { kind: "cite"; index: number };
type Block = { kind: "p"; inline: Inline[] } | { kind: "list"; items: Inline[][] };

const INLINE_RE = /\*\*([\s\S]+?)\*\*|\[(\d+(?:\s*,\s*\d+)*)\]/g;

function parseInline(line: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of line.matchAll(INLINE_RE)) {
    const at = match.index ?? 0;
    if (at > last) out.push({ kind: "text", value: line.slice(last, at) });
    if (match[1] !== undefined) {
      out.push({ kind: "bold", value: match[1] });
    } else {
      for (const part of match[2].split(",")) out.push({ kind: "cite", index: Number(part.trim()) - 1 });
    }
    last = at + match[0].length;
  }
  if (last < line.length) out.push({ kind: "text", value: line.slice(last) });
  return out;
}

function parseAnswer(answer: string): Block[] {
  const blocks: Block[] = [];
  for (const para of answer.split(/\n\s*\n/)) {
    const lines = para.split("\n").filter((line) => line.trim().length > 0);
    if (lines.length > 0 && lines.every((line) => line.startsWith("- "))) {
      blocks.push({ kind: "list", items: lines.map((line) => parseInline(line.slice(2))) });
    } else {
      for (const line of lines) blocks.push({ kind: "p", inline: parseInline(line) });
    }
  }
  return blocks;
}

/** Copy payload: the answer without markup, plus a numbered source list */
function answerToText(answer: string, sources: AnswerSource[], heading: string): string {
  const plain = answer
    .replace(/\*\*/g, "")
    .split("\n")
    .map((line) => (line.startsWith("- ") ? `• ${line.slice(2)}` : line))
    .join("\n");
  if (sources.length === 0) return plain;
  const list = sources.map((source, i) => `${i + 1}. ${source.name} – ${source.title}`).join("\n");
  return `${plain}\n\n${heading}:\n${list}`;
}

/** Holds back a bold or citation mark that is only half revealed */
function wholeMarks(text: string) {
  const cut = text.replace(/\[[\d,\s]*$/, "").replace(/\*$/, (star, at: number, all: string) => (all[at - 1] === "*" ? star : ""));
  return cut.split("**").length % 2 ? cut : cut.replace(/\*\*(?![\s\S]*\*\*)/, "");
}

/** Keeps a preview inside the window when its citation sits near an edge */
function keepInView(pop: HTMLElement | null) {
  if (!pop) return;
  const box = pop.getBoundingClientRect();
  const shift = box.left < 8 ? 8 - box.left : Math.min(0, document.documentElement.clientWidth - 8 - box.right);
  pop.style.marginLeft = `${shift / (pop.currentCSSZoom ?? 1)}px`;
}

/**
 * Reveals `answer` character-wise at `speed` words per second. The loop reads the latest answer
 * every frame, so text that grows while streaming keeps revealing; a text that does not start with
 * the previous one (a regenerated answer) restarts from zero.
 */
function useReveal(answer: string, animate: boolean, speed: number) {
  const [chars, setChars] = useState(0);
  const done = !animate || chars >= answer.length;
  const latest = useRef({ answer, chars });
  latest.current.answer = answer;
  latest.current.chars = chars;
  const prevAnswer = useRef(answer);

  useEffect(() => {
    const grew = answer.startsWith(prevAnswer.current);
    prevAnswer.current = answer;
    if (!grew) setChars(0);
  }, [answer]);

  useEffect(() => {
    if (!animate || done) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const text = latest.current.answer;
      const total = text.length;
      const current = latest.current.chars;
      if (current >= total) return;
      const words = Math.max(1, text.trim().split(/\s+/).filter(Boolean).length);
      const perSecond = (total / words) * speed;
      setChars(Math.min(total, Math.ceil(current + perSecond * dt)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [answer, animate, speed, done]);

  const stop = () => {
    setChars(latest.current.answer.length);
  };

  return { visible: done ? answer : answer.slice(0, chars), done, stop };
}

type CiteHandler = (key: string | null) => void;

function renderInline(inline: Inline[], sources: AnswerSource[], preview: string | null, onCite: CiteHandler, keyPrefix: string, label: RichAnswerLabels["source"]): ReactNode[] {
  return inline.map((token, i) => {
    const key = `${keyPrefix}-${i}`;
    if (token.kind === "bold") {
      return <strong key={key}>{token.value}</strong>;
    }
    if (token.kind === "text") {
      return <span key={key}>{token.value}</span>;
    }
    const source = sources[token.index];
    return (
      <span
        key={key}
        className="ui-aia__cite-wrap"
        onMouseEnter={() => onCite(key)}
        onMouseLeave={() => onCite(null)}
      >
        <button
          type="button"
          className="ui-aia__cite"
          aria-label={label(token.index + 1, source?.name)}
          onFocus={() => onCite(key)}
          onBlur={() => onCite(null)}
          onClick={() => {
            if (source?.href) window.open(source.href, "_blank", "noopener,noreferrer");
          }}
        >
          {token.index + 1}
        </button>
        {source && preview === key ? (
          <span ref={keepInView} className="ui-aia__pop" role="tooltip">
            <span className="ui-aia__pop-name">
              {source.icon ?? null}
              {source.name}
            </span>
            <span className="ui-aia__pop-title">{source.title}</span>
            {source.snippet ? <span className="ui-aia__pop-snip">{source.snippet}</span> : null}
          </span>
        ) : null}
      </span>
    );
  });
}

export function RichAnswer({
  question,
  sources = [],
  answer,
  streaming = false,
  animate = true,
  speed = 38,
  followUps,
  onFollowUp,
  onRegenerate,
  onStop,
  onFeedback,
  onCopy,
  framed = false,
  labels,
  className,
}: RichAnswerProps) {
  const text = { ...LABELS, ...labels };
  const reveal = useReveal(answer, animate, speed);
  const blocks = useMemo(
    () => parseAnswer(reveal.done && !streaming ? reveal.visible : wholeMarks(reveal.visible)),
    [reveal.visible, reveal.done, streaming],
  );
  const [preview, setPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [vote, setVote] = useState<AnswerFeedback | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [reasonOpen, setReasonOpen] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  // A regenerated answer is a new answer: the previous feedback starts over
  const judged = useRef(answer);
  useEffect(() => {
    const grew = answer.startsWith(judged.current);
    judged.current = answer;
    if (grew) return;
    setVote(null);
    setReason(null);
    setReasonOpen(false);
  }, [answer]);

  const handleCopy = async () => {
    const copy = answerToText(answer, sources, text.sources);
    onCopy?.(copy);
    const ok = await Promise.resolve()
      .then(() => writeClipboard(copy))
      .then(() => true, () => false);
    setCopied(ok);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
  };

  const pick = (value: AnswerFeedback) => {
    if (value === "up") {
      const next = vote === "up" ? null : "up";
      setVote(next);
      setReason(null);
      setReasonOpen(false);
      onFeedback?.(next);
      return;
    }
    const next = vote === "down" ? null : "down";
    setVote(next);
    setReasonOpen(next === "down");
    setReason(null);
    onFeedback?.(next);
  };

  const pickReason = (value: string) => {
    setReason(value);
    setReasonOpen(false);
    onFeedback?.("down", value);
  };

  return (
    <>
      <style href="ui-aia" precedence="default">{AIA_CSS}</style>
      <div className={cn("ui-aia", framed && "ui-aia--framed", className)}>
        <div className="ui-aia__answer">
          {blocks.map((block, i) =>
            block.kind === "list" ? (
              <ul key={i} className="ui-aia__list">
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item, sources, preview, setPreview, `${i}-${j}`, text.source)}</li>
                ))}
              </ul>
            ) : (
              <p key={i} className="ui-aia__p">
                {renderInline(block.inline, sources, preview, setPreview, `${i}`, text.source)}
              </p>
            ),
          )}
          {streaming ? (
            <span className={cn("ui-aia__caret", reveal.done && "ui-aia__caret--idle")} aria-hidden="true" />
          ) : null}
        </div>
        <div className="ui-aia__toolbar">
          <button type="button" className="ui-aia__tool" onClick={handleCopy}>
            {copied ? <Check className="ui-aia__tool-icon" aria-hidden="true" /> : <Copy className="ui-aia__tool-icon" aria-hidden="true" />}
            {copied === null ? text.copy : copied ? text.copied : text.copyFailed}
          </button>
          {onRegenerate ? (
            <button type="button" className="ui-aia__tool" onClick={onRegenerate}>
              <RefreshCw className="ui-aia__tool-icon" aria-hidden="true" />
              {text.regenerate}
            </button>
          ) : null}
          {streaming ? (
            <button
              type="button"
              className="ui-aia__tool"
              onClick={() => {
                reveal.stop();
                onStop?.();
              }}
            >
              <Square className="ui-aia__tool-icon" aria-hidden="true" />
              {text.stop}
            </button>
          ) : null}
          <span className="ui-aia__spacer" />
          <button
            type="button"
            className={cn("ui-aia__tool", "ui-aia__tool--icon", vote === "up" && "ui-aia__tool--on")}
            aria-label={text.helpful}
            aria-pressed={vote === "up"}
            onClick={() => pick("up")}
          >
            <ThumbsUp className="ui-aia__tool-icon" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={cn("ui-aia__tool", "ui-aia__tool--icon", vote === "down" && "ui-aia__tool--on")}
            aria-label={text.notHelpful}
            aria-pressed={vote === "down"}
            aria-expanded={reasonOpen}
            onClick={() => pick("down")}
          >
            <ThumbsDown className="ui-aia__tool-icon" aria-hidden="true" />
          </button>
        </div>
        {reasonOpen ? (
          <div className="ui-aia__reasons" role="group" aria-label={text.wrong}>
            {text.reasons.map((item) => (
              <button
                key={item}
                type="button"
                className={cn("ui-aia__reason", reason === item && "ui-aia__reason--on")}
                aria-pressed={reason === item}
                onClick={() => pickReason(item)}
              >
                {reason === item ? <Check className="ui-aia__reason-check" aria-hidden="true" /> : null}
                {item}
              </button>
            ))}
          </div>
        ) : null}
        {sources.length > 0 ? (
          <section className="ui-aia__sources">
            {question ? <h3 className="ui-aia__sources-title">{question}</h3> : null}
            <ul className="ui-aia__grid">
              {sources.map((source, i) => (
                <li key={`${source.name}-${i}`}>
                  <a
                    className="ui-aia__card"
                    href={source.href}
                    target={source.href ? "_blank" : undefined}
                    rel={source.href ? "noopener noreferrer" : undefined}
                  >
                    <span className="ui-aia__card-top">
                      <span className="ui-aia__card-index">{i + 1}</span>
                      {source.icon ?? <Globe className="ui-aia__card-globe" aria-hidden="true" />}
                      <span className="ui-aia__card-name">{source.name}</span>
                      {source.href ? <ExternalLink className="ui-aia__card-ext" aria-hidden="true" /> : null}
                    </span>
                    <span className="ui-aia__card-title">{source.title}</span>
                    {source.snippet ? <span className="ui-aia__card-snip">{source.snippet}</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {followUps && followUps.length > 0 && reveal.done && !streaming ? (
          <section className="ui-aia__follow">
            <p className="ui-aia__follow-title">{text.related}</p>
            <div className="ui-aia__follow-list">
              {followUps.map((item) => (
                <button key={item} type="button" className="ui-aia__follow-btn" onClick={() => onFollowUp?.(item)}>
                  {item}
                  <ArrowRight className="ui-aia__follow-arrow" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
