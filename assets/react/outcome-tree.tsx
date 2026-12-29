"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type DecisionRisk = "high" | "medium" | "low";

/** A flagged effect – marked in the leaf, explains itself on hover or with F. */
export interface DecisionFlag {
  text: string;
  note: string;
  source?: string;
}

export type DecisionText = string | DecisionFlag;

export interface DecisionOption {
  label: string;
  effects?: DecisionText[];
  /** The agent's own preference – marked on the branch. */
  pick?: boolean;
}

export interface Decision {
  id: string;
  question: string;
  context?: string;
  agent: string;
  model?: string;
  icon?: ReactNode;
  risk?: DecisionRisk;
  options: DecisionOption[];
}

export type DecisionChoice =
  | { index: number; option: DecisionOption }
  | { other: string };

export interface OutcomeTreeHandle {
  /** Highlight an option branch by index, or clear with null. */
  hover: (index: number | null) => void;
  /** Choose the option at index. */
  choose: (index: number) => void;
  /** Set the text of the "Other…" instruction. */
  setOther: (text: string) => void;
  /** Send the instruction. */
  send: () => void;
  next: () => void;
  previous: () => void;
  /** The decision currently shown, without choosing. */
  peek: () => Decision | null;
}

export interface OutcomeTreeProps {
  decisions: Decision[];
  onChoose?: (
    decision: Decision,
    choice: DecisionChoice
  ) => string | void | Promise<string | void>;
  allowOther?: boolean;
  labels?: Partial<OutcomeTreeLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type OutcomeTreeLabels = {
  title: string;
  waiting: (n: number) => string;
  previous: string;
  next: string;
  risks: Record<Exclude<DecisionRisk, "low">, string>;
  pick: string;
  other: string;
  write: string;
  send: string;
  empty: string;
};

const LABELS: OutcomeTreeLabels = {
  title: "Decisions",
  waiting: (n) => `${n} waiting`,
  previous: "Previous decision",
  next: "Next decision",
  risks: { high: "High risk", medium: "Medium risk" },
  pick: "Agent’s pick",
  other: "Other…",
  write: "Write your own instruction",
  send: "Send",
  empty: "No decisions waiting.",
};

const DCT_CSS = `
.ui-dct, .ui-dct * { box-sizing: border-box; }
:where(.ui-dct :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dct {
  width: 100%;
  --ui-dct-surface: var(--jk-surface, #ffffff);
  --ui-dct-border: var(--jk-line-strong, #e4e4e7);
  --ui-dct-ink: var(--jk-ink, #18181b);
  --ui-dct-muted: var(--jk-sub, #71717a);
  --ui-dct-focus: var(--jk-focus, #2563eb);
  --ui-dct-blue: var(--jk-blue, #2563eb);
  --ui-dct-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-dct-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-dct-green: var(--jk-green-text, #15803d);
  --ui-dct-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-dct-amber: var(--jk-warm-text, #b45309);
  --ui-dct-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-dct-red: var(--jk-red-text, #c81e1e);
  --ui-dct-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-dct-primary: var(--jk-primary, #18181b);
  --ui-dct-on-primary: var(--jk-on-primary, #ffffff);
  --ui-dct-green-fill: var(--jk-green, #0abe3a);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dct {
  --ui-dct-surface: var(--jk-surface, #18181b);
  --ui-dct-border: var(--jk-line-strong, #3f3f46);
  --ui-dct-ink: var(--jk-ink, #fafafa);
  --ui-dct-muted: var(--jk-sub, #a1a1aa);
  --ui-dct-focus: var(--jk-focus, #60a5fa);
  --ui-dct-blue: var(--jk-blue, #60a5fa);
  --ui-dct-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-dct-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-dct-green: var(--jk-green-text, #4ade80);
  --ui-dct-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-dct-amber: var(--jk-warm-text, #fbbf24);
  --ui-dct-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-dct-red: var(--jk-red-text, #f87171);
  --ui-dct-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-dct-primary: var(--jk-primary, #fafafa);
  --ui-dct-on-primary: var(--jk-on-primary, #18181b);
  --ui-dct-green-fill: var(--jk-green, #0abe3a);
}
.ui-dct {
  border: 1px solid var(--ui-dct-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-dct-surface);
  color: var(--ui-dct-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-dct__bar {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-dct-border);
}
.ui-dct__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-dct__count { font-size: var(--jk-text-caption, 11px); color: var(--ui-dct-muted); }
.ui-dct__pager { margin-left: auto; display: flex; gap: 4px; }
.ui-dct .ui-dct__nav {
  display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px;
  border: 1px solid var(--ui-dct-border); border-radius: var(--jk-radius-xs, 6px); background: transparent;
  color: var(--ui-dct-muted); font-size: var(--jk-text-ui, 13.5px); cursor: pointer; line-height: 1;
}
.ui-dct .ui-dct__nav:hover { color: var(--ui-dct-ink); border-color: var(--ui-dct-ink); }
.ui-dct .ui-dct__nav:disabled { opacity: .4; cursor: default; }
.ui-dct__body { padding: 10px 12px 12px; }
.ui-dct__q { font-size: var(--jk-text-ui, 13.5px); font-weight: 600; line-height: 1.4; }
.ui-dct__ctx { margin-top: 4px; font-size: var(--jk-text-small, 12.5px); color: var(--ui-dct-muted); line-height: 1.45; }
.ui-dct__meta { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dct-muted); }
.ui-dct__agent { display: inline-flex; align-items: center; gap: 4px; color: var(--ui-dct-ink); font-weight: 500; }
.ui-dct__icon { display: inline-flex; }
.ui-dct__icon svg { width: 14px; height: 14px; }
.ui-dct__risk {
  font-size: var(--jk-text-caption, 11px); font-weight: 600; text-transform: uppercase; letter-spacing: .04em;
  padding: 1.5px 6px; border-radius: var(--jk-radius-pill, 999px); border: 1px solid;
}
.ui-dct__risk--high { color: var(--ui-dct-red); border-color: transparent; background: var(--ui-dct-red-tint); }
.ui-dct__risk--medium { color: var(--ui-dct-amber); border-color: transparent; background: var(--ui-dct-amber-tint); }
.ui-dct__options { margin-top: 14px; display: flex; flex-direction: column; gap: 6px; padding-left: 16px; position: relative; }
.ui-dct .ui-dct__opt::after {
  content: ""; position: absolute; left: -14px; top: -9px; bottom: -1px; width: 1px;
  background: var(--ui-dct-border);
}
.ui-dct .ui-dct__opt:first-child::after { top: 13px; }
.ui-dct .ui-dct__opt:last-child::after { bottom: calc(100% - 22px); }
.ui-dct .ui-dct__opt {
  position: relative; width: 100%; text-align: left; border: 1px solid var(--ui-dct-border);
  border-radius: var(--jk-radius-l, 12px); padding: 6px 10px; background: var(--ui-dct-surface); cursor: pointer;
  font: inherit; color: inherit; transition: border-color .15s, background .15s;
}
.ui-dct .ui-dct__opt::before {
  content: ""; position: absolute; left: -13px; top: 21px; width: 13px; height: 1px;
  background: var(--ui-dct-border);
}
.ui-dct .ui-dct__opt:hover, .ui-dct .ui-dct__opt--hot { border-color: var(--ui-dct-primary); }
.ui-dct .ui-dct__opt--pick { background: var(--ui-dct-blue-soft); }
.ui-dct .ui-dct__opt--busy { cursor: default; }
.ui-dct__opt--busy .ui-dct__label { color: var(--ui-dct-muted); }
.ui-dct__opt-head { display: flex; align-items: center; gap: 6px; }
.ui-dct__num {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 18px; height: 18px; border-radius: 50%; border: 1px solid var(--ui-dct-border);
  font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-dct-muted);
}
.ui-dct__opt--pick .ui-dct__num { border-color: color-mix(in srgb, var(--ui-dct-blue) 50%, transparent); color: var(--ui-dct-blue); }
.ui-dct__label { font-size: var(--jk-text-small, 12.5px); font-weight: 500; }
.ui-dct__pickbadge {
  margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); font-weight: 600; padding: 1.5px 6px;
  border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dct-blue-tint); color: var(--ui-dct-blue);
}
.ui-dct .ui-dct__effects { margin: 6px 0 0 26px; display: flex; flex-direction: column; gap: 3px; list-style: none; padding: 0 0; }
.ui-dct__eff { font-size: var(--jk-text-small, 12.5px); color: var(--ui-dct-muted); line-height: 1.45; }
.ui-dct__flag {
  position: relative; border-bottom: 1px dotted color-mix(in srgb, var(--ui-dct-amber) 70%, transparent); color: var(--ui-dct-amber); cursor: help;
}
.ui-dct__flag:hover::after {
  content: attr(data-note); position: absolute; left: 0; top: calc(100% + 6px); z-index: 5;
  width: max-content; max-width: 260px; padding: 4px 8px; border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-dct-ink); color: var(--ui-dct-surface);
  font-size: var(--jk-text-caption, 11px); line-height: 1.4; white-space: normal; box-shadow: 0 4px 14px rgba(0,0,0,.18);
}
.ui-dct__noteline { margin-top: 3px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dct-amber); line-height: 1.45; }
.ui-dct__reply {
  margin-top: 8px; padding: 5px 8px; border-radius: var(--jk-radius-s, 8px); font-size: var(--jk-text-small, 12.5px); line-height: 1.45;
  background: var(--ui-dct-green-tint); border: 1px solid color-mix(in srgb, var(--ui-dct-green-fill) 25%, transparent); color: var(--ui-dct-green);
}
.ui-dct__reply::before { content: "↳ "; }
.ui-dct .ui-dct__other { border-style: dashed; cursor: default; }
.ui-dct .ui-dct__other:hover { border-color: var(--ui-dct-border); }
.ui-dct__other-row { display: flex; gap: 6px; margin-top: 6px; margin-left: 26px; }
.ui-dct .ui-dct__input {
  flex: 1; min-width: 0; border: 1px solid var(--ui-dct-border); border-radius: var(--jk-radius-s, 8px);
  padding: 4px 8px; font: inherit; font-size: var(--jk-text-small, 12.5px); background: var(--ui-dct-surface); color: inherit;
}
.ui-dct .ui-dct__input:focus { outline: 2px solid var(--ui-dct-focus); outline-offset: 1px; }
.ui-dct .ui-dct__send {
  flex: none; border: 1px solid var(--ui-dct-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 10px;
  background: transparent; font: inherit; font-size: var(--jk-text-small, 12.5px); font-weight: 500; cursor: pointer; color: inherit;
}
.ui-dct .ui-dct__send:hover { border-color: var(--ui-dct-ink); }
.ui-dct .ui-dct__send:disabled { opacity: .45; cursor: default; }
.ui-dct__spin {
  width: 12px; height: 12px; border-radius: 50%; flex: none;
  border: 2px solid var(--ui-dct-border); border-top-color: var(--ui-dct-blue);
  animation: ui-dct-spin .7s linear infinite;
}
@keyframes ui-dct-spin { to { transform: rotate(360deg); } }
.ui-dct__last {
  margin-top: 12px; padding: 6px 10px; border-radius: var(--jk-radius, 10px); border: 1px dashed var(--ui-dct-border);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-dct-muted); line-height: 1.5;
}
.ui-dct__last b { color: var(--ui-dct-ink); font-weight: 600; }
@media (prefers-reduced-motion: reduce) { .ui-dct__spin { animation: none; } }
`;

function renderEffects(effects: DecisionText[] | undefined, notes: boolean) {
  if (effects === undefined || effects.length === 0) return null;
  return (
    <ul className="ui-dct__effects">
      {effects.map((e, i) =>
        typeof e === "string" ? (
          <li key={i} className="ui-dct__eff">{e}</li>
        ) : (
          <li key={i} className="ui-dct__eff">
            <span
              className="ui-dct__flag"
              data-note={e.source !== undefined ? `${e.note} (${e.source})` : e.note}
            >
              {e.text}
            </span>
            {notes && (
              <div className="ui-dct__noteline">
                {e.note}
                {e.source !== undefined && ` (${e.source})`}
              </div>
            )}
          </li>
        )
      )}
    </ul>
  );
}

export const OutcomeTree = forwardRef<OutcomeTreeHandle, OutcomeTreeProps>(
  function OutcomeTree(
    { decisions, onChoose, allowOther = true, labels, className },
    ref
  ) {
    const text = { ...LABELS, ...labels };
    const [done, setDone] = useState<Record<string, DecisionChoice>>({});
    const [replies, setReplies] = useState<Record<string, string>>({});
    const [last, setLast] = useState<{ d: Decision; choice: DecisionChoice } | null>(null);
    const [idx, setIdx] = useState(0);
    const [hot, setHot] = useState<number | null>(null);
    const [other, setOther] = useState("");
    const [busy, setBusy] = useState<number | "other" | null>(null);
    const [notes, setNotes] = useState(false);
    const busyRef = useRef(false);
    const otherRef = useRef("");

    const visible = decisions.filter((d) => done[d.id] === undefined);
    const at = Math.max(0, Math.min(idx, visible.length - 1));
    const cur = visible[at] ?? null;

    // Text typed for one decision must not be sent as the answer to another
    const curId = cur?.id;
    useEffect(() => {
      otherRef.current = "";
      setOther("");
      setHot(null);
    }, [curId]);

    // A failed answer stays open so it can be given again
    const release = () => {
      busyRef.current = false;
      setBusy(null);
    };

    const commit = (d: Decision, choice: DecisionChoice, r: string | void) => {
      release();
      setDone((prev) => ({ ...prev, [d.id]: choice }));
      setLast({ d, choice });
      if (typeof r === "string" && r.length > 0) {
        setReplies((prev) => ({ ...prev, [d.id]: r }));
      }
    };

    const choose = (index: number) => {
      const d = cur;
      if (d === null || busyRef.current) return;
      const opt = d.options[index];
      if (opt === undefined) return;
      busyRef.current = true;
      setBusy(index);
      const answer = onChoose?.(d, { index, option: opt });
      const finish = (r: string | void) => commit(d, { index, option: opt }, r);
      if (answer instanceof Promise) answer.then(finish, release);
      else finish(answer);
    };

    const send = () => {
      const d = cur;
      const typed = otherRef.current;
      if (d === null || busyRef.current || typed.trim().length === 0) return;
      busyRef.current = true;
      setBusy("other");
      const answer = onChoose?.(d, { other: typed });
      const finish = (r: string | void) => commit(d, { other: typed }, r);
      if (answer instanceof Promise) answer.then(finish, release);
      else finish(answer);
    };

    const setOtherText = (t: string) => {
      otherRef.current = t;
      setOther(t);
    };

    useImperativeHandle(ref, () => ({
      hover: (index) => setHot(index),
      choose,
      setOther: setOtherText,
      send,
      next: () => setIdx(Math.min(at + 1, Math.max(visible.length - 1, 0))),
      previous: () => setIdx(Math.max(at - 1, 0)),
      peek: () => cur,
    }));

    return (
      <div
        className={cn("ui-dct", className)}
        onKeyDown={(e) => {
          if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target instanceof HTMLInputElement)) {
            e.preventDefault();
            setNotes((n) => !n);
          }
        }}
      >
        <style href="ui-dct" precedence="default">{DCT_CSS}</style>
        <div className="ui-dct__bar">
          <span className="ui-dct__title">{text.title}</span>
          {visible.length > 0 && (
            <span className="ui-dct__count">{text.waiting(visible.length)}</span>
          )}
          {visible.length > 1 && (
            <span className="ui-dct__pager">
              <button type="button" className="ui-dct__nav" disabled={at === 0 || busy !== null} onClick={() => setIdx(at - 1)} aria-label={text.previous}>‹</button>
              <span style={{ fontSize: 11.5, color: "var(--ui-dct-muted)", alignSelf: "center" }}>{at + 1}/{visible.length}</span>
              <button type="button" className="ui-dct__nav" disabled={at >= visible.length - 1 || busy !== null} onClick={() => setIdx(at + 1)} aria-label={text.next}>›</button>
            </span>
          )}
        </div>
        <div className="ui-dct__body">
          {cur !== null ? (
            <>
              <div className="ui-dct__q">{cur.question}</div>
              {cur.context !== undefined && <div className="ui-dct__ctx">{cur.context}</div>}
              <div className="ui-dct__meta">
                <span className="ui-dct__agent">
                  {cur.icon !== undefined && <span className="ui-dct__icon">{cur.icon}</span>}
                  {cur.agent}
                </span>
                {cur.model !== undefined && <span>{cur.model}</span>}
                {cur.risk !== undefined && cur.risk !== "low" && (
                  <span className={`ui-dct__risk ui-dct__risk--${cur.risk}`}>{text.risks[cur.risk]}</span>
                )}
              </div>
              <div className="ui-dct__options">
                {cur.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    className={cn(
                      "ui-dct__opt",
                      opt.pick === true && "ui-dct__opt--pick",
                      hot === i && "ui-dct__opt--hot",
                      busy !== null && "ui-dct__opt--busy"
                    )}
                    aria-description={opt.effects?.flatMap((e) => (typeof e === "string" ? [] : [e.note])).join(" ") || undefined}
                    disabled={busy !== null}
                    onMouseEnter={() => setHot(i)}
                    onMouseLeave={() => setHot((h) => (h === i ? null : h))}
                    onFocus={() => setHot(i)}
                    onClick={() => choose(i)}
                  >
                    <span className="ui-dct__opt-head">
                      <span className="ui-dct__num">{i + 1}</span>
                      <span className="ui-dct__label">{opt.label}</span>
                      {opt.pick === true && <span className="ui-dct__pickbadge">{text.pick}</span>}
                      {busy === i && <span className="ui-dct__spin" />}
                    </span>
                    {renderEffects(opt.effects, notes)}
                  </button>
                ))}
                {allowOther && (
                  <div className="ui-dct__opt ui-dct__other">
                    <span className="ui-dct__opt-head">
                      <span className="ui-dct__num">…</span>
                      <span className="ui-dct__label">{text.other}</span>
                    </span>
                    <div className="ui-dct__other-row">
                      <input
                        className="ui-dct__input"
                        placeholder={text.write}
                        value={other}
                        aria-label={text.write}
                        disabled={busy !== null}
                        onChange={(e) => setOtherText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            send();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="ui-dct__send"
                        disabled={busy !== null || other.trim().length === 0}
                        onClick={send}
                      >
                        {text.send}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="ui-dct__ctx">{text.empty}</div>
          )}
          {last !== null && (
            <div className="ui-dct__last">
              <b>{last.d.question}</b>
              {" → "}
              {"other" in last.choice ? last.choice.other : last.choice.option.label}
              {replies[last.d.id] !== undefined && (
                <div className="ui-dct__reply">{replies[last.d.id]}</div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
);
