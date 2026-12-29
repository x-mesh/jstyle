"use client";

import { useEffect, useRef, useState } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type DecisionKind = "decision" | "pick" | "approval";

export interface DecisionOption {
  id: string;
  title: string;
  summary?: string;
  recommended?: boolean;
  preview?: string;
  blocks?: boolean;
}

export interface DecisionFact {
  label: string;
  value: string;
}

export interface Decision {
  id: string;
  question: string;
  task?: string;
  kind?: DecisionKind;
  options?: DecisionOption[];
  facts?: DecisionFact[];
}

export type DecisionAnswer = { option: string } | { text: string } | "approve" | "decline";

export interface QuestionCardLabels {
  needsYou: string;
  later: string;
  show: string;
  recommended: string;
  approve: string;
  decline: string;
  own: string;
  blocks: string;
  previous: string;
  next: string;
  waiting: (n: number) => string;
  of: (i: number, n: number) => string;
}

export interface QuestionCardProps {
  decisions: Decision[];
  onDecide?: (id: string, answer: DecisionAnswer) => void;
  onLater?: (id: string) => void;
  defaultFolded?: boolean;
  reveal?: number;
  labels?: Partial<QuestionCardLabels>;
  className?: string;
}

const DEFAULT_LABELS: QuestionCardLabels = {
  needsYou: "Needs you",
  later: "Later",
  show: "Show",
  recommended: "Recommended",
  approve: "Approve",
  decline: "Decline",
  own: "Type your own answer…",
  blocks: "Blocks work",
  previous: "Previous",
  next: "Next",
  waiting: (n) => `${n} decisions waiting`,
  of: (i, n) => `${i + 1} of ${n}`,
};

