"use client";

import { useEffect, useMemo, useRef, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Pause = (props: IconProps) => <Icon {...props}><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const Plus = (props: IconProps) => <Icon {...props}><path d="M5 12h14" /><path d="M12 5v14" /></Icon>;
const Trash2 = (props: IconProps) => <Icon {...props}><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Icon>;
const Undo2 = (props: IconProps) => <Icon {...props}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface MemoryItem {
  id: string;
  text: string;
  category: string;
  /** Shown as given, e.g. "From chat". */
  source?: string;
  /** Shown as given, e.g. "Oct 12". */
  date?: string;
  /** Starts paused. */
  paused?: boolean;
}

export interface MemoryListProps {
  memories: MemoryItem[];
  /**
   * Called with the full list after any change. With it the panel shows
   * exactly the memories you pass; without it the changes live inside the panel.
   */
  onChange?: (memories: MemoryItem[]) => void;
  /** A memory was added with New memory. */
  onAdd?: (memory: MemoryItem) => void;
  /** The text of a memory was edited and saved. */
  onEdit?: (id: string, text: string) => void;
  /** A memory was paused or resumed. */
  onPause?: (id: string, paused: boolean) => void;
  /** A memory was forgotten — it can still come back with Undo. */
  onForget?: (id: string) => void;
  /** A forgotten memory was brought back with Undo, at its old place. */
  onRestore?: (memory: MemoryItem) => void;
  /** The Use memory switch, controlled. */
  enabled?: boolean;
  /** Start state of the switch when it is not controlled. */
  defaultEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  /** Order of the groups and the choices for new memories — defaults to the categories in the order they appear. */
  categories?: string[];
  /** Height of the list in px before it scrolls. */
  maxHeight?: number;
  /** How long Undo stays on the tray after forgetting, in ms. */
  undoFor?: number;
  /** A button on the tray — Undo takes its place for a moment after forgetting. */
  action?: { label: string; onClick: () => void };
  labels?: Partial<MemoryListLabels>;
  className?: string;
}

const MP_CSS = `
.ui-mpnl, .ui-mpnl * { box-sizing: border-box; }
:where(.ui-mpnl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mpnl {
  width: 100%;
  --ui-mpnl-surface: var(--jk-surface, #ffffff);
  --ui-mpnl-border: var(--jk-line-strong, #e4e4e7);
  --ui-mpnl-ink: var(--jk-ink, #18181b);
  --ui-mpnl-muted: var(--jk-sub, #71717a);
  --ui-mpnl-focus: var(--jk-focus, #2563eb);
  --ui-mpnl-red: var(--jk-red-text, #c81e1e);
  --ui-mpnl-primary: var(--jk-primary, #18181b);
  --ui-mpnl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-mpnl-tint: var(--jk-primary-tint, #e6f8e8);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mpnl {
  --ui-mpnl-surface: var(--jk-surface, #18181b);
  --ui-mpnl-border: var(--jk-line-strong, #3f3f46);
  --ui-mpnl-ink: var(--jk-ink, #fafafa);
  --ui-mpnl-muted: var(--jk-sub, #a1a1aa);
  --ui-mpnl-focus: var(--jk-focus, #60a5fa);
  --ui-mpnl-red: var(--jk-red-text, #f87171);
  --ui-mpnl-primary: var(--jk-primary, #fafafa);
  --ui-mpnl-on-primary: var(--jk-on-primary, #18181b);
  --ui-mpnl-tint: var(--jk-primary-tint, #233025);
}
.ui-mpnl {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-mpnl-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-mpnl__root {
  display: flex; flex-direction: column; gap: 7px;
  border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-mpnl-surface); padding: 8px 10px;
}
.ui-mpnl__head { display: flex; align-items: center; gap: 6px; }
.ui-mpnl__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-mpnl__count { font-size: var(--jk-text-caption, 11px); color: var(--ui-mpnl-muted); }
.ui-mpnl__switch { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; }
.ui-mpnl__switchlabel { font-size: var(--jk-text-caption, 11px); color: var(--ui-mpnl-muted); }
.ui-mpnl .ui-mpnl__switchbtn {
  cursor: pointer; width: 34px; height: 20px; border-radius: var(--jk-radius-pill, 999px); border: 0;
  background: var(--ui-mpnl-border); padding: 2px; display: inline-flex;
}
.ui-mpnl .ui-mpnl__switchbtn--on { background: var(--ui-mpnl-primary); justify-content: flex-end; }
.ui-mpnl__knob { width: 16px; height: 16px; border-radius: var(--jk-radius-pill, 999px); background: white; box-shadow: 0 1px 2px rgb(0 0 0 / 0.2); }
.ui-mpnl .ui-mpnl__switchbtn:focus-visible { outline: 2px solid var(--ui-mpnl-focus); outline-offset: 2px; }
.ui-mpnl__filters { display: flex; flex-wrap: wrap; gap: 4px; }
.ui-mpnl .ui-mpnl__chip {
  cursor: pointer; border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-pill, 999px);
  padding: 2px 8px; font: inherit; font-size: var(--jk-text-caption, 11px);
  background: transparent; color: var(--ui-mpnl-muted);
}
.ui-mpnl .ui-mpnl__chip:hover { border-color: var(--ui-mpnl-primary); color: var(--ui-mpnl-focus); }
.ui-mpnl .ui-mpnl__chip:focus-visible { outline: 2px solid var(--ui-mpnl-focus); outline-offset: 1px; }
.ui-mpnl .ui-mpnl__chip--on {
  border-color: transparent; color: var(--ui-mpnl-focus);
  background: var(--ui-mpnl-tint); font-weight: 650;
}
/* The scroll box clips focus rings, so it reaches 3px past its content. */
.ui-mpnl__list { display: flex; flex-direction: column; gap: 7px; margin: -3px; padding: 3px; overflow-y: auto; }
.ui-mpnl__group { display: flex; flex-direction: column; gap: 4px; }
.ui-mpnl__gh {
  font-size: var(--jk-text-caption, 11px); font-weight: 700; letter-spacing: 0.07em;
  text-transform: uppercase; color: var(--ui-mpnl-muted); padding: 1px 2px 0;
}
.ui-mpnl__item {
  display: flex; flex-direction: column; gap: 4px;
  border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-s, 8px); padding: 5px 8px;
}
.ui-mpnl__item:focus-within { border-color: var(--ui-mpnl-focus); }
.ui-mpnl__item--paused { border-style: dashed;  }
.ui-mpnl__top { display: flex; align-items: flex-start; gap: 5px; }
.ui-mpnl .ui-mpnl__text {
  cursor: text; text-align: left; border: 0; background: transparent; font: inherit;
  color: var(--ui-mpnl-ink); line-height: 1.4; flex: 1; padding: 0 0;
}
.ui-mpnl .ui-mpnl__text:hover { color: var(--ui-mpnl-focus); }
.ui-mpnl__acts { display: inline-flex; gap: 1px; opacity: 0; transition: opacity 0.12s; }
.ui-mpnl__item:hover .ui-mpnl__acts,
.ui-mpnl__item:focus-within .ui-mpnl__acts { opacity: 1; }
@media (hover: none) { .ui-mpnl__acts { opacity: 1; } }
.ui-mpnl .ui-mpnl__save:disabled { opacity: 0.45; cursor: default; }
.ui-mpnl .ui-mpnl__act {
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  border: 0; background: transparent; color: var(--ui-mpnl-muted);
  padding: 3px; border-radius: 5px;
}
.ui-mpnl .ui-mpnl__act:hover { color: var(--ui-mpnl-ink); background: color-mix(in srgb, var(--ui-mpnl-muted) 14%, transparent); }
.ui-mpnl .ui-mpnl__act--danger:hover { color: var(--ui-mpnl-red); }
.ui-mpnl__meta { display: flex; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-mpnl-muted); }
.ui-mpnl__edit { display: flex; flex-direction: column; gap: 4px; }
.ui-mpnl .ui-mpnl__editarea {
  width: 100%; font: inherit; color: var(--ui-mpnl-ink); line-height: 1.4;
  border: 1px solid var(--ui-mpnl-primary); border-radius: var(--jk-radius-xs, 6px); padding: 4px 6px;
  background: var(--ui-mpnl-surface); resize: vertical;
}
.ui-mpnl .ui-mpnl__editarea:focus { outline: 2px solid var(--ui-mpnl-focus); outline-offset: 1px; }
.ui-mpnl__editacts { display: flex; gap: 4px; }
.ui-mpnl .ui-mpnl__save, .ui-mpnl .ui-mpnl__cancel {
  cursor: pointer; display: inline-flex; align-items: center; gap: 3px;
  border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: transparent; color: var(--ui-mpnl-ink);
}
.ui-mpnl .ui-mpnl__save { border-color: var(--ui-mpnl-primary); color: var(--ui-mpnl-focus); font-weight: 600; }
.ui-mpnl .ui-mpnl__save:hover { background: color-mix(in srgb, var(--ui-mpnl-primary) 10%, transparent); }
.ui-mpnl .ui-mpnl__cancel:hover { border-color: var(--ui-mpnl-muted); }
.ui-mpnl .ui-mpnl__newbtn {
  cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
  border: 1px dashed var(--ui-mpnl-border); border-radius: var(--jk-radius-s, 8px); padding: 5px 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: transparent; color: var(--ui-mpnl-muted);
}
.ui-mpnl .ui-mpnl__newbtn:hover { border-color: var(--ui-mpnl-primary); color: var(--ui-mpnl-focus); }
.ui-mpnl__new { display: flex; flex-direction: column; gap: 4px; }
.ui-mpnl .ui-mpnl__newinput, .ui-mpnl .ui-mpnl__newcat {
  font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-mpnl-ink);
  border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-xs, 6px); padding: 4px 6px;
  background: var(--ui-mpnl-surface);
}
.ui-mpnl .ui-mpnl__newinput { flex: 1; min-width: 0; }
.ui-mpnl .ui-mpnl__newinput:focus, .ui-mpnl .ui-mpnl__newcat:focus { outline: 2px solid var(--ui-mpnl-focus); outline-offset: 1px; }
.ui-mpnl__newrow { display: flex; gap: 4px; }
.ui-mpnl .ui-mpnl__add {
  cursor: pointer; display: inline-flex; align-items: center; gap: 3px;
  border: 1px solid var(--ui-mpnl-primary); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  background: transparent; color: var(--ui-mpnl-focus);
}
.ui-mpnl .ui-mpnl__add:hover { background: color-mix(in srgb, var(--ui-mpnl-primary) 10%, transparent); }
.ui-mpnl .ui-mpnl__add:disabled { opacity: 0.45; cursor: default; }
.ui-mpnl__tray {
  display: flex; align-items: center; gap: 6px; min-height: 24px;
  border-top: 1px solid var(--ui-mpnl-border); padding-top: 8px;
}
.ui-mpnl__traymsg { font-size: var(--jk-text-caption, 11px); color: var(--ui-mpnl-muted); flex: 1; }
.ui-mpnl .ui-mpnl__undo {
  cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
  border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  background: transparent; color: var(--ui-mpnl-ink);
}
.ui-mpnl .ui-mpnl__undo:hover { border-color: var(--ui-mpnl-primary); color: var(--ui-mpnl-focus); }
.ui-mpnl .ui-mpnl__action {
  cursor: pointer; margin-left: auto; display: inline-flex; align-items: center;
  border: 1px solid var(--ui-mpnl-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: transparent; color: var(--ui-mpnl-ink);
}
.ui-mpnl .ui-mpnl__action:hover { border-color: var(--ui-mpnl-primary); color: var(--ui-mpnl-focus); }
.ui-mpnl .ui-mpnl__item--paused .ui-mpnl__text { color: var(--ui-mpnl-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-mpnl__acts { transition: none; }
}
`;

/** Every text the component writes itself. */
export type MemoryListLabels = {
  title: string;
  count: (n: number) => string;
  use: string;
  filter: string;
  all: string;
  general: string;
  text: string;
  save: string;
  cancel: string;
  pause: string;
  resume: string;
  forget: string;
  empty: string;
  add: string;
  placeholder: string;
  category: string;
  submit: string;
  source: string;
  today: () => string;
  forgotten: (text: string) => string;
  undo: string;
};

const LABELS: MemoryListLabels = {
  title: "Memory",
  count: (n) => `${n} ${n === 1 ? "memory" : "memories"}`,
  use: "Use memory",
  filter: "Filter by category",
  all: "All",
  general: "General",
  text: "Memory text",
  save: "Save",
  cancel: "Cancel",
  pause: "Pause",
  resume: "Resume",
  forget: "Forget",
  empty: "Nothing remembered yet.",
  add: "New memory",
  placeholder: "What should it remember?",
  category: "Category",
  submit: "Add",
  source: "You added",
  today: mpToday,
  forgotten: (text) => `Forgotten: “${text}”`,
  undo: "Undo",
};

function mpToday(): string {
  return new Date().toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function mpId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `mp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function MemoryList({
  memories,
  onChange,
  onAdd,
  onEdit,
  onPause,
  onForget,
  onRestore,
  enabled,
  defaultEnabled = true,
  onEnabledChange,
  categories,
  maxHeight = 360,
  undoFor = 5000,
  action,
  labels,
  className,
}: MemoryListProps) {
  const words = { ...LABELS, ...labels };
  const [inner, setInner] = useState<MemoryItem[]>(memories);
  const [innerOn, setInnerOn] = useState(defaultEnabled);
  const [filter, setFilter] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(
    null,
  );
  const [newOpen, setNewOpen] = useState(false);
  const [newText, setNewText] = useState("");
  const [newCat, setNewCat] = useState("");
  const [tray, setTray] = useState<{ memory: MemoryItem; index: number } | null>(
    null,
  );
  const trayTimer = useRef<number | undefined>(undefined);
  const editTextRef = useRef<HTMLTextAreaElement>(null);
  const newInputRef = useRef<HTMLInputElement>(null);

  const list = onChange !== undefined ? memories : inner;
  const on = enabled ?? innerOn;

  function commit(next: MemoryItem[]) {
    if (onChange !== undefined) onChange(next);
    else setInner(next);
  }

  useEffect(() => {
    if (tray === null) return;
    trayTimer.current = window.setTimeout(
      () => setTray(null),
      undoFor,
    );
    return () => window.clearTimeout(trayTimer.current);
  }, [tray, undoFor]);

  const editingId = editing?.id;
  useEffect(() => {
    const box = editTextRef.current;
    if (editingId === undefined || box === null) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }, [editingId]);

  useEffect(() => {
    if (newOpen) newInputRef.current?.focus();
  }, [newOpen]);

  const cats = useMemo(() => {
    const seen: string[] = [...(categories ?? [])];
    for (const m of list) {
      if (!seen.includes(m.category)) seen.push(m.category);
    }
    return seen.length > 0 ? seen : [words.general];
  }, [categories, list, words.general]);
  const shownCat = filter !== null && cats.includes(filter) ? filter : null;
  const addCat = cats.includes(newCat) ? newCat : (shownCat ?? cats[0]);

  const visible = useMemo(
    () => (shownCat === null ? list : list.filter((m) => m.category === shownCat)),
    [shownCat, list],
  );

  const groups = useMemo(() => {
    const byCat = new Map<string, MemoryItem[]>();
    for (const m of visible) {
      const arr = byCat.get(m.category);
      if (arr) arr.push(m);
      else byCat.set(m.category, [m]);
    }
    return cats
      .filter((c) => byCat.has(c))
      .map((c) => ({ category: c, items: byCat.get(c) ?? [] }));
  }, [cats, visible]);

  function flipEnabled() {
    const next = !on;
    if (enabled === undefined) setInnerOn(next);
    onEnabledChange?.(next);
  }

  function saveEdit(id: string) {
    const text = editing?.text.trim() ?? "";
    if (text === "") return;
    if (text !== list.find((m) => m.id === id)?.text) {
      commit(list.map((m) => (m.id === id ? { ...m, text } : m)));
      onEdit?.(id, text);
    }
    setEditing(null);
  }

  function pause(id: string) {
    const m = list.find((x) => x.id === id);
    if (m === undefined) return;
    const paused = !(m.paused ?? false);
    commit(list.map((x) => (x.id === id ? { ...x, paused } : x)));
    onPause?.(id, paused);
  }

  function forget(id: string) {
    const index = list.findIndex((m) => m.id === id);
    if (index < 0) return;
    const memory = list[index];
    if (memory === undefined) return;
    commit(list.filter((m) => m.id !== id));
    onForget?.(id);
    setTray({ memory, index });
  }

  function undo() {
    if (tray === null) return;
    const { memory, index } = tray;
    const next = list.slice();
    next.splice(Math.min(index, next.length), 0, memory);
    commit(next);
    onRestore?.(memory);
    setTray(null);
  }

  function addMemory() {
    const text = newText.trim();
    if (text === "") return;
    const memory: MemoryItem = {
      id: mpId(),
      text,
      category: addCat,
      source: words.source,
      date: words.today(),
    };
    commit([...list, memory]);
    onAdd?.(memory);
    setNewText("");
    setNewOpen(false);
  }

  return (
    <div className={cn("ui-mpnl", className)}>
      <style href="ui-mpnl" precedence="default">{MP_CSS}</style>
      <div className="ui-mpnl__root">
        <div className="ui-mpnl__head">
          <span className="ui-mpnl__title">{words.title}</span>
          <span className="ui-mpnl__count">
            {words.count(list.length)}
          </span>
          <span className="ui-mpnl__switch">
            <span className="ui-mpnl__switchlabel">{words.use}</span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={words.use}
              className={cn(
                "ui-mpnl__switchbtn",
                on && "ui-mpnl__switchbtn--on",
              )}
              onClick={flipEnabled}
            >
              <span className="ui-mpnl__knob" />
            </button>
          </span>
        </div>

        {cats.length > 1 && (
          <div className="ui-mpnl__filters" role="group" aria-label={words.filter}>
            <button
              type="button"
              className={cn(
                "ui-mpnl__chip",
                shownCat === null && "ui-mpnl__chip--on",
              )}
              aria-pressed={shownCat === null}
              onClick={() => setFilter(null)}
            >
              {words.all}
            </button>
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                className={cn(
                  "ui-mpnl__chip",
                  shownCat === c && "ui-mpnl__chip--on",
                )}
                aria-pressed={shownCat === c}
                onClick={() => setFilter(shownCat === c ? null : c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        <div
          className="ui-mpnl__list"
          inert={!on}
          style={{ maxHeight, opacity: on ? 1 : 0.45 }}
        >
          {groups.map((g) => (
            <div key={g.category} className="ui-mpnl__group">
              <span className="ui-mpnl__gh">{g.category}</span>
              {g.items.map((m) => {
                const paused = m.paused ?? false;
                const isEditing = editing?.id === m.id;
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "ui-mpnl__item",
                      paused && "ui-mpnl__item--paused",
                    )}
                  >
                    {isEditing && editing !== null ? (
                      <span className="ui-mpnl__edit">
                        <textarea
                          ref={editTextRef}
                          className="ui-mpnl__editarea"
                          aria-label={words.text}
                          rows={2}
                          value={editing.text}
                          onChange={(e) =>
                            setEditing({ ...editing, text: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                              e.preventDefault();
                              saveEdit(m.id);
                            }
                            if (e.key === "Escape" && !e.nativeEvent.isComposing) setEditing(null);
                          }}
                        />
                        <span className="ui-mpnl__editacts">
                          <button
                            type="button"
                            className="ui-mpnl__save"
                            disabled={editing.text.trim() === ""}
                            onClick={() => saveEdit(m.id)}
                          >
                            <Check size={10} aria-hidden="true" />
                            {words.save}
                          </button>
                          <button
                            type="button"
                            className="ui-mpnl__cancel"
                            onClick={() => setEditing(null)}
                          >
                            <X size={10} aria-hidden="true" />
                            {words.cancel}
                          </button>
                        </span>
                      </span>
                    ) : (
                      <>
                        <span className="ui-mpnl__top">
                          <button
                            type="button"
                            className="ui-mpnl__text"
                            onClick={() => setEditing({ id: m.id, text: m.text })}
                            title={words.text}
                          >
                            {m.text}
                          </button>
                          <span className="ui-mpnl__acts">
                            <button
                              type="button"
                              className="ui-mpnl__act"
                              aria-label={paused ? words.resume : words.pause}
                              title={paused ? words.resume : words.pause}
                              onClick={() => pause(m.id)}
                            >
                              {paused ? (
                                <Play size={11} aria-hidden="true" />
                              ) : (
                                <Pause size={11} aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              className="ui-mpnl__act ui-mpnl__act--danger"
                              aria-label={words.forget}
                              title={words.forget}
                              onClick={() => forget(m.id)}
                            >
                              <Trash2 size={11} aria-hidden="true" />
                            </button>
                          </span>
                        </span>
                        {(m.source !== undefined || m.date !== undefined) && (
                          <span className="ui-mpnl__meta">
                            {m.source !== undefined && <span>{m.source}</span>}
                            {m.source !== undefined && m.date !== undefined && (
                              <span>·</span>
                            )}
                            {m.date !== undefined && <span>{m.date}</span>}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          {groups.length === 0 && (
            <span className="ui-mpnl__meta">{words.empty}</span>
          )}

          {newOpen ? (
            <span className="ui-mpnl__new">
              <input
                ref={newInputRef}
                className="ui-mpnl__newinput"
                aria-label={words.add}
                placeholder={words.placeholder}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) addMemory();
                  if (e.key === "Escape" && !e.nativeEvent.isComposing) setNewOpen(false);
                }}
              />
              <span className="ui-mpnl__newrow">
                <select
                  className="ui-mpnl__newcat"
                  value={addCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  aria-label={words.category}
                >
                  {cats.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="ui-mpnl__add"
                  disabled={newText.trim() === ""}
                  onClick={addMemory}
                >
                  <Plus size={10} aria-hidden="true" />
                  {words.submit}
                </button>
              </span>
            </span>
          ) : (
            on && (
              <button
                type="button"
                className="ui-mpnl__newbtn"
                onClick={() => setNewOpen(true)}
              >
                <Plus size={12} aria-hidden="true" />
                {words.add}
              </button>
            )
          )}
        </div>

        {(tray !== null || action !== undefined) && (
        <div className="ui-mpnl__tray">
          {tray !== null ? (
            <>
              <span className="ui-mpnl__traymsg">
                {words.forgotten(`${tray.memory.text.slice(0, 28)}${tray.memory.text.length > 28 ? "…" : ""}`)}
              </span>
              <button type="button" className="ui-mpnl__undo" onClick={undo}>
                <Undo2 size={11} aria-hidden="true" />
                {words.undo}
              </button>
            </>
          ) : (
            action !== undefined && (
              <button
                type="button"
                className="ui-mpnl__action"
                onClick={action.onClick}
              >
                {action.label}
              </button>
            )
          )}
        </div>
        )}
      </div>
    </div>
  );
}
