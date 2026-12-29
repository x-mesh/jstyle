"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RadarAgent = {
  id: string;
  name: string;
  model?: string;
  avatar?: ReactNode;
  status?: "running" | "done";
};

export type RadarEdit = {
  agentId: string;
  lines: [number, number];
  summary?: string;
  active?: boolean;
};

export type RadarFile = {
  path: string;
  edits: RadarEdit[];
};

export type EditOverlapProps = {
  agents: RadarAgent[];
  files: RadarFile[];
  title?: string;
  resolved?: Record<string, string>;
  onResolve?: (path: string, agentId: string) => void;
  onMerge?: () => void;
  labels?: Partial<EditOverlapLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type EditOverlapLabels = {
  title: string;
  files: (n: number) => string;
  conflicts: (n: number) => string;
  merge: string;
  file: string;
  status: Record<"running" | "done", string>;
  lines: (from: number, to: number) => string;
  writing: string;
  picked: string;
  none: string;
  ready: string;
  waiting: string;
  left: (n: number) => string;
};

const LABELS: EditOverlapLabels = {
  title: "Parallel work",
  files: (n) => `${n} ${n === 1 ? "file" : "files"}`,
  conflicts: (n) => `${n} ${n === 1 ? "conflict" : "conflicts"}`,
  merge: "Merge",
  file: "File",
  status: { running: "Running", done: "Done" },
  lines: (from, to) => `L${from}–${to}`,
  writing: "writing…",
  picked: "picked",
  none: "No conflicts. Every file has one author.",
  ready: "All conflicts settled. Ready to merge.",
  waiting: "All conflicts settled. Waiting for the agents to finish.",
  left: (n) => `${n} ${n === 1 ? "conflict" : "conflicts"} left to settle`,
};

function markCells(id: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cells: number[] = [];
  for (let i = 0; i < 16; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    cells.push(((h >>> 16) & 1) as number);
  }
  return cells;
}

const CR_CSS = `
.ui-cdr, .ui-cdr * { box-sizing: border-box; }
:where(.ui-cdr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cdr {
  width: 100%;
  --ui-cdr-surface: var(--jk-surface, #ffffff);
  --ui-cdr-soft: var(--jk-fill, #f4f4f5);
  --ui-cdr-border: var(--jk-line-strong, #e4e4e7);
  --ui-cdr-ink: var(--jk-ink, #18181b);
  --ui-cdr-muted: var(--jk-sub, #71717a);
  --ui-cdr-focus: var(--jk-focus, #2563eb);
  --ui-cdr-blue: var(--jk-blue, #2563eb);
  --ui-cdr-green: var(--jk-green-text, #15803d);
  --ui-cdr-green-fill: var(--jk-green, #0abe3a);
  --ui-cdr-green-soft: var(--jk-p-f3fbf4, #f3fbf4);
  --ui-cdr-amber: var(--jk-warm-text, #b45309);
  --ui-cdr-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cdr-amber-soft: var(--jk-p-fffcf2, #fffcf2);
  --ui-cdr-primary: var(--jk-primary, #18181b);
  --ui-cdr-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cdr {
  --ui-cdr-surface: var(--jk-surface, #18181b);
  --ui-cdr-soft: var(--jk-fill, #27272a);
  --ui-cdr-border: var(--jk-line-strong, #3f3f46);
  --ui-cdr-ink: var(--jk-ink, #fafafa);
  --ui-cdr-muted: var(--jk-sub, #a1a1aa);
  --ui-cdr-focus: var(--jk-focus, #60a5fa);
  --ui-cdr-blue: var(--jk-blue, #60a5fa);
  --ui-cdr-green: var(--jk-green-text, #4ade80);
  --ui-cdr-green-fill: var(--jk-green, #0abe3a);
  --ui-cdr-green-soft: var(--jk-p-f3fbf4, #212722);
  --ui-cdr-amber: var(--jk-warm-text, #fbbf24);
  --ui-cdr-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cdr-amber-soft: var(--jk-p-fffcf2, #23211a);
  --ui-cdr-primary: var(--jk-primary, #fafafa);
  --ui-cdr-on-primary: var(--jk-on-primary, #18181b);
}
.ui-cdr {
  --ui-cdr-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  display: block;
  width: 100%;
  box-sizing: border-box;
  color: var(--ui-cdr-ink);
  font-family: ui-sans-serif, system-ui, sans-serif;
  background: var(--ui-cdr-surface);
  border: 1px solid var(--ui-cdr-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
}
.ui-cdr__bar {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 12px; border-bottom: 1px solid var(--ui-cdr-border);
}
.ui-cdr__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-cdr__barmeta { font-size: var(--jk-text-caption, 11px); color: var(--ui-cdr-muted); }
.ui-cdr .ui-cdr__merge {
  margin-left: auto; display: inline-flex; align-items: center; gap: 5px;
  font-size: var(--jk-text-small, 12.5px); font-weight: 600; border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 10px;
  border: 1px solid var(--ui-cdr-border); background: var(--ui-cdr-soft); color: var(--ui-cdr-muted);
  cursor: not-allowed;
}
.ui-cdr .ui-cdr__merge--on {
  cursor: pointer; border-color: transparent; background: var(--ui-cdr-ink); color: var(--ui-cdr-surface);
}
.ui-cdr__merge svg { width: 13px; height: 13px; }
.ui-cdr__grid { display: grid; overflow-x: auto; }
.ui-cdr__hcell {
  display: flex; align-items: center; gap: 5px; padding: 6px 8px;
  border-bottom: 1px solid var(--ui-cdr-border); background: var(--ui-cdr-soft);
  font-size: var(--jk-text-caption, 11px); font-weight: 650; min-width: 0;
}
.ui-cdr__hcell--corner {
  font-size: var(--jk-text-caption, 11px); font-weight: 650; text-transform: uppercase; letter-spacing: 0.05em;
  color: var(--ui-cdr-muted);
}
.ui-cdr__pix { display: grid; grid-template-columns: repeat(4, 3px); grid-auto-rows: 3px; gap: 1px; flex: none; }
.ui-cdr__pix i { border-radius: 0.5px; }
.ui-cdr__hname { flex: none; max-width: 80px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cdr__hsub { font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-cdr-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cdr__hdot { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); flex: none; background: var(--ui-cdr-muted); }
.ui-cdr__hdot--running { background: var(--ui-cdr-blue); animation: ui-cdr-pulse 1.4s ease-in-out infinite; }
@keyframes ui-cdr-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-cdr__row { display: contents; }
.ui-cdr__cell {
  padding: 5px 8px; border-bottom: 1px solid var(--ui-cdr-border);
  min-width: 0; display: flex; flex-direction: column; gap: 4px; justify-content: center;
}
.ui-cdr__row:last-child .ui-cdr__cell { border-bottom: none; }
.ui-cdr__path {
  font-family: inherit; font-size: var(--jk-text-caption, 11px); overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap;
}
.ui-cdr__row--conflict .ui-cdr__cell { background: var(--ui-cdr-amber-soft); }
.ui-cdr .ui-cdr__edit {
  display: flex; flex-direction: column; gap: 3px; width: 100%;
  border: 1px solid var(--ui-cdr-border); border-radius: var(--jk-radius-s, 8px); padding: 4px 7px;
  background: var(--ui-cdr-surface); text-align: left; cursor: default;
  font: inherit; color: inherit;
}
.ui-cdr .ui-cdr__row--conflict .ui-cdr__edit { cursor: pointer; }
.ui-cdr .ui-cdr__edit:hover { border-color: color-mix(in srgb, var(--ui-cdr-primary) 45%, var(--ui-cdr-border)); }
.ui-cdr .ui-cdr__edit:focus-visible { outline: 2px solid var(--ui-cdr-focus); outline-offset: 1px; }
.ui-cdr__lines { font-family: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-cdr-muted); }
.ui-cdr__sum { font-size: var(--jk-text-caption, 11px); line-height: 1.4; }
.ui-cdr__sum--shim {
  color: transparent; border-radius: 3px;
  background: linear-gradient(90deg, var(--ui-cdr-soft) 25%, var(--ui-cdr-border) 50%, var(--ui-cdr-soft) 75%);
  background-size: 200% 100%; animation: ui-cdr-shim 1.2s linear infinite;
}
@keyframes ui-cdr-shim { to { background-position: -200% 0; } }
.ui-cdr__pick {
  display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 650;
  color: var(--ui-cdr-green);
}
.ui-cdr__pick svg { width: 11px; height: 11px; }
.ui-cdr .ui-cdr__edit--picked { border-color: color-mix(in srgb, var(--ui-cdr-green-fill) 55%, var(--ui-cdr-border)); background: var(--ui-cdr-green-soft); }
.ui-cdr__empty { font-size: var(--jk-text-caption, 11px); color: var(--ui-cdr-muted);  }
.ui-cdr__foot {
  display: flex; align-items: center; gap: 6px; padding: 6px 12px;
  border-top: 1px solid var(--ui-cdr-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-cdr-muted);
}
.ui-cdr__footdot { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cdr-amber-fill); flex: none; }
.ui-cdr__footdot--ok { background: var(--ui-cdr-green-fill); }
@media (prefers-reduced-motion: reduce) {
  .ui-cdr__hdot--running { animation: none; }
  .ui-cdr__sum--shim { animation: none; }
}
`;

const MERGE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="6" cy="6" r="2.5" />
    <circle cx="6" cy="18" r="2.5" />
    <circle cx="18" cy="12" r="2.5" />
    <path d="M6 8.5 v7" />
    <path d="M6 15.5 C6 12 9 12 15.5 12" />
  </svg>
);