const DCD_CSS = `
.ui-dcd, .ui-dcd * { box-sizing: border-box; }
:where(.ui-dcd :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dcd {
  width: 100%;
  --ui-dcd-surface: var(--jk-surface, #ffffff);
  --ui-dcd-border: var(--jk-line-strong, #e4e4e7);
  --ui-dcd-ink: var(--jk-ink, #18181b);
  --ui-dcd-muted: var(--jk-sub, #71717a);
  --ui-dcd-focus: var(--jk-focus, #2563eb);
  --ui-dcd-green: var(--jk-green-text, #15803d);
  --ui-dcd-amber: var(--jk-warm-text, #b45309);
  --ui-dcd-amber-fill: var(--jk-yellow, #f9b000);
  --ui-dcd-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dcd {
  --ui-dcd-surface: var(--jk-surface, #18181b);
  --ui-dcd-border: var(--jk-line-strong, #3f3f46);
  --ui-dcd-ink: var(--jk-ink, #fafafa);
  --ui-dcd-muted: var(--jk-sub, #a1a1aa);
  --ui-dcd-focus: var(--jk-focus, #60a5fa);
  --ui-dcd-green: var(--jk-green-text, #4ade80);
  --ui-dcd-amber: var(--jk-warm-text, #fbbf24);
  --ui-dcd-amber-fill: var(--jk-yellow, #f9b000);
  --ui-dcd-green-tint: var(--jk-p-e1f6e3, #243426);
}
.ui-dcd {
  border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-dcd-surface); color: var(--ui-dcd-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
}
.ui-dcd--pulse { animation: ui-dcd-pulse 1s ease-out 1; }
.ui-dcd__fold-row { display: flex; align-items: center; gap: 6px; padding: 7px 12px; font-size: var(--jk-text-caption, 11px); }
.ui-dcd__fold-dot { width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dcd-muted); flex: none; }
.ui-dcd .ui-dcd__fold-show {
  margin-left: auto; border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-xs, 6px); background: none;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 8px; cursor: pointer; color: var(--ui-dcd-ink);
}
.ui-dcd .ui-dcd__fold-show:hover { background: var(--ui-dcd-border); }
.ui-dcd__head { display: flex; align-items: center; gap: 6px; padding: 7px 12px 0; }
.ui-dcd__needs { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 650; text-transform: uppercase; letter-spacing: .06em; color: var(--ui-dcd-muted); }
.ui-dcd__needs-dot { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dcd-amber-fill); }
.ui-dcd__task { font-size: var(--jk-text-caption, 11px); color: var(--ui-dcd-muted); border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-dcd__pager { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dcd-muted); font-variant-numeric: tabular-nums; }
.ui-dcd .ui-dcd__pager-btn {
  border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-xs, 6px); background: none; font: inherit;
  width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--ui-dcd-ink); font-size: var(--jk-text-ui, 13.5px);
}
.ui-dcd .ui-dcd__pager-btn:hover { background: var(--ui-dcd-border); }
.ui-dcd__q { padding: 6px 12px 8px; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; letter-spacing: -0.01em; line-height: 1.4; }
.ui-dcd__facts { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; padding: 0 12px 8px; font-size: var(--jk-text-caption, 11px); }
.ui-dcd__fact-label { color: var(--ui-dcd-muted); }
.ui-dcd__fact-value { font-variant-numeric: tabular-nums; }
.ui-dcd__opts { display: flex; flex-direction: column; gap: 5px; padding: 0 12px 8px; }
.ui-dcd__opts--tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
.ui-dcd .ui-dcd__opt {
  display: flex; gap: 7px; align-items: flex-start; text-align: left; border-radius: var(--jk-radius, 10px); cursor: pointer;
  border: 1px solid var(--ui-dcd-border); background: var(--ui-dcd-surface); padding: 6px 8px; font: inherit; color: inherit;
}
.ui-dcd .ui-dcd__opt:hover { border-color: var(--ui-dcd-muted); }
.ui-dcd .ui-dcd__opt--sel { border-color: var(--ui-dcd-ink); box-shadow: 0 0 0 1px var(--ui-dcd-ink); }
.ui-dcd__opt-num {
  flex: none; width: 18px; height: 18px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-dcd-border);
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 650;
  color: var(--ui-dcd-muted); font-variant-numeric: tabular-nums; margin-top: 1px;
}
.ui-dcd__opt--sel .ui-dcd__opt-num { background: var(--ui-dcd-ink); color: var(--ui-dcd-surface); border-color: var(--ui-dcd-ink); }
.ui-dcd__opt-title { font-size: var(--jk-text-small, 12.5px); font-weight: 600; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ui-dcd__opt-rec { font-size: var(--jk-text-caption, 11px); font-weight: 650; text-transform: uppercase; letter-spacing: .05em; color: var(--ui-dcd-green); border: 0; border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px; background: var(--ui-dcd-green-tint); }
.ui-dcd__opt-blocks { font-size: var(--jk-text-caption, 11px); color: var(--ui-dcd-muted); border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-pill, 999px); padding: 0 5px; }
.ui-dcd__opt-sum { font-size: var(--jk-text-caption, 11px); color: var(--ui-dcd-muted); margin-top: 2px; line-height: 1.4; }
.ui-dcd__opt-preview { margin-top: 5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); background: var(--ui-dcd-border); border-radius: var(--jk-radius-xs, 6px); padding: 4px 7px; white-space: pre-wrap; word-break: break-word; }
.ui-dcd__foot { display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-top: 1px solid var(--ui-dcd-border); }
.ui-dcd .ui-dcd__own {
  flex: 1; border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-dcd-surface);
  font: inherit; font-size: var(--jk-text-caption, 11px); padding: 4px 8px; color: inherit; min-width: 0;
}
.ui-dcd .ui-dcd__own:focus { outline: 2px solid var(--ui-dcd-focus); outline-offset: -1px; }
.ui-dcd .ui-dcd__later {
  border: none; background: none; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; cursor: pointer;
  color: var(--ui-dcd-muted); padding: 4px 7px; border-radius: var(--jk-radius-s, 8px);
}
.ui-dcd .ui-dcd__later:hover { background: var(--ui-dcd-border); color: var(--ui-dcd-ink); }
.ui-dcd .ui-dcd__approve {
  border: none; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-dcd-ink); color: var(--ui-dcd-surface);
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 12px; cursor: pointer;
}
.ui-dcd .ui-dcd__approve:hover { opacity: .88; }
.ui-dcd .ui-dcd__decline {
  border: 1px solid var(--ui-dcd-border); border-radius: var(--jk-radius-xs, 6px); background: none; color: inherit;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; min-height: 24px; padding: 0 10px; cursor: pointer;
}
.ui-dcd .ui-dcd__decline:hover { background: var(--ui-dcd-border); }
.ui-dcd__kbd { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-dcd-muted); }
@keyframes ui-dcd-pulse { 0% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-dcd-muted) 35%, transparent); } 100% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-dcd-muted) 0%, transparent); } }
@media (prefers-reduced-motion: reduce) { .ui-dcd--pulse { animation: none; } }
`;

