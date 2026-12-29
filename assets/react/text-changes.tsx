"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Undo2 = (props: IconProps) => <Icon {...props}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type DiffSegment =
  | { type: "equal"; text: string }
  | { type: "change"; remove: string; insert: string };

export type TextChangesHandle = {
  highlight: (index: number | null) => void;
  accept: (index: number) => void;
  reject: (index: number) => void;
  acceptAll: () => void;
  rejectAll: () => void;
  undo: () => void;
  reset: () => void;
};

export type TextChangesProps = {
  ref?: Ref<TextChangesHandle>;
  original?: string;
  suggested?: string;
  changes?: DiffSegment[];
  onChange?: (text: string) => void;
  onDone?: (text: string) => void;
  label?: string;
  labels?: Partial<TextChangesLabels>;
  className?: string;
};

type Decision = "pending" | "accepted" | "rejected";

function tokenize(s: string): string[] {
  return s.split(/(\s+)/).filter((t) => t !== "");
}

function wordDiff(a: string, b: string): DiffSegment[] {
  const ta = tokenize(a);
  const tb = tokenize(b);
  const n = ta.length;
  const m = tb.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        ta[i] === tb[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const raw: { op: "eq" | "del" | "ins"; text: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (ta[i] === tb[j]) {
      raw.push({ op: "eq", text: ta[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ op: "del", text: ta[i] });
      i++;
    } else {
      raw.push({ op: "ins", text: tb[j] });
      j++;
    }
  }
  while (i < n) raw.push({ op: "del", text: ta[i++] });
  while (j < m) raw.push({ op: "ins", text: tb[j++] });

  const segs: DiffSegment[] = [];
  let k = 0;
  while (k < raw.length) {
    if (raw[k].op === "eq") {
      const text = raw[k].text;
      if (
        segs.length > 0 &&
        segs[segs.length - 1].type === "equal"
      ) {
        segs[segs.length - 1] = {
          type: "equal",
          text: (segs[segs.length - 1] as { type: "equal"; text: string }).text + text,
        };
      } else {
        segs.push({ type: "equal", text });
      }
      k++;
      continue;
    }
    let rem = "";
    let ins = "";
    while (k < raw.length && raw[k].op !== "eq") {
      if (raw[k].op === "del") rem += raw[k].text;
      else ins += raw[k].text;
      k++;
    }
    segs.push({ type: "change", remove: rem, insert: ins });
  }
  return segs;
}

const IDF_CSS = `
.ui-idf, .ui-idf * { box-sizing: border-box; }
:where(.ui-idf :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-idf {
  width: 100%;
  --ui-idf-surface: var(--jk-surface, #ffffff);
  --ui-idf-border: var(--jk-line-strong, #e4e4e7);
  --ui-idf-ink: var(--jk-ink, #18181b);
  --ui-idf-muted: var(--jk-sub, #71717a);
  --ui-idf-focus: var(--jk-focus, #2563eb);
  --ui-idf-green: var(--jk-green-text, #15803d);
  --ui-idf-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-idf-red: var(--jk-red-text, #c81e1e);
  --ui-idf-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-idf-primary: var(--jk-primary, #18181b);
  --ui-idf-on-primary: var(--jk-on-primary, #ffffff);
  --ui-idf-green-fill: var(--jk-green, #0abe3a);
  --ui-idf-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-idf {
  --ui-idf-surface: var(--jk-surface, #18181b);
  --ui-idf-border: var(--jk-line-strong, #3f3f46);
  --ui-idf-ink: var(--jk-ink, #fafafa);
  --ui-idf-muted: var(--jk-sub, #a1a1aa);
  --ui-idf-focus: var(--jk-focus, #60a5fa);
  --ui-idf-green: var(--jk-green-text, #4ade80);
  --ui-idf-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-idf-red: var(--jk-red-text, #f87171);
  --ui-idf-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-idf-primary: var(--jk-primary, #fafafa);
  --ui-idf-on-primary: var(--jk-on-primary, #18181b);
  --ui-idf-green-fill: var(--jk-green, #0abe3a);
  --ui-idf-red-fill: var(--jk-red, #f44712);
}
.ui-idf {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-idf-ink);
}

.ui-idf__tray {
  display: flex; align-items: center; gap: 6px;
  padding: 4px 8px; margin-bottom: 6px;
  border-radius: var(--jk-radius-s, 8px); background: color-mix(in srgb, var(--ui-idf-ink) 5%, transparent);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-idf-muted);
}
.ui-idf__traydot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--ui-idf-primary); flex: 0 0 auto;
}

.ui-idf__card {
  border: 1px solid var(--ui-idf-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-idf-surface);
}
.ui-idf__body {
  padding: 10px 12px; font-size: var(--jk-text-ui, 13.5px); line-height: 1.7;
  white-space: pre-wrap; overflow-wrap: break-word;
}
.ui-idf__equal { color: inherit; }
.ui-idf__change { position: relative; display: inline; }
.ui-idf__del {
  text-decoration: line-through;
  text-decoration-color: color-mix(in srgb, var(--ui-idf-red) 70%, transparent);
  color: color-mix(in srgb, var(--ui-idf-red) 80%, var(--ui-idf-ink));
  background: var(--ui-idf-red-tint);
  border-radius: 3px; padding: 0 1px;
}
.ui-idf__ins {
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--ui-idf-green) 70%, transparent);
  text-underline-offset: 3px;
  color: color-mix(in srgb, var(--ui-idf-green) 80%, var(--ui-idf-ink));
  background: var(--ui-idf-green-tint);
  border-radius: 3px; padding: 0 1px;
}
.ui-idf__change--focus .ui-idf__del,
.ui-idf__change--focus .ui-idf__ins {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-idf-primary) 65%, transparent);
}

.ui-idf:focus { outline: none; }
.ui-idf__change[role="button"] { cursor: pointer; }
.ui-idf__change:focus-visible { outline: 2px solid var(--ui-idf-focus); outline-offset: 2px; border-radius: 3px; }
.ui-idf__pick {
  display: flex; flex-wrap: wrap; align-items: center; gap: 5px;
  padding: 6px 12px; border-top: 1px solid var(--ui-idf-border);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-idf-muted);
}
.ui-idf__pickbtns { margin-left: auto; display: inline-flex; gap: 5px; }
.ui-idf .ui-idf__popbtn {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid var(--ui-idf-border); border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px);
  background: var(--ui-idf-surface); color: var(--ui-idf-ink);
}
.ui-idf .ui-idf__popbtn:hover { background: color-mix(in srgb, var(--ui-idf-ink) 6%, transparent); }
.ui-idf .ui-idf__popbtn--acc { color: var(--ui-idf-green); border-color: color-mix(in srgb, var(--ui-idf-green-fill) 45%, var(--ui-idf-border)); }
.ui-idf .ui-idf__popbtn--rej { color: var(--ui-idf-red); border-color: color-mix(in srgb, var(--ui-idf-red-fill) 45%, var(--ui-idf-border)); }
.ui-idf__key {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px); padding: 0 4px; border-radius: 3px;
  border: 1px solid var(--ui-idf-border); color: var(--ui-idf-muted);
}

.ui-idf .ui-idf__popbtn:focus-visible { outline: 2px solid var(--ui-idf-focus); outline-offset: 1px; }
.ui-idf__foot {
  display: flex; flex-wrap: wrap; align-items: center; gap: 5px;
  padding: 6px 12px; border-top: 1px solid var(--ui-idf-border);
}
.ui-idf__count { font-size: var(--jk-text-caption, 11px); color: var(--ui-idf-muted); }
.ui-idf .ui-idf__btn {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid var(--ui-idf-border); border-radius: var(--jk-radius-xs, 6px);
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px);
  background: var(--ui-idf-surface); color: var(--ui-idf-ink);
}
.ui-idf .ui-idf__btn:hover { border-color: var(--ui-idf-primary); color: var(--ui-idf-focus); }
.ui-idf .ui-idf__btn:disabled { opacity: 0.45; cursor: default; }
.ui-idf .ui-idf__btn:disabled:hover { border-color: var(--ui-idf-border); color: var(--ui-idf-ink); }
.ui-idf .ui-idf__btn:focus-visible { outline: 2px solid var(--ui-idf-focus); outline-offset: 1px; }
.ui-idf__footbtns { margin-left: auto; display: inline-flex; gap: 5px; }
`;

function idfText(
  segs: DiffSegment[],
  decisions: Decision[],
): string {
  let ci = 0;
  let out = "";
  for (const s of segs) {
    if (s.type === "equal") {
      out += s.text;
    } else {
      const d = decisions[ci] ?? "pending";
      out += d === "accepted" ? s.insert : s.remove;
      ci++;
    }
  }
  return out;
}

/** Every text the component writes itself. */
export type TextChangesLabels = {
  accept: string;
  reject: string;
  acceptAll: string;
  rejectAll: string;
  undo: string;
  decided: (done: number, total: number) => string;
  position: (at: number, total: number) => string;
  change: (before: string, after: string) => string;
};

const LABELS: TextChangesLabels = {
  accept: "Accept",
  reject: "Reject",
  acceptAll: "Accept all",
  rejectAll: "Reject all",
  undo: "Undo",
  decided: (done, total) => `${done} of ${total} decided`,
  position: (at, total) => `Change ${at} of ${total}`,
  change: (before, after) => before === "" ? `Add ${after}` : after === "" ? `Remove ${before}` : `Replace ${before} with ${after}`,
};

const isChange = (s: DiffSegment) => s.type === "change";

function nextPending(from: number, step: 1 | -1, decisions: Decision[]): number | null {
  const n = decisions.length;
  for (let k = 1; k <= n; k++) {
    const at = (((from + step * k) % n) + n) % n;
    if (decisions[at] === "pending") return at;
  }
  return null;
}

type Review = { source: string; decisions: Decision[]; history: Decision[][] };

export function TextChanges({
  ref,
  original = "",
  suggested = "",
  changes,
  onChange,
  onDone,
  label,
  labels,
  className,
}: TextChangesProps) {
  const words = { ...LABELS, ...labels };
  const segs = useMemo<DiffSegment[]>(() => changes ?? wordDiff(original, suggested), [changes, original, suggested]);
  const source = JSON.stringify(segs);
  const total = segs.filter(isChange).length;
  const fresh = (): Review => ({ source, decisions: Array.from({ length: total }, () => "pending"), history: [] });
  const [review, setReview] = useState<Review>(fresh);
  const [focus, setFocus] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  const latest = useRef(review);

  if (review.source !== source) {
    setReview(fresh());
    setFocus(null);
  }
  const { decisions, history } = review;

  useEffect(() => {
    latest.current = review;
  }, [review]);

  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    const target = focus === null ? root.current : root.current?.querySelector<HTMLElement>(`[data-change="${focus}"]`);
    target?.focus();
  }, [focus]);

  const commit = (next: Decision[], past: Decision[][], settles: boolean) => {
    const value = { source, decisions: next, history: past };
    latest.current = value;
    setReview(value);
    const text = idfText(segs, next);
    onChange?.(text);
    if (settles && next.every((d) => d !== "pending")) onDone?.(text);
  };

  const decide = (at: number, decision: Decision) => {
    const { decisions: now, history: past } = latest.current;
    if (now[at] !== "pending") return;
    const next = now.map((d, i) => (i === at ? decision : d));
    commit(next, [...past, now], true);
    setFocus((f) => (f === null ? null : nextPending(at, 1, next)));
  };

  const decideAll = (decision: Decision) => {
    const { decisions: now, history: past } = latest.current;
    if (now.every((d) => d !== "pending")) return;
    commit(now.map((d) => (d === "pending" ? decision : d)), [...past, now], true);
    setFocus(null);
  };

  const undo = () => {
    const past = latest.current.history;
    if (past.length > 0) commit(past[past.length - 1], past.slice(0, -1), false);
  };

  const reset = () => {
    commit(fresh().decisions, [], false);
    setFocus(null);
  };

  useImperativeHandle(ref, () => ({
    highlight: setFocus,
    accept: (i) => decide(i, "accepted"),
    reject: (i) => decide(i, "rejected"),
    acceptAll: () => decideAll("accepted"),
    rejectAll: () => decideAll("rejected"),
    undo,
    reset,
  }));

  const settle = (decision: Decision) => {
    if (focus === null) return;
    follow.current = true;
    decide(focus, decision);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (focus === null || e.metaKey || e.ctrlKey || e.altKey || e.nativeEvent.isComposing) return;
    const key = e.key.toLowerCase();
    if (key === "a") settle("accepted");
    else if (key === "r") settle("rejected");
    else if (key === "arrowright" || key === "n" || key === "arrowleft" || key === "p") {
      follow.current = true;
      setFocus(nextPending(focus, key === "arrowright" || key === "n" ? 1 : -1, decisions));
    } else if (key === "escape") setFocus(null);
    else return;
    e.preventDefault();
  };

  const decided = decisions.filter((d) => d !== "pending").length;
  const picking = focus !== null && decisions[focus] === "pending";

  return (
    <div ref={root} className={cn("ui-idf", className)} onKeyDown={onKeyDown} tabIndex={-1}>
      <style href="ui-idf" precedence="default">{IDF_CSS}</style>
      {label !== undefined && (
        <div className="ui-idf__tray">
          <span className="ui-idf__traydot" aria-hidden="true" />
          {label}
        </div>
      )}
      <div className="ui-idf__card">
        <div className="ui-idf__body">
          {segs.map((s, si) => {
            if (s.type === "equal") return <span key={si}>{s.text}</span>;
            const at = segs.slice(0, si).filter(isChange).length;
            const decision = decisions[at] ?? "pending";
            if (decision !== "pending") return <span key={si}>{decision === "accepted" ? s.insert : s.remove}</span>;
            const toggle = () => setFocus(focus === at ? null : at);
            return (
              <span
                key={si}
                role="button"
                tabIndex={0}
                data-change={at}
                aria-pressed={focus === at}
                aria-label={words.change(s.remove.trim(), s.insert.trim())}
                className={cn("ui-idf__change", focus === at && "ui-idf__change--focus")}
                onClick={toggle}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  toggle();
                }}
              >
                {s.remove !== "" && <span className="ui-idf__del">{s.remove}</span>}
                {s.insert !== "" && <span className="ui-idf__ins">{s.insert}</span>}
              </span>
            );
          })}
        </div>
        {picking && (
          <div className="ui-idf__pick">
            {words.position(focus + 1, total)}
            <span className="ui-idf__pickbtns">
              <button type="button" className="ui-idf__popbtn ui-idf__popbtn--acc" onClick={() => settle("accepted")}>
                <Check size={11} /> {words.accept} <span className="ui-idf__key" aria-hidden="true">A</span>
              </button>
              <button type="button" className="ui-idf__popbtn ui-idf__popbtn--rej" onClick={() => settle("rejected")}>
                <X size={11} /> {words.reject} <span className="ui-idf__key" aria-hidden="true">R</span>
              </button>
            </span>
          </div>
        )}
        <div className="ui-idf__foot">
          <span className="ui-idf__count">{words.decided(decided, total)}</span>
          <span className="ui-idf__footbtns">
            <button type="button" className="ui-idf__btn" onClick={undo} disabled={history.length === 0}>
              <Undo2 size={11} /> {words.undo}
            </button>
            <button type="button" className="ui-idf__btn" onClick={() => decideAll("rejected")} disabled={decided === total}>
              {words.rejectAll}
            </button>
            <button type="button" className="ui-idf__btn" onClick={() => decideAll("accepted")} disabled={decided === total}>
              {words.acceptAll}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
