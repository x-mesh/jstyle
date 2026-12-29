"use client";

import { useMemo, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Folder = (props: IconProps) => <Icon {...props}><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface PromptTurn {
  id: string;
  prompt: string;
  /** Id of the turn it follows. A second turn under a parent is an edit. */
  parent?: string;
  /** Defaults to "done". */
  status?: "writing" | "failed" | "stopped" | "done";
  /** Files the answer wrote or changed. A name ending in "/" is a folder. */
  files?: string[];
  /** What the turn cost, in dollars. */
  cost?: number;
}

export interface PastPromptsProps {
  /** Turns, in the order they were asked. */
  turns: PromptTurn[];
  /** Id of the turn you're on — defaults to the last turn. */
  head?: string;
  /** What the chat is about, next to the title. */
  chat?: string;
  /** The agent that answers. */
  agent?: { id: string; name: string };
  /** A prompt was edited — add a new turn with the same parent. */
  onEdit?: (turn: PromptTurn, prompt: string) => void;
  /** A version left behind was opened. */
  onOpen?: (turn: PromptTurn) => void;
  /** Shows the edit box on this turn with this text, without taking focus. */
  draft?: { id: string; text: string } | null;
  /** A logo of your own for a file — return nothing to keep the built-in one. */
  fileIcon?: (name: string) => ReactNode;
  /** Formats each turn's cost and the total. */
  formatCost?: (amount: number) => string;
  labels?: Partial<PastPromptsLabels>;
  /** Extra class on the root. */
  className?: string;
}

/** Every text the component writes itself. */
export type PastPromptsLabels = {
  title: string;
  total: (cost: string) => string;
  states: Record<"writing" | "failed" | "stopped", string>;
  open: string;
  edit: string;
  editPrompt: string;
  send: string;
  cancel: string;
};

const LABELS: PastPromptsLabels = {
  title: "Prompt history",
  total: (cost) => `total ${cost}`,
  states: { writing: "writing", failed: "failed", stopped: "stopped" },
  open: "Open",
  edit: "Edit",
  editPrompt: "Edit prompt",
  send: "Resend",
  cancel: "Cancel",
};

function phHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const PH_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f97316"];
const PH_INDENT = 28;

function phCost(a: number): string {
  return `$${a.toFixed(2)}`;
}

const PH_CSS = `
.ui-ph, .ui-ph * { box-sizing: border-box; }
:where(.ui-ph :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ph {
  width: 100%;
  --ui-ph-surface: var(--jk-surface, #ffffff);
  --ui-ph-border: var(--jk-line-strong, #e4e4e7);
  --ui-ph-ink: var(--jk-ink, #18181b);
  --ui-ph-muted: var(--jk-sub, #71717a);
  --ui-ph-focus: var(--jk-focus, #2563eb);
  --ui-ph-red: var(--jk-red-text, #c81e1e);
  --ui-ph-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-ph-primary: var(--jk-primary, #18181b);
  --ui-ph-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ph {
  --ui-ph-surface: var(--jk-surface, #18181b);
  --ui-ph-border: var(--jk-line-strong, #3f3f46);
  --ui-ph-ink: var(--jk-ink, #fafafa);
  --ui-ph-muted: var(--jk-sub, #a1a1aa);
  --ui-ph-focus: var(--jk-focus, #60a5fa);
  --ui-ph-red: var(--jk-red-text, #f87171);
  --ui-ph-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-ph-primary: var(--jk-primary, #fafafa);
  --ui-ph-on-primary: var(--jk-on-primary, #18181b);
}
.ui-ph {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-ph-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-ph__root {
  border: 1px solid var(--ui-ph-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ph-surface); overflow: hidden;
}
.ui-ph__head {
  display: flex; align-items: baseline; gap: 6px;
  padding: 7px 12px; border-bottom: 1px solid var(--ui-ph-border); min-width: 0;
}
.ui-ph__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; flex: none; }
.ui-ph__chat { font-size: var(--jk-text-caption, 11px); color: var(--ui-ph-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ph__total { margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-ph-muted); font-variant-numeric: tabular-nums; }
.ui-ph__body { position: relative; padding: 8px 12px 12px; }
.ui-ph__guide { position: absolute; border-left: 2px solid var(--ui-ph-border); }
.ui-ph__row { position: relative; display: flex; gap: 8px; padding: 4px 0; }
.ui-ph__branch { position: absolute; top: 18px; border-top: 2px solid var(--ui-ph-border); }
.ui-ph__dot {
  position: absolute; top: 13px; width: 12px; height: 12px; box-sizing: border-box;
  border-radius: 50%; border: 2.5px solid var(--ui-ph-border); background: var(--ui-ph-surface);
}
.ui-ph__dot--active { border-color: var(--ui-ph-primary); background: var(--ui-ph-primary); }
.ui-ph__dot--writing { border-color: var(--ui-ph-primary); animation: ph-twinkle 1s ease-in-out infinite; }
@keyframes ph-twinkle { 50% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ui-ph-primary) 22%, transparent); } }
@media (prefers-reduced-motion: reduce) { .ui-ph__dot--writing { animation: none; } }
.ui-ph__card { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ui-ph__row--faded .ui-ph__card { color: var(--ui-ph-muted);  }
.ui-ph__row--faded:hover .ui-ph__card { color: var(--ui-ph-ink);  }
.ui-ph__top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ui-ph__mark { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5px; width: 14px; height: 14px; flex: none; }
.ui-ph__mark i { border-radius: 2px; }
.ui-ph__who { font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-ph-muted); }
.ui-ph__badge {
  font-size: var(--jk-text-caption, 11px); font-weight: 700; border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px;
  background: color-mix(in srgb, var(--ui-ph-muted) 14%, transparent); color: var(--ui-ph-muted);
}
.ui-ph__badge--failed { background: var(--ui-ph-red-tint); color: var(--ui-ph-red); }
.ui-ph__badge--writing { background: color-mix(in srgb, var(--ui-ph-primary) 14%, transparent); color: var(--ui-ph-focus); }
.ui-ph__cost { margin-left: auto; flex: none; font-size: var(--jk-text-caption, 11px); color: var(--ui-ph-muted); font-variant-numeric: tabular-nums; }
.ui-ph__prompt { line-height: 1.45; overflow-wrap: anywhere; }
.ui-ph__prompt--writing {
  background: linear-gradient(100deg, var(--ui-ph-ink) 40%, color-mix(in srgb, var(--ui-ph-ink) 35%, var(--ui-ph-surface)) 50%, var(--ui-ph-ink) 60%);
  background-size: 220% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: ph-shimmer 1.4s linear infinite;
}
@keyframes ph-shimmer { to { background-position: -220% 0; } }
@media (prefers-reduced-motion: reduce) { .ui-ph__prompt--writing { animation: none; color: var(--ui-ph-ink); -webkit-text-fill-color: var(--ui-ph-ink); } }
.ui-ph__foot { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.ui-ph__tag {
  display: inline-flex; align-items: center; gap: 4px; max-width: 180px;
  border: 1px solid var(--ui-ph-border); border-radius: var(--jk-radius-xs, 6px); padding: 1.5px 6px;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-ph-muted);
}
.ui-ph__tagname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ph__tag--more { padding: 1.5px 6px; font-weight: 700; }
.ui-ph__btns { display: inline-flex; gap: 4px; margin-left: auto; }
.ui-ph .ui-ph__btn {
  display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  border: 1px solid var(--ui-ph-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; background: var(--ui-ph-surface); color: var(--ui-ph-muted);
}
.ui-ph .ui-ph__btn:hover { color: var(--ui-ph-ink); border-color: color-mix(in srgb, var(--ui-ph-muted) 45%, var(--ui-ph-border)); }
.ui-ph .ui-ph__btn:focus-visible { outline: 2px solid var(--ui-ph-focus); outline-offset: 1px; }
.ui-ph .ui-ph__btn--primary { color: var(--ui-ph-ink);  }
.ui-ph__editbox { display: flex; flex-direction: column; gap: 5px; margin-top: 4px; }
.ui-ph .ui-ph__textarea {
  width: 100%; box-sizing: border-box; resize: vertical; min-height: 44px;
  border: 1px solid var(--ui-ph-border); border-radius: var(--jk-radius-s, 8px); padding: 5px 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: var(--ui-ph-surface); color: var(--ui-ph-ink);
}
.ui-ph .ui-ph__textarea:focus-visible { outline: 2px solid var(--ui-ph-focus); outline-offset: 1px; }
.ui-ph__editbtns { display: flex; gap: 4px; }
`;

export function PastPrompts({
  turns, head, chat, agent = { id: "assistant", name: "Assistant" },
  onEdit, onOpen, draft = null, fileIcon, formatCost = phCost,
  labels, className,
}: PastPromptsProps) {
  const words = { ...LABELS, ...labels };
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [closedDraft, setClosedDraft] = useState<PastPromptsProps["draft"]>(null);

  const lanes = useMemo(() => {
    const map = new Map<string, number>();
    const followed = new Set<string>();
    const branching = turns.some((t) => t.parent != null);
    let last = 0;
    for (const t of turns) {
      const parentId = t.parent;
      const p = parentId != null ? map.get(parentId) : undefined;
      if (parentId == null || p == null) {
        // Another first prompt is an edit of the first one, unless the list has no parents at all
        map.set(t.id, branching && map.size > 0 ? (last += 1) : 0);
        continue;
      }
      map.set(t.id, followed.has(parentId) ? (last += 1) : p);
      followed.add(parentId);
    }
    return map;
  }, [turns]);

  // An edited first prompt has no parent, so its lane hangs off the first one.
  const laneBefore = (t: PromptTurn) => (t.parent == null ? undefined : lanes.get(t.parent)) ?? 0;

  const active = useMemo(() => {
    const set = new Set<string>();
    let id: string | undefined = head ?? turns[turns.length - 1]?.id;
    const byId = new Map(turns.map((t) => [t.id, t]));
    while (id && !set.has(id)) {
      set.add(id);
      id = byId.get(id)?.parent;
    }
    return set;
  }, [turns, head]);

  // A lane's line runs from its first prompt to its last one, or to the last branch that leaves it.
  const spans: { from: number; to: number }[] = [];
  turns.forEach((t, i) => {
    const lane = lanes.get(t.id) ?? 0;
    const parentLane = laneBefore(t);
    (spans[lane] ??= { from: i, to: i }).to = i;
    if (spans[parentLane]) spans[parentLane].to = i;
  });
  const total = turns.reduce((s, t) => s + (t.cost ?? 0), 0);
  const headId = head ?? turns[turns.length - 1]?.id;

  const close = () => {
    setEditing(null);
    setClosedDraft(draft);
  };

  const submit = (t: PromptTurn) => {
    const text = (editing === t.id ? editText : draft?.text ?? "").trim();
    if (!text || !onEdit) return;
    close();
    onEdit(t, text);
  };

  return (
    <div className={cn("ui-ph", className)}>
      <style href="ui-ph" precedence="default">{PH_CSS}</style>
      <div className="ui-ph__root">
        <div className="ui-ph__head">
          <span className="ui-ph__title">{words.title}</span>
          {chat && <span className="ui-ph__chat">{chat}</span>}
          <span className="ui-ph__total">{words.total(formatCost(total))}</span>
        </div>
        <div className="ui-ph__body">
          {turns.map((t, i) => {
            const lane = lanes.get(t.id) ?? 0;
            const parentLane = laneBefore(t);
            const isActive = active.has(t.id);
            const isHead = t.id === headId;
            const status = t.status ?? "done";
            const writing = status === "writing";
            const files = t.files ?? [];
            const first = files[0];
            const more = files.length - 1;
            const showEdit = onEdit && !writing;
            const showOpen = onOpen && !isActive && !isHead;
            const boxOpen = editing === t.id || (editing === null && draft != null && draft !== closedDraft && draft.id === t.id);
            return (
              <div key={t.id} className={cn("ui-ph__row", !isActive && !isHead && "ui-ph__row--faded")}
                style={{ paddingLeft: lane * PH_INDENT + 22 }}>
                {spans.map(({ from, to }, l) => i >= from && i <= to && from < to && (
                  <i key={l} className="ui-ph__guide" aria-hidden="true"
                    style={{ left: l * PH_INDENT + 5, top: i === from ? 19 : 0, ...(i === to ? { height: 19 - (i === from ? 19 : 0) } : { bottom: 0 }) }} />
                ))}
                {parentLane !== lane && spans[parentLane] && (
                  <i className="ui-ph__branch" aria-hidden="true" style={{ left: parentLane * PH_INDENT + 6, width: (lane - parentLane) * PH_INDENT }} />
                )}
                <span className={cn(
                  "ui-ph__dot",
                  (isActive || isHead) && "ui-ph__dot--active",
                  writing && "ui-ph__dot--writing",
                )} style={{ left: lane * PH_INDENT }} />
                <div className="ui-ph__card">
                  <div className="ui-ph__top">
                    <span className="ui-ph__mark" aria-hidden="true">
                      {[0, 1, 2, 3].map((k) => (
                        <i key={k} style={{
                          background: PH_PALETTE[(phHash(agent.id) + k) % PH_PALETTE.length],
                        }} />
                      ))}
                    </span>
                    <span className="ui-ph__who">{agent.name}</span>
                    {status === "failed" && <span className="ui-ph__badge ui-ph__badge--failed">{words.states.failed}</span>}
                    {status === "stopped" && <span className="ui-ph__badge">{words.states.stopped}</span>}
                    {writing && <span className="ui-ph__badge ui-ph__badge--writing">{words.states.writing}</span>}
                    {t.cost != null && <span className="ui-ph__cost">{formatCost(t.cost)}</span>}
                  </div>
                  <div className={cn("ui-ph__prompt", writing && "ui-ph__prompt--writing")}>{t.prompt}</div>
                  {(files.length > 0 || showEdit || showOpen || boxOpen) && (
                    <div className="ui-ph__foot">
                      {first && (
                        <span className="ui-ph__tag">
                          {fileIcon?.(first) ?? (first.endsWith("/")
                            ? <Folder size={11} aria-hidden="true" />
                            : <FileText size={11} aria-hidden="true" />)}
                          <span className="ui-ph__tagname">{first.endsWith("/") ? first.slice(0, -1) : first}</span>
                        </span>
                      )}
                      {more > 0 && <span className="ui-ph__tag ui-ph__tag--more">+{more}</span>}
                      {(showEdit || showOpen) && (
                        <span className="ui-ph__btns">
                          {showOpen && (
                            <button type="button" className="ui-ph__btn" onClick={() => onOpen?.(t)}>
                              {words.open}
                            </button>
                          )}
                          {showEdit && (
                            <button type="button" className="ui-ph__btn ui-ph__btn--primary"
                              onClick={() => { setEditing(t.id); setEditText(t.prompt); }}>
                              <Pencil size={10} aria-hidden="true" />{words.edit}
                            </button>
                          )}
                        </span>
                      )}
                    </div>
                  )}
                  {boxOpen && (
                    <div className="ui-ph__editbox">
                      <textarea className="ui-ph__textarea" value={editing === t.id ? editText : draft?.text}
                        aria-label={words.editPrompt} autoFocus={editing === t.id} rows={3}
                        onChange={(e) => { setEditing(t.id); setEditText(e.target.value); }}
                        onKeyDown={(e) => { if (e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); close(); } }} />
                      {onEdit && (
                        <span className="ui-ph__editbtns">
                          <button type="button" className="ui-ph__btn ui-ph__btn--primary"
                            onClick={() => submit(t)}>
                            {words.send}
                          </button>
                          <button type="button" className="ui-ph__btn"
                            onClick={close}>
                            {words.cancel}
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
