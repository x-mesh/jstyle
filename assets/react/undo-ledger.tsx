"use client";

import { useEffect, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type LedgerEntry = {
  id: string;
  action: string;
  target?: string;
  system: string;
  icon?: ReactNode;
  at: number;
  change?: [string, string];
  detail?: string;
  reversible?: boolean;
  dependsOn?: string[];
};

export interface UndoLedgerProps {
  entries: LedgerEntry[];
  agent?: string;
  now?: number;
  undone?: string[];
  defaultUndone?: string[];
  onUndo?: (ids: string[]) => void;
  onRedo?: (ids: string[]) => void;
  pointAt?: string | null;
  labels?: Partial<UndoLedgerLabels>;
  className?: string;
}

function relTime(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

/** Every text the component writes itself. */
export type UndoLedgerLabels = {
  title: string;
  by: (agent: string) => string;
  changes: (n: number, undone: number) => string;
  ago: (ms: number) => string;
  undone: string;
  cantUndo: string;
  undo: string;
  redo: string;
  supports: (names: string, stuck: boolean) => string;
  buildsOn: (names: string) => string;
  alone: string;
};

const LABELS: UndoLedgerLabels = {
  title: "Ledger",
  by: (agent) => `by ${agent}`,
  changes: (n, undone) => `${n} changes${undone > 0 ? ` · ${undone} undone` : ""}`,
  ago: relTime,
  undone: "undone",
  cantUndo: "Can’t undo",
  undo: "Undo",
  redo: "Redo",
  supports: (names, stuck) => `Builds on it: ${names}${stuck ? ", and some can’t be undone" : ""}.`,
  buildsOn: (names) => `Builds on: ${names}.`,
  alone: "Nothing builds on it and it can’t be undone.",
};

function useLedgerNow(now: number | undefined) {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (now !== undefined) return;
    const id = window.setInterval(() => setTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [now]);
  return now ?? tick;
}

function dependentsMap(entries: LedgerEntry[]) {
  const m = new Map<string, string[]>();
  for (const e of entries) {
    for (const d of e.dependsOn ?? []) {
      const list = m.get(d);
      if (list) list.push(e.id);
      else m.set(d, [e.id]);
    }
  }
  return m;
}

function closure(
  start: string[],
  map: Map<string, string[]>,
  ok: (id: string) => boolean,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const stack = [...start];
  while (stack.length > 0) {
    const id = stack.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    for (const d of map.get(id) ?? []) {
      if (!seen.has(d) && ok(d)) stack.push(d);
    }
  }
  return out;
}

const ALGL_CSS = `
.ui-algl, .ui-algl * { box-sizing: border-box; }
:where(.ui-algl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-algl {
  width: 100%;
  --ui-algl-surface: var(--jk-surface, #ffffff);
  --ui-algl-border: var(--jk-line-strong, #e4e4e7);
  --ui-algl-ink: var(--jk-ink, #18181b);
  --ui-algl-muted: var(--jk-sub, #71717a);
  --ui-algl-focus: var(--jk-focus, #2563eb);
  --ui-algl-blue: var(--jk-blue, #2563eb);
  --ui-algl-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-algl-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-algl {
  --ui-algl-surface: var(--jk-surface, #18181b);
  --ui-algl-border: var(--jk-line-strong, #3f3f46);
  --ui-algl-ink: var(--jk-ink, #fafafa);
  --ui-algl-muted: var(--jk-sub, #a1a1aa);
  --ui-algl-focus: var(--jk-focus, #60a5fa);
  --ui-algl-blue: var(--jk-blue, #60a5fa);
  --ui-algl-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-algl-red: var(--jk-red-text, #f87171);
}
.ui-algl {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ui-algl-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-algl-surface);
  color: var(--ui-algl-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-algl__bar {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-algl-border);
}
.ui-algl__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-algl__agent { font-size: var(--jk-text-caption, 11px); color: var(--ui-algl-muted); }
.ui-algl__count { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-algl-muted); }
.ui-algl__list { display: flex; flex-direction: column; }
.ui-algl__row {
  position: relative;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) auto;
  gap: 8px;
  align-items: start;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-algl-border);
}
.ui-algl__row:last-child { border-bottom: none; border-radius: 0 0 var(--jk-radius-l, 12px) var(--jk-radius-l, 12px); }
.ui-algl__row--up { background: var(--ui-algl-blue-soft); }
.ui-algl__row--lit { background: var(--ui-algl-blue-soft); }
.ui-algl__row--lit::before,
.ui-algl__row--up::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--ui-algl-blue);
  opacity: 0;
}
.ui-algl__row--lit::before, .ui-algl__row--up::before { opacity: 1; }
.ui-algl__row--undone .ui-algl__action { text-decoration: line-through; color: var(--ui-algl-muted); }
.ui-algl__row--undone :is(.ui-algl__icon, .ui-algl__main) { opacity: 0.62; }
.ui-algl__icon {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: var(--jk-radius-s, 8px);
  border: 1px solid var(--ui-algl-border);
  background: var(--ui-algl-surface);
  font-size: var(--jk-text-small, 12.5px);
  color: var(--ui-algl-muted);
}
.ui-algl__main { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ui-algl__action { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-algl__target { font-size: var(--jk-text-caption, 11px); color: var(--ui-algl-muted); }
.ui-algl__change { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); flex-wrap: wrap; }
.ui-algl__before { color: var(--ui-algl-muted); text-decoration: line-through; }
.ui-algl__after { font-weight: 550; }
.ui-algl__arrow { color: var(--ui-algl-muted); }
.ui-algl__detail { font-size: var(--jk-text-caption, 11px); color: var(--ui-algl-muted); }
.ui-algl__sub { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ui-algl__sys {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-algl-border);
  color: var(--ui-algl-muted);
}
.ui-algl__when { font-size: var(--jk-text-caption, 11px); color: var(--ui-algl-muted); font-variant-numeric: tabular-nums; }
.ui-algl__badge {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  padding: 1px 6px;
  border-radius: var(--jk-radius-pill, 999px);
  color: var(--ui-algl-muted);
  border: 1px dashed var(--ui-algl-border);
}
.ui-algl__cant { font-size: var(--jk-text-caption, 11px); color: var(--ui-algl-red); }
.ui-algl__acts { display: flex; align-items: center; gap: 5px; }
.ui-algl .ui-algl__btn {
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  min-height: 24px; padding: 0 8px;
  border-radius: var(--jk-radius-xs, 6px);
  cursor: pointer;
  border: 1px solid var(--ui-algl-border);
  background: var(--ui-algl-surface);
  color: var(--ui-algl-ink);
  white-space: nowrap;
}
.ui-algl .ui-algl__btn:hover { border-color: var(--ui-algl-ink); }
.ui-algl .ui-algl__btn:focus-visible { outline: 2px solid var(--ui-algl-focus); outline-offset: 1px; }
.ui-algl .ui-algl__btn--redo { color: var(--ui-algl-blue); border-color: color-mix(in srgb, var(--ui-algl-blue) 45%, var(--ui-algl-border)); }
.ui-algl__note {
  position: absolute;
  right: 16px;
  /* Below this row's own button and clear of the next row's */
  top: 43px;
  z-index: 5;
  display: none;
  pointer-events: none;
  width: max-content;
  max-width: 340px;
  padding: 4px 8px;
  border: 1px solid var(--ui-algl-border);
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-algl-surface);
  box-shadow: 0 4px 14px rgb(0 0 0 / 0.1);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-algl-muted);
  line-height: 1.45;
}
.ui-algl__row:hover .ui-algl__note,
.ui-algl__row:focus-within .ui-algl__note { display: block; }
.ui-algl__acts:empty + .ui-algl__note { top: 10px; }
@media (max-width: 560px) {
  .ui-algl__note { position: static; grid-column: 2 / -1; width: auto; box-shadow: none; }
}
`;

export function UndoLedger({
  entries,
  agent,
  now,
  undone,
  defaultUndone,
  onUndo,
  onRedo,
  pointAt,
  labels,
  className,
}: UndoLedgerProps) {
  const text = { ...LABELS, ...labels };
  const t = useLedgerNow(now);
  const [innerUndone, setInnerUndone] = useState<string[]>(defaultUndone ?? []);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const undoneSet = new Set(undone ?? innerUndone);

  const sorted = [...entries].sort((a, b) => b.at - a.at);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const names = (ids: string[]) => ids.map((id) => byId.get(id)?.action ?? id).join(", ");
  const dep = dependentsMap(entries);

  const litId = pointAt ?? hoverId;
  const litUp = new Set(
    litId ? closure([litId], dep, (id) => byId.has(id)).filter((id) => id !== litId) : [],
  );

  const commit = (ids: string[], add: boolean) => {
    setInnerUndone((cur) => {
      const base = undone ?? cur;
      return add
        ? [...new Set([...base, ...ids])]
        : base.filter((i) => !ids.includes(i));
    });
  };

  const undoOf = (entry: LedgerEntry) =>
    closure([entry.id], dep, (id) => byId.has(id)).filter((id) => !undoneSet.has(id));

  // A change can come back only on top of what it builds on
  const base = new Map(entries.map((e) => [e.id, e.dependsOn ?? []]));
  const redoOf = (entry: LedgerEntry) =>
    closure(closure([entry.id], dep, (id) => undoneSet.has(id)), base, (id) => undoneSet.has(id));

  const undoneCount = sorted.filter((e) => undoneSet.has(e.id)).length;

  return (
    <section className={cn("ui-algl", className)} aria-label={text.title}>
      <style href="ui-algl" precedence="default">
        {ALGL_CSS}
      </style>
      <div className="ui-algl__bar">
        <span className="ui-algl__title">{text.title}</span>
        {agent && <span className="ui-algl__agent">{text.by(agent)}</span>}
        <span className="ui-algl__count">
          {text.changes(sorted.length, undoneCount)}
        </span>
      </div>
      <div className="ui-algl__list">
        {sorted.map((entry) => {
          const isUndone = undoneSet.has(entry.id);
          const reversible = entry.reversible !== false;
          const buildsOn = (entry.dependsOn ?? []).filter((id) => byId.has(id));
          const upIds = closure([entry.id], dep, (id) => byId.has(id)).filter(
            (id) => id !== entry.id,
          );
          const stuck = upIds.some((id) => !undoneSet.has(id) && byId.get(id)?.reversible === false);
          const cantUndo = !isUndone && (!reversible || stuck);
          const lit = litId === entry.id;
          const up = litUp.has(entry.id);
          return (
            <div
              key={entry.id}
              className={cn(
                "ui-algl__row",
                isUndone && "ui-algl__row--undone",
                lit && "ui-algl__row--lit",
                up && "ui-algl__row--up",
              )}
              onMouseEnter={() => setHoverId(entry.id)}
              onMouseLeave={() => setHoverId((h) => (h === entry.id ? null : h))}
            >
              <span className="ui-algl__icon" aria-hidden>
                {entry.icon ?? entry.system.slice(0, 1).toUpperCase()}
              </span>
              <div className="ui-algl__main">
                <span className="ui-algl__action">
                  {entry.action}
                  {entry.target ? ` · ${entry.target}` : ""}
                </span>
                {entry.change && (
                  <span className="ui-algl__change">
                    <span className="ui-algl__before">{entry.change[0]}</span>
                    <span className="ui-algl__arrow" aria-hidden>→</span>
                    <span className="ui-algl__after">{entry.change[1]}</span>
                  </span>
                )}
                {!entry.change && entry.detail && (
                  <span className="ui-algl__detail">{entry.detail}</span>
                )}
                <span className="ui-algl__sub">
                  <span className="ui-algl__sys">{entry.system}</span>
                  <span className="ui-algl__when">{text.ago(Math.max(0, t - entry.at))}</span>
                  {isUndone && <span className="ui-algl__badge">{text.undone}</span>}
                  {cantUndo && <span className="ui-algl__cant">{text.cantUndo}</span>}
                </span>
              </div>
              <div className="ui-algl__acts">
                {isUndone ? (
                  onRedo && (
                    <button
                      type="button"
                      className="ui-algl__btn ui-algl__btn--redo"
                      onClick={() => {
                        const ids = redoOf(entry);
                        commit(ids, false);
                        onRedo(ids);
                      }}
                    >
                      {text.redo}
                    </button>
                  )
                ) : !cantUndo && onUndo ? (
                  <button
                    type="button"
                    className="ui-algl__btn"
                    onClick={() => {
                      const ids = undoOf(entry);
                      commit(ids, true);
                      onUndo(ids);
                    }}
                  >
                    {text.undo}
                  </button>
                ) : null}
              </div>
              {(upIds.length > 0 || buildsOn.length > 0 || !reversible) && <span className="ui-algl__note" role="note">
                {upIds.length > 0 && <span>{text.supports(names(upIds), upIds.some((id) => byId.get(id)?.reversible === false))}</span>}
                {buildsOn.length > 0 && <span> {text.buildsOn(names(buildsOn))}</span>}
                {upIds.length === 0 && buildsOn.length === 0 && !reversible && (
                  <span>{text.alone}</span>
                )}
              </span>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