export function QuestionCard({
  decisions,
  onDecide,
  onLater,
  defaultFolded = false,
  reveal,
  labels,
  className,
}: QuestionCardProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const [folded, setFolded] = useState(defaultFolded);
  const [index, setIndex] = useState(0);
  const [sel, setSel] = useState(-1);
  const [own, setOwn] = useState("");
  const [pulse, setPulse] = useState(false);
  const optRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const effIndex = Math.min(index, Math.max(0, decisions.length - 1));
  const d = decisions[effIndex];
  const opts = d?.options ?? [];

  useEffect(() => {
    if (reveal === undefined) return;
    setFolded(false);
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 1000);
    return () => window.clearTimeout(t);
  }, [reveal]);

  const [shownId, setShownId] = useState(d?.id);
  if (shownId !== d?.id) {
    setShownId(d?.id);
    setSel(-1);
    setOwn("");
  }

  const answer = (answer: DecisionAnswer) => {
    if (d !== undefined) onDecide?.(d.id, answer);
  };

  const focusSel = (i: number) => {
    setSel(i);
    window.setTimeout(() => optRefs.current[i]?.focus(), 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (opts.length > 0 && (e.target as HTMLElement).tagName !== "INPUT") {
      const focused = optRefs.current.findIndex((el) => el !== null && el === e.target);
      const from = sel >= 0 ? sel : focused;
      const num = Number(e.key);
      if (Number.isInteger(num) && num >= 1 && num <= opts.length) {
        e.preventDefault();
        focusSel(num - 1);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        focusSel((from + 1) % opts.length);
        return;
      }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        focusSel(from <= 0 ? opts.length - 1 : from - 1);
        return;
      }
      if (e.key === "Enter") {
        // Enter on Next or Later presses that button
        const button = (e.target as HTMLElement).closest("button");
        if (button && !button.matches(".ui-dcd__opt")) return;
        e.preventDefault();
        const o = opts[focused >= 0 ? focused : sel];
        if (o === undefined) return;
        if (focused >= 0 && focused !== sel) setSel(focused);
        else answer({ option: o.id });
        return;
      }
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (d !== undefined) onLater?.(d.id);
      setFolded(true);
    }
  };

  if (decisions.length === 0) return null;

  if (folded) {
    return (
      <div className={cn("ui-dcd", className)}>
        <style href="ui-dcd" precedence="default">{DCD_CSS}</style>
        <div className="ui-dcd__fold-row">
          <span className="ui-dcd__fold-dot" />
          <span>{L.waiting(decisions.length)}</span>
          <button type="button" className="ui-dcd__fold-show" onClick={() => setFolded(false)}>
            {L.show}
          </button>
        </div>
      </div>
    );
  }

  const isApproval = d?.kind === "approval";

  return (
    <div
      className={cn("ui-dcd", pulse && "ui-dcd--pulse", className)}
      role="group"
      aria-label={L.needsYou}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <style href="ui-dcd" precedence="default">{DCD_CSS}</style>
      <div className="ui-dcd__head">
        <span className="ui-dcd__needs">
          <span className="ui-dcd__needs-dot" />
          {L.needsYou}
        </span>
        {d?.task !== undefined && <span className="ui-dcd__task">{d.task}</span>}
        {decisions.length > 1 && (
          <span className="ui-dcd__pager">
            <button
              type="button"
              className="ui-dcd__pager-btn"
              aria-label={L.previous}
              onClick={() => setIndex((effIndex - 1 + decisions.length) % decisions.length)}
            >
              ‹
            </button>
            {L.of(effIndex, decisions.length)}
            <button
              type="button"
              className="ui-dcd__pager-btn"
              aria-label={L.next}
              onClick={() => setIndex((effIndex + 1) % decisions.length)}
            >
              ›
            </button>
          </span>
        )}
      </div>
      {d !== undefined && (
        <>
          <div className="ui-dcd__q">{d.question}</div>
          {isApproval && d.facts !== undefined && (
            <div className="ui-dcd__facts">
              {d.facts.map((f, i) => (
                <span key={i} style={{ display: "contents" }}>
                  <span className="ui-dcd__fact-label">{f.label}</span>
                  <span className="ui-dcd__fact-value">{f.value}</span>
                </span>
              ))}
            </div>
          )}
          {opts.length > 0 && (
            <div className={cn("ui-dcd__opts", d?.kind === "pick" && "ui-dcd__opts--tiles")}>
              {opts.map((o, i) => (
                <button
                  key={o.id}
                  ref={(el) => { optRefs.current[i] = el; }}
                  type="button"
                  aria-pressed={sel === i}
                  className={cn("ui-dcd__opt", sel === i && "ui-dcd__opt--sel")}
                  onClick={() => {
                    if (sel === i) answer({ option: o.id });
                    else focusSel(i);
                  }}
                >
                  <span className="ui-dcd__opt-num">{i + 1}</span>
                  <span style={{ minWidth: 0 }}>
                    <span className="ui-dcd__opt-title">
                      {o.title}
                      {o.recommended === true && <span className="ui-dcd__opt-rec">{L.recommended}</span>}
                      {o.blocks === true && <span className="ui-dcd__opt-blocks">{L.blocks}</span>}
                    </span>
                    {o.summary !== undefined && <span className="ui-dcd__opt-sum">{o.summary}</span>}
                    {o.preview !== undefined && sel === i && (
                      <span className="ui-dcd__opt-preview" style={{ display: "block" }}>{o.preview}</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="ui-dcd__foot">
            {isApproval ? (
              <>
                <button type="button" className="ui-dcd__decline" onClick={() => answer("decline")}>
                  {L.decline}
                </button>
                <button type="button" className="ui-dcd__approve" onClick={() => answer("approve")}>
                  {L.approve}
                </button>
              </>
            ) : (
              <>
                <input
                  className="ui-dcd__own"
                  placeholder={L.own}
                  aria-label={L.own}
                  value={own}
                  onChange={(e) => setOwn(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing && own.trim().length > 0) {
                      e.preventDefault();
                      answer({ text: own.trim() });
                    }
                  }}
                />
                <button
                  type="button"
                  className="ui-dcd__later"
                  onClick={() => {
                    onLater?.(d.id);
                    setFolded(true);
                  }}
                >
                  {L.later}
                </button>
              </>
            )}
            {!isApproval && opts.length > 0 && <span className="ui-dcd__kbd">1–{opts.length} · ↑↓ · ↵</span>}
          </div>
        </>
      )}
    </div>
  );
}