const CHECK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 12.5 L9.5 18 L20 6.5" />
  </svg>
);

export function EditOverlap({
  agents,
  files,
  title,
  resolved: resolvedProp,
  onResolve,
  onMerge,
  labels,
  className,
}: EditOverlapProps) {
  const words = { ...LABELS, ...labels };
  const [resolvedInner, setResolvedInner] = useState<Record<string, string>>({});
  const resolved = resolvedProp ?? resolvedInner;

  const conflicts = useMemo(() => files.filter((f) => new Set(f.edits.map((e) => e.agentId)).size > 1), [files]);
  const pickedOf = (f: RadarFile) => f.edits.find((e) => e.agentId === resolved[f.path])?.agentId;
  const unsettled = conflicts.filter((f) => pickedOf(f) === undefined);
  const allDone = agents.every((a) => (a.status ?? "done") === "done");
  const canMerge = onMerge !== undefined && unsettled.length === 0 && allDone;

  const gridCols = `minmax(150px, 1.3fr) repeat(${agents.length}, minmax(136px, 1fr))`;

  const pick = (path: string, agentId: string) => {
    setResolvedInner((r) => ({ ...r, [path]: agentId }));
    onResolve?.(path, agentId);
  };

  return (
    <div className={cn("ui-cdr", className)}>
      <style href="ui-cdr" precedence="default">{CR_CSS}</style>
      <div className="ui-cdr__bar">
        <span className="ui-cdr__title">{title ?? words.title}</span>
        <span className="ui-cdr__barmeta">
          {words.files(files.length)}{conflicts.length > 0 && ` · ${words.conflicts(conflicts.length)}`}
        </span>
        <button type="button" className={cn("ui-cdr__merge", canMerge && "ui-cdr__merge--on")} disabled={!canMerge} onClick={() => onMerge?.()}>
          {MERGE_ICON}
          {words.merge}
        </button>
      </div>
      <div className="ui-cdr__grid" style={{ gridTemplateColumns: gridCols }}>
        <div className="ui-cdr__hcell ui-cdr__hcell--corner">{words.file}</div>
        {agents.map((a) => (
          <div key={a.id} className="ui-cdr__hcell">
            {a.avatar !== undefined ? a.avatar : (
              <span className="ui-cdr__pix" aria-hidden>
                {markCells(a.id).map((v, i) => (
                  <i key={i} style={{ background: v === 1 ? "var(--ui-cdr-blue)" : "transparent" }} />
                ))}
              </span>
            )}
            <span className="ui-cdr__hname">{a.name}</span>
            {a.model !== undefined && <span className="ui-cdr__hsub">{a.model}</span>}
            <span className={cn("ui-cdr__hdot", (a.status ?? "done") === "running" && "ui-cdr__hdot--running")} role="img" aria-label={words.status[a.status ?? "done"]} title={words.status[a.status ?? "done"]} />
          </div>
        ))}
        {files.map((f) => {
          const isConflict = new Set(f.edits.map((e) => e.agentId)).size > 1;
          const picked = isConflict ? pickedOf(f) : undefined;
          return (
            <div key={f.path} className={cn("ui-cdr__row", isConflict && "ui-cdr__row--conflict")}>
              <div className="ui-cdr__cell">
                <span className="ui-cdr__path" title={f.path}>{f.path}</span>
              </div>
              {agents.map((a) => {
                const edits = f.edits.filter((e) => e.agentId === a.id);
                if (edits.length === 0) {
                  return (
                    <div key={a.id} className="ui-cdr__cell">
                      <span className="ui-cdr__empty">—</span>
                    </div>
                  );
                }
                const isPicked = picked === a.id;
                return (
                  <div key={a.id} className="ui-cdr__cell">
                    {edits.map((edit, i) => (
                    <button
                      key={i}
                      type="button"
                      className={cn("ui-cdr__edit", isPicked && "ui-cdr__edit--picked")}
                      disabled={!isConflict}
                      onClick={() => isConflict && pick(f.path, a.id)}
                      aria-pressed={isConflict ? isPicked : undefined}
                    >
                      <span className="ui-cdr__lines">{words.lines(edit.lines[0], edit.lines[1])}</span>
                      {edit.summary !== undefined ? (
                        edit.active === true ? <span className="ui-cdr__sum ui-cdr__sum--shim">{edit.summary}</span> : <span className="ui-cdr__sum">{edit.summary}</span>
                      ) : edit.active === true ? <span className="ui-cdr__sum ui-cdr__sum--shim">{words.writing}</span> : null}
                      {isPicked && <span className="ui-cdr__pick">{CHECK} {words.picked}</span>}
                    </button>
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="ui-cdr__foot">
        <span className={cn("ui-cdr__footdot", unsettled.length === 0 && "ui-cdr__footdot--ok")} />
        {conflicts.length === 0
          ? words.none
          : unsettled.length === 0
            ? allDone
              ? words.ready
              : words.waiting
            : words.left(unsettled.length)}
      </div>
    </div>
  );
}
