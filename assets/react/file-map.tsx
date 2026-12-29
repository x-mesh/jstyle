"use client";

import { useMemo, useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const GitBranch = (props: IconProps) => <Icon {...props}><path d="M15 6a9 9 0 0 0-9 9V3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RepoEdit {
  /** Id of the agent that made the edit. */
  agent: string;
  added?: number;
  removed?: number;
}

export interface RepoFile {
  path: string;
  /** Lines of code — its area on the map. */
  lines: number;
  /** Per file, oldest first. The last one's agent tints the file; the counts are added up. */
  edits?: RepoEdit[];
}

export interface RepoAgent {
  id: string;
  name: string;
  /** Overrides the palette color. */
  color?: string;
  /** File it is at. */
  file?: string;
  action?: "edit" | "read";
  task?: string;
}

export interface FileMapProps {
  /** A path given twice shows once. */
  files: RepoFile[];
  agents: RepoAgent[];
  title?: string;
  branch?: string;
  /** How many folder levels group the files — 2 by default. */
  depth?: number;
  labels?: Partial<FileMapLabels>;
  className?: string;
}

const RPM_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#ec4899", "#14b8a6", "#eab308"];

function rpmHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rpmPixelRows(seed: string): boolean[] {
  let h = rpmHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

const RPM_CSS = `
.ui-rpm, .ui-rpm * { box-sizing: border-box; }
:where(.ui-rpm :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rpm {
  width: 100%;
  --ui-rpm-surface: var(--jk-surface, #ffffff);
  --ui-rpm-border: var(--jk-line-strong, #e4e4e7);
  --ui-rpm-ink: var(--jk-ink, #18181b);
  --ui-rpm-muted: var(--jk-sub, #71717a);
  --ui-rpm-focus: var(--jk-focus, #2563eb);
  --ui-rpm-green: var(--jk-green-text, #15803d);
  --ui-rpm-amber: var(--jk-warm-text, #b45309);
  --ui-rpm-red: var(--jk-red-text, #c81e1e);
  --ui-rpm-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rpm {
  --ui-rpm-surface: var(--jk-surface, #18181b);
  --ui-rpm-border: var(--jk-line-strong, #3f3f46);
  --ui-rpm-ink: var(--jk-ink, #fafafa);
  --ui-rpm-muted: var(--jk-sub, #a1a1aa);
  --ui-rpm-focus: var(--jk-focus, #60a5fa);
  --ui-rpm-green: var(--jk-green-text, #4ade80);
  --ui-rpm-amber: var(--jk-warm-text, #fbbf24);
  --ui-rpm-red: var(--jk-red-text, #f87171);
  --ui-rpm-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-rpm {
  --ui-rpm-height: 320px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rpm-ink); font-size: var(--jk-text-small, 12.5px);
  width: 100%; max-width: 720px;
}
.ui-rpm__card {
  border: 1px solid var(--ui-rpm-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rpm-surface); overflow: hidden;
}
.ui-rpm__bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 10px;
  border-bottom: 1px solid var(--ui-rpm-border);
}
.ui-rpm__title { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-rpm__branch {
  display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px);
  color: var(--ui-rpm-muted); border: 1px solid var(--ui-rpm-border);
  border-radius: var(--jk-radius-pill, 999px); padding: 2px 7px;
}
.ui-rpm__legend { margin-left: auto; display: inline-flex; flex-wrap: wrap; gap: 4px 8px; }
.ui-rpm__leg { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-rpm-muted); }
.ui-rpm__legdot { width: 8px; height: 8px; border-radius: 2px; }
.ui-rpm__map {
  height: var(--ui-rpm-height); box-sizing: border-box; position: relative; padding: 4px;
  display: flex; flex-direction: column; gap: 5px; overflow: auto;
}
.ui-rpm__group { display: flex; flex-direction: column; gap: 4px; }
.ui-rpm__glabel {
  font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-rpm-muted);
  padding: 1px 2px;
}
.ui-rpm__row { display: flex; gap: 4px; }
.ui-rpm .ui-rpm__tile {
  position: relative; border-radius: var(--jk-radius-xs, 6px); min-width: 34px; min-height: 0; margin: 0;
  background: none; color: inherit; font-family: inherit; text-align: start;
  display: flex; flex-direction: column; justify-content: flex-end; padding: 4px;
  border: 1px solid var(--ui-rpm-border);
  overflow: hidden; cursor: pointer;
}
.ui-rpm .ui-rpm__tile:hover { border-color: var(--ui-rpm-ink); }
.ui-rpm .ui-rpm__tile[aria-pressed="true"] { border-color: var(--ui-rpm-ink); outline: 1px solid var(--ui-rpm-ink); }
.ui-rpm .ui-rpm__tile:focus-visible { outline: 2px solid var(--ui-rpm-focus); outline-offset: 1px; }
.ui-rpm__fname {
  font-size: var(--jk-text-caption, 11px); font-weight: 600; position: relative; z-index: 1;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-rpm__fmeta {
  display: flex; flex-wrap: wrap; column-gap: 3px;
  font-size: var(--jk-text-caption, 11px); line-height: 1.3; position: relative; z-index: 1; font-variant-numeric: tabular-nums;
}
.ui-rpm__add { color: var(--ui-rpm-green); }
.ui-rpm__del { color: var(--ui-rpm-red); }
.ui-rpm__sheen {
  position: absolute; inset: 0; z-index: 0;
  background: linear-gradient(105deg, transparent 30%, color-mix(in srgb, var(--ui-rpm-surface) 45%, transparent) 50%, transparent 70%);
  background-size: 220% 100%; animation: ui-rpm-sheen 2.2s ease-in-out infinite;
}
@keyframes ui-rpm-sheen { 0% { background-position: 120% 0; } 100% { background-position: -120% 0; } }
.ui-rpm .ui-rpm__tile--read { border: 1.5px dashed var(--ui-rpm-muted); }
.ui-rpm .ui-rpm__tile--clash { animation: ui-rpm-clash 1s ease-in-out infinite; }
@keyframes ui-rpm-clash { 0%, 100% { box-shadow: inset 0 0 0 2px var(--ui-rpm-amber-fill); } 50% { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ui-rpm-amber-fill) 45%, transparent); } }
.ui-rpm__here { position: absolute; top: 3px; right: 3px; z-index: 2; display: flex; gap: 3px; }
.ui-rpm__agent { display: grid; grid-template-columns: repeat(5, 3px); gap: 1px; }
.ui-rpm__px { width: 3px; height: 3px; }
.ui-rpm__detail { display: flex; flex-wrap: wrap; gap: 3px 8px; min-height: 32px; align-items: center; padding: 6px 10px; border-top: 1px solid var(--ui-rpm-border); font-size: var(--jk-text-caption, 11px); color: var(--ui-rpm-muted); }
.ui-rpm__path { font-weight: 650; color: var(--ui-rpm-ink); overflow-wrap: anywhere; }
.ui-rpm__warn { color: var(--ui-rpm-amber); font-weight: 650; }
@media (prefers-reduced-motion: reduce) {
  .ui-rpm__sheen, .ui-rpm .ui-rpm__tile--clash { animation: none; }
  .ui-rpm .ui-rpm__tile--clash { box-shadow: inset 0 0 0 2px var(--ui-rpm-amber-fill); }
}
`;

interface RpmNode {
  name: string;
  dir: boolean;
  depth: number;
  file?: RepoFile;
  children: RpmNode[];
}

function rpmBuildTree(files: RepoFile[], depth: number): RpmNode[] {
  const root: RpmNode[] = [];
  files.forEach((f) => {
    const parts = f.path.split("/").filter(Boolean);
    const levels = Math.max(0, parts.length - 1);
    let list = root;
    for (let lv = 0; lv < Math.min(levels, depth); lv += 1) {
      const name = parts[lv];
      let node = list.find((n) => n.dir && n.name === name);
      if (!node) {
        node = { name, dir: true, depth: lv, children: [] };
        list.push(node);
      }
      list = node.children;
    }
    list.push({ name: parts[parts.length - 1], dir: false, depth: Math.min(levels, depth), file: f, children: [] });
  });
  return root;
}

function rpmSort(nodes: RpmNode[]): RpmNode[] {
  const sorted = [...nodes].sort((a, b) => {
    if (a.dir !== b.dir) return a.dir ? -1 : 1;
    const as = a.file ? a.file.lines : rpmSumOf(a);
    const bs = b.file ? b.file.lines : rpmSumOf(b);
    return bs - as;
  });
  sorted.forEach((n) => { if (n.dir) rpmSortIn(n); });
  return sorted;
}

function rpmSortIn(node: RpmNode) {
  node.children = rpmSort(node.children);
}

function rpmSumOf(node: RpmNode): number {
  if (node.file) return node.file.lines;
  return node.children.reduce((a, c) => a + rpmSumOf(c), 0);
}

/** Every text the component writes itself. */
export type FileMapLabels = {
  lines: (n: number) => string;
  editing: (names: string) => string;
  reading: (names: string) => string;
  edited: (names: string) => string;
  clash: (names: string) => string;
  untouched: string;
  hint: string;
};

const LABELS: FileMapLabels = {
  lines: (n) => `${n} ${n === 1 ? "line" : "lines"}`,
  editing: (names) => `${names} editing`,
  reading: (names) => `${names} reading`,
  edited: (names) => `Edited by ${names}`,
  clash: (names) => `${names} are editing the same file`,
  untouched: "Not touched",
  hint: "Choose a file to see who worked on it.",
};

export function FileMap({
  files,
  agents,
  title,
  branch,
  depth = 2,
  labels,
  className,
}: FileMapProps) {
  const words = { ...LABELS, ...labels };
  const [picked, setPicked] = useState<string | null>(null);

  const uniq = useMemo(() => {
    const seen = new Map<string, RepoFile>();
    files.forEach((f) => { if (!seen.has(f.path)) seen.set(f.path, f); });
    return [...seen.values()];
  }, [files]);
  const tree = useMemo(() => rpmSort(rpmBuildTree(uniq, depth)), [uniq, depth]);

  const colorOf = (id: string): string => {
    const at = agents.findIndex((a) => a.id === id);
    return agents[at]?.color ?? RPM_PALETTE[Math.max(0, at) % RPM_PALETTE.length];
  };
  const nameOf = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  const at = (path: string, reading: boolean) => agents.filter((a) => a.file === path && (a.action === "read") === reading);
  const sum = (f: RepoFile, key: "added" | "removed") => (f.edits ?? []).reduce((n, e) => n + (e[key] ?? 0), 0);

  const counts = (f: RepoFile) => (
    <>
      {sum(f, "added") > 0 && <span className="ui-rpm__add"> +{sum(f, "added")}</span>}
      {sum(f, "removed") > 0 && <span className="ui-rpm__del"> −{sum(f, "removed")}</span>}
    </>
  );

  const renderNode = (node: RpmNode): ReactNode => {
    const flex = `${Math.max(1, rpmSumOf(node))} 1 0`;
    if (node.file) {
      const f = node.file;
      const last = f.edits?.[f.edits.length - 1]?.agent;
      const editing = at(f.path, false);
      const reading = at(f.path, true);
      const owner = editing[0]?.id ?? last;
      return (
        <button
          key={f.path}
          type="button"
          title={f.path}
          aria-pressed={picked === f.path}
          className={cn("ui-rpm__tile", editing.length === 0 && reading.length > 0 && "ui-rpm__tile--read", editing.length > 1 && "ui-rpm__tile--clash")}
          style={{ flex, minHeight: 40, background: owner === undefined ? undefined : `color-mix(in srgb, ${colorOf(owner)} 12%, var(--ui-rpm-surface))` }}
          onClick={() => setPicked(picked === f.path ? null : f.path)}
        >
          {editing.length > 0 && <span className="ui-rpm__sheen" aria-hidden="true" />}
          <span className="ui-rpm__fname">{node.name}</span>
          <span className="ui-rpm__fmeta">
            {f.lines}
            {counts(f)}
          </span>
          <span className="ui-rpm__here" aria-hidden="true">
            {[...editing, ...reading].map((a) => (
              <span key={a.id} className="ui-rpm__agent">
                {rpmPixelRows(a.id).map((on, i) => (
                  <span key={i} className="ui-rpm__px" style={{ background: on ? colorOf(a.id) : "transparent" }} />
                ))}
              </span>
            ))}
          </span>
        </button>
      );
    }
    return (
      <div key={`${node.name}/`} className="ui-rpm__group" style={{ flex, minHeight: 64 }}>
        <span className="ui-rpm__glabel">{node.name}/</span>
        <div className="ui-rpm__row" style={{ flex: 1, minHeight: 0 }}>
          {node.children.map(renderNode)}
        </div>
      </div>
    );
  };

  const detail = (f: RepoFile) => {
    const editing = at(f.path, false);
    const reading = at(f.path, true);
    const join = (list: RepoAgent[]) => list.map((a) => a.name).join(", ");
    const editors = [...new Set((f.edits ?? []).map((e) => nameOf(e.agent)))];
    return (
      <>
        <span className="ui-rpm__path">{f.path}</span>
        <span>{words.lines(f.lines)}{counts(f)}</span>
        {editing.length > 1 && <span className="ui-rpm__warn">{words.clash(join(editing))}</span>}
        {editing.length === 1 && <span>{words.editing(join(editing))}</span>}
        {reading.length > 0 && <span>{words.reading(join(reading))}</span>}
        {editors.length > 0 && <span>{words.edited(editors.join(", "))}</span>}
        {editors.length + editing.length + reading.length === 0 && <span>{words.untouched}</span>}
      </>
    );
  };
  const open = uniq.find((f) => f.path === picked);

  return (
    <div className={cn("ui-rpm", className)}>
      <style href="ui-rpm" precedence="default">{RPM_CSS}</style>
      <div className="ui-rpm__card">
        <div className="ui-rpm__bar">
          {title && <span className="ui-rpm__title">{title}</span>}
          {branch && (
            <span className="ui-rpm__branch">
              <GitBranch size={11} aria-hidden="true" /> {branch}
            </span>
          )}
          <span className="ui-rpm__legend">
            {agents.map((a) => (
              <span key={a.id} className="ui-rpm__leg">
                <span className="ui-rpm__legdot" style={{ background: colorOf(a.id) }} aria-hidden="true" />
                {a.name}
                {a.task ? ` · ${a.task}` : ""}
              </span>
            ))}
          </span>
        </div>
        <div className="ui-rpm__map">{tree.map(renderNode)}</div>
        <div className="ui-rpm__detail" aria-live="polite">{open !== undefined ? detail(open) : words.hint}</div>
      </div>
    </div>
  );
}
