"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type WorkbenchDetail = { label: string; value: string };

export type WorkbenchUser = {
  name: string;
  message: string;
  photo?: string;
  avatar?: ReactNode;
};

export type WorkbenchAgent = {
  id: string;
  name: string;
  subtitle?: string;
  details?: WorkbenchDetail[];
};

export type WorkbenchTool = {
  id: string;
  name: string;
  logo?: ReactNode;
  scope?: string;
  last?: string;
  when?: string;
  details?: WorkbenchDetail[];
};

export type WorkbenchFile = {
  id: string;
  name: string;
  logo?: ReactNode;
  meta?: string;
  details?: WorkbenchDetail[];
};

export type WorkbenchStep = {
  id: string;
  text: string;
  at?: string;
  running?: boolean;
};

export type WorkDeskProps = {
  user: WorkbenchUser;
  agent: WorkbenchAgent;
  tools: WorkbenchTool[];
  files: WorkbenchFile[];
  steps: WorkbenchStep[];
  reading?: string;
  done?: boolean;
  title?: string;
  labels?: Partial<WorkDeskLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type WorkDeskLabels = {
  title: string;
  files: string;
  done: string;
  working: string;
  idle: string;
  reading: string;
  scope: string;
  about: string;
  earlier: (count: number) => string;
  more: (count: number) => string;
  fewer: string;
  used: (tools: string) => string;
  did: (steps: string) => string;
};

const LABELS: WorkDeskLabels = {
  title: "Agent workbench",
  files: "Files",
  done: "Done",
  working: "Working…",
  idle: "Idle",
  reading: "Reading",
  scope: "Scope",
  about: "Details",
  earlier: (count) => `${count} earlier`,
  more: (count) => `${count} more`,
  fewer: "Show fewer",
  used: (tools) => `Used ${tools} for this request.`,
  did: (steps) => `This request: ${steps}`,
};

function hashId(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function markCells(id: string): boolean[] {
  const h = hashId(id);
  const cells: boolean[] = [];
  for (let i = 0; i < 16; i++) cells.push(((h >> i) & 1) === 1);
  return cells;
}

function PixelMark({ id, className }: { id: string; className?: string }) {
  const cells = useMemo(() => markCells(id), [id]);
  return (
    <span className={cn("ui-awb__mark", className)} aria-hidden="true">
      {cells.map((on, i) => (
        <span key={i} className={cn("ui-awb__cell", on && "ui-awb__cell--on")} />
      ))}
    </span>
  );
}

const AWB_CSS = `
.ui-awb, .ui-awb * { box-sizing: border-box; }
:where(.ui-awb :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-awb {
  width: 100%;
  --ui-awb-surface: var(--jk-surface, #ffffff);
  --ui-awb-soft: var(--jk-fill, #f4f4f5);
  --ui-awb-border: var(--jk-line-strong, #e4e4e7);
  --ui-awb-ink: var(--jk-ink, #18181b);
  --ui-awb-muted: var(--jk-sub, #71717a);
  --ui-awb-blue: var(--jk-blue, #2563eb);
  --ui-awb-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-awb-green: var(--jk-green-text, #15803d);
  --ui-awb-green-fill: var(--jk-green, #0abe3a);
  --ui-awb-amber: var(--jk-warm-text, #b45309);
  --ui-awb-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-awb {
  --ui-awb-surface: var(--jk-surface, #18181b);
  --ui-awb-soft: var(--jk-fill, #27272a);
  --ui-awb-border: var(--jk-line-strong, #3f3f46);
  --ui-awb-ink: var(--jk-ink, #fafafa);
  --ui-awb-muted: var(--jk-sub, #a1a1aa);
  --ui-awb-blue: var(--jk-blue, #60a5fa);
  --ui-awb-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-awb-green: var(--jk-green-text, #4ade80);
  --ui-awb-green-fill: var(--jk-green, #0abe3a);
  --ui-awb-amber: var(--jk-warm-text, #fbbf24);
  --ui-awb-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-awb {
  color: var(--ui-awb-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  border: 1px solid var(--ui-awb-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-awb-surface);
  max-width: 720px;
  padding: 12px 14px;
}
.ui-awb__heading { margin-bottom: 12px; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-awb__grid { display: grid; grid-template-columns: minmax(0, 1fr) 34px minmax(0, 1.4fr) 34px minmax(0, 1fr); gap: 0; align-items: start; }
.ui-awb__mark { display: inline-grid; grid-template-columns: repeat(4, 1fr); gap: 1.5px; width: 16px; height: 16px; flex: none; }
.ui-awb__cell { border-radius: 1px; background: color-mix(in srgb, var(--ui-awb-ink) 14%, transparent); }
.ui-awb__cell--on { background: var(--ui-awb-blue); }
.ui-awb__person { border: 1px solid var(--ui-awb-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-awb-surface); padding: 7px 8px; }
.ui-awb__personrow { display: flex; align-items: center; gap: 6px; }
.ui-awb__photo { width: 24px; height: 24px; border-radius: var(--jk-radius-pill, 999px); object-fit: cover; flex: none; display: grid; place-items: center; overflow: hidden; }
.ui-awb__photo img { width: 100%; height: 100%; object-fit: cover; }
.ui-awb__photo svg { width: 24px; height: 24px; }
.ui-awb__pname { font-size: var(--jk-text-small, 12.5px); font-weight: 700; }
.ui-awb__msg { margin-top: 7px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); line-height: 1.45; }
.ui-awb__conn { position: relative; height: 80px; }
.ui-awb__conn::before { content: ""; position: absolute; left: 4px; right: 4px; top: 40px; height: 1.5px; background: repeating-linear-gradient(90deg, var(--ui-awb-border) 0 5px, transparent 5px 10px); }
.ui-awb__connlight { position: absolute; left: 4px; top: 38px; width: 5px; height: 5px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-awb-blue); opacity: 0; }
.ui-awb--active .ui-awb__connlight { animation: ui-awb-travel 2.4s ease-in-out infinite; }
@keyframes ui-awb-travel { 0% { left: 4px; opacity: 0; } 15% { opacity: 1; } 85% { opacity: 1; } 100% { left: calc(100% - 9px); opacity: 0; } }
.ui-awb__center { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
.ui-awb .ui-awb__agent { width: 100%; font: inherit; color: inherit; border: 1px solid var(--ui-awb-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-awb-surface); padding: 8px 10px; text-align: center; cursor: pointer; }
.ui-awb .ui-awb__agent:hover { border-color: color-mix(in srgb, var(--ui-awb-muted) 45%, var(--ui-awb-border)); }
.ui-awb .ui-awb__agent--open { border-color: color-mix(in srgb, var(--ui-awb-blue) 45%, var(--ui-awb-border)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-awb-blue) 12%, transparent); }
.ui-awb__agentmark { width: 24px; height: 24px; margin: 0 auto; }
.ui-awb__agentmark .ui-awb__cell { width: 100%; height: 100%; }
.ui-awb--active .ui-awb__agentmark .ui-awb__cell--on { animation: ui-awb-twinkle 2.2s ease-in-out infinite; }
.ui-awb__agentmark .ui-awb__cell--on:nth-child(2n) { animation-delay: 0.4s; }
.ui-awb__agentmark .ui-awb__cell--on:nth-child(3n) { animation-delay: 0.9s; }
.ui-awb__agentmark .ui-awb__cell--on:nth-child(5n) { animation-delay: 1.3s; }
@keyframes ui-awb-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
.ui-awb__agentname, .ui-awb__agentsub, .ui-awb__toolscope, .ui-awb__toollast, .ui-awb__toolnow { display: block; overflow-wrap: anywhere; }
.ui-awb__agentmark { display: grid; }
.ui-awb .ui-awb__agent:focus-visible, .ui-awb .ui-awb__file:focus-visible, .ui-awb .ui-awb__tool:focus-visible, .ui-awb .ui-awb__filemore:focus-visible, .ui-awb .ui-awb__toolmore:focus-visible { outline: 2px solid var(--ui-awb-blue); outline-offset: 2px; }
.ui-awb__agentname { margin-top: 7px; font-size: var(--jk-text-small, 12.5px); font-weight: 700; }
.ui-awb__agentsub { margin-top: 2px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); }
.ui-awb__work { border: 1px solid var(--ui-awb-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-awb-soft); padding: 6px 8px; min-height: 74px; }
.ui-awb__step { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); padding: 2.5px 0; }
.ui-awb__step + .ui-awb__step { border-top: 1px solid color-mix(in srgb, var(--ui-awb-border) 60%, transparent); }
.ui-awb__stepdot { width: 5px; height: 5px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-awb-border); flex: none; }
.ui-awb__step--done .ui-awb__stepdot { background: var(--ui-awb-green-fill); }
.ui-awb__step--running { color: var(--ui-awb-ink); }
.ui-awb__step--running .ui-awb__stepdot { background: var(--ui-awb-blue); animation: ui-awb-pulse 1.6s ease-in-out infinite; }
@keyframes ui-awb-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-awb__steptext { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-awb__stepat { margin-left: auto; font-size: var(--jk-text-caption, 11px); flex: none; }
.ui-awb__status { margin-top: 7px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-awb-muted); text-align: center; }
.ui-awb__status--done { color: var(--ui-awb-green); }
.ui-awb__files { border: 1px solid var(--ui-awb-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-awb-surface); padding: 6px 7px; }
.ui-awb__folder { display: flex; align-items: center; gap: 4px; padding: 2px 4px 5px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-awb-muted); }
.ui-awb__folder::before { content: ""; width: 11px; height: 8px; border-radius: 2px 3px 3px 3px; background: color-mix(in srgb, var(--ui-awb-amber) 70%, var(--ui-awb-soft)); border: 1px solid color-mix(in srgb, var(--ui-awb-amber-fill) 45%, var(--ui-awb-border)); }
.ui-awb .ui-awb__file { display: flex; align-items: center; gap: 5px; width: 100%; border: 0; border-radius: var(--jk-radius-s, 8px); background: none; font: inherit; color: inherit; padding: 4px 6px; cursor: pointer; text-align: left; }
.ui-awb .ui-awb__file:hover { background: var(--ui-awb-soft); }
.ui-awb .ui-awb__file--open { background: var(--ui-awb-soft); }
.ui-awb .ui-awb__file--reading { background: var(--ui-awb-blue-tint); }
.ui-awb__filelogo { width: 16px; height: 16px; border-radius: 4px; border: 1px solid var(--ui-awb-border); background: var(--ui-awb-surface); display: inline-grid; place-items: center; flex: none; }
.ui-awb__filelogo svg { width: 10px; height: 10px; color: var(--ui-awb-muted); }
.ui-awb__filename { font-size: var(--jk-text-caption, 11px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-awb__filemeta { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); flex: none; }
.ui-awb .ui-awb__filemore { border: 0; background: none; font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); padding: 3px 6px; cursor: pointer; }
.ui-awb__earlier { padding-top: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); }
.ui-awb__tools { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(120px, min(150px, 50% - 4px)), 1fr)); gap: 6px; margin-top: 12px; }
.ui-awb .ui-awb__tool { border: 1px solid var(--ui-awb-border); border-radius: var(--jk-radius, 10px); background: var(--ui-awb-surface); display: flex; flex-direction: column; padding: 6px 8px; text-align: left; font: inherit; color: inherit; cursor: pointer; }
.ui-awb .ui-awb__tool:hover { border-color: color-mix(in srgb, var(--ui-awb-muted) 45%, var(--ui-awb-border)); }
.ui-awb .ui-awb__tool--open { border-color: color-mix(in srgb, var(--ui-awb-blue) 45%, var(--ui-awb-border)); }
.ui-awb__toolrow { display: flex; align-items: center; gap: 5px; }
.ui-awb__toollogo { width: 15px; height: 15px; display: inline-flex; flex: none; }
.ui-awb__toollogo svg { width: 15px; height: 15px; }
.ui-awb__toolname { font-size: var(--jk-text-caption, 11px); font-weight: 700; }
.ui-awb__toolscope { margin-top: 3px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); }
.ui-awb__toollast { margin-top: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); border-top: 1px dashed var(--ui-awb-border); padding-top: 4px; }
.ui-awb__toolnow { margin-top: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-blue); border-top: 1px dashed var(--ui-awb-border); padding-top: 4px; }
.ui-awb .ui-awb__toolmore { border: 1px dashed var(--ui-awb-border); border-radius: var(--jk-radius, 10px); background: none; font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); min-height: 36px; cursor: pointer; }
.ui-awb__info { margin-top: 12px; border: 1px solid color-mix(in srgb, var(--ui-awb-blue) 35%, var(--ui-awb-border)); border-radius: var(--jk-radius-l, 12px); background: var(--ui-awb-soft); padding: 7px 10px; }
.ui-awb__infotitle svg { width: 15px; height: 15px; }
.ui-awb__infotitle { font-size: var(--jk-text-small, 12.5px); font-weight: 700; display: flex; align-items: center; gap: 5px; }
.ui-awb__inforows { margin-top: 6px; display: grid; gap: 3px; }
.ui-awb__inforow { display: flex; gap: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-awb__infolabel { color: var(--ui-awb-muted); flex: none; min-width: 64px; }
.ui-awb__infoval { font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
.ui-awb__infonote { margin-top: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-awb-muted); border-top: 1px dashed var(--ui-awb-border); padding-top: 5px; }
@media (max-width: 560px) {
  .ui-awb { padding: 8px 10px; }
  .ui-awb__grid { grid-template-columns: minmax(0, 1fr); }
  .ui-awb__conn { height: 18px; }
  .ui-awb__conn::before { left: 50%; right: auto; top: 3px; width: 1.5px; height: 12px; background: var(--ui-awb-border); }
  .ui-awb__connlight { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-awb * { animation: none !important; transition: none !important; }
}
`;

export function WorkDesk({ user, agent, tools, files, steps, reading, done, title, labels, className }: WorkDeskProps) {
  const words = { ...LABELS, ...labels };
  const [open, setOpen] = useState<string | null>(null);
  const [allTools, setAllTools] = useState(false);
  const [allFiles, setAllFiles] = useState(false);
  const active = !done && steps.some((s) => s.running);
  const shownSteps = useMemo(() => [...steps].reverse().slice(0, 3), [steps]);
  const shownTools = allTools ? tools : tools.slice(0, 4);
  const shownFiles = allFiles ? files : files.slice(0, 4);
  const runningStep = (toolId: string) => (done ? undefined : steps.findLast((s) => s.running && s.at === toolId));

  const toggle = (id: string) => setOpen((cur) => (cur === id ? null : id));

  const info = useMemo(() => {
    if (open === null) return null;
    if (open === `agent:${agent.id}`) {
      const usedTools = tools.filter((t) => steps.some((s) => s.at === t.id));
      return {
        kind: "agent" as const,
        name: agent.name,
        rows: agent.details ?? [],
        note: usedTools.length > 0 ? words.used(usedTools.map((t) => t.name).join(", ")) : undefined,
      };
    }
    const tool = tools.find((t) => `tool:${t.id}` === open);
    if (tool) {
      const did = steps.filter((s) => s.at === tool.id);
      return {
        kind: "tool" as const,
        name: tool.name,
        rows: tool.details ?? (tool.scope ? [{ label: words.scope, value: tool.scope }] : []),
        note: did.length > 0 ? words.did(did.map((s) => s.text).join(" · ")) : undefined,
      };
    }
    const file = files.find((f) => `file:${f.id}` === open);
    if (file) {
      return {
        kind: "file" as const,
        name: file.name,
        rows: file.details ?? (file.meta ? [{ label: words.about, value: file.meta }] : []),
        note: undefined,
      };
    }
    return null;
  }, [open, agent, tools, files, steps, words]);

  return (
    <div
      className={cn("ui-awb", active && "ui-awb--active", className)}
      role="group"
      aria-label={title ?? words.title}
    >
      <style href="ui-awb" precedence="default">
        {AWB_CSS}
      </style>
      {title && <div className="ui-awb__heading">{title}</div>}
      <div className="ui-awb__grid">
        <div className="ui-awb__person">
          <div className="ui-awb__personrow">
            <span className="ui-awb__photo">
              {user.avatar ?? (user.photo ? <img src={user.photo} alt="" /> : <PixelMark id={user.name} />)}
            </span>
            <span className="ui-awb__pname">{user.name}</span>
          </div>
          <div className="ui-awb__msg">{user.message}</div>
        </div>
        <div className="ui-awb__conn"><span className="ui-awb__connlight" /></div>
        <div className="ui-awb__center">
          <button
            type="button"
            className={cn("ui-awb__agent", open === `agent:${agent.id}` && "ui-awb__agent--open")}
            aria-expanded={open === `agent:${agent.id}`}
            onClick={() => toggle(`agent:${agent.id}`)}
          >
            <PixelMark id={agent.id} className="ui-awb__agentmark" />
            <span className="ui-awb__agentname">{agent.name}</span>
            {agent.subtitle && <span className="ui-awb__agentsub">{agent.subtitle}</span>}
          </button>
          <div className="ui-awb__work">
            {shownSteps.map((step) => (
              <div
                key={step.id}
                className={cn(
                  "ui-awb__step",
                  done ? "ui-awb__step--done" : step.running ? "ui-awb__step--running" : "ui-awb__step--done",
                )}
              >
                <span className="ui-awb__stepdot" />
                <span className="ui-awb__steptext">{step.text}</span>
                {step.at && <span className="ui-awb__stepat">{step.at === "user" ? user.name : step.at === "files" ? words.files : (tools.find((t) => t.id === step.at)?.name ?? step.at)}</span>}
              </div>
            ))}
            {steps.length > 3 && <div className="ui-awb__earlier">{words.earlier(steps.length - 3)}</div>}
            <div className={cn("ui-awb__status", done && "ui-awb__status--done")}>
              {done ? words.done : active ? words.working : words.idle}
            </div>
          </div>
        </div>
        <div className="ui-awb__conn"><span className="ui-awb__connlight" /></div>
        <div className="ui-awb__files">
          <div className="ui-awb__folder">{words.files}</div>
          {shownFiles.map((file) => (
            <button
              key={file.id}
              type="button"
              className={cn(
                "ui-awb__file",
                open === `file:${file.id}` && "ui-awb__file--open",
                reading === file.id && "ui-awb__file--reading",
              )}
              aria-expanded={open === `file:${file.id}`}
              onClick={() => toggle(`file:${file.id}`)}
            >
              {file.logo && <span className="ui-awb__filelogo">{file.logo}</span>}
              <span className="ui-awb__filename" title={file.name}>{file.name}</span>
              {(reading === file.id || file.meta) && <span className="ui-awb__filemeta">{reading === file.id ? words.reading : file.meta}</span>}
            </button>
          ))}
          {files.length > 4 && (
            <button type="button" className="ui-awb__filemore" aria-expanded={allFiles} onClick={() => setAllFiles(!allFiles)}>
              {allFiles ? words.fewer : words.more(files.length - 4)}
            </button>
          )}
        </div>
      </div>
      <div className="ui-awb__tools">
        {shownTools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className={cn("ui-awb__tool", open === `tool:${tool.id}` && "ui-awb__tool--open")}
            aria-expanded={open === `tool:${tool.id}`}
            onClick={() => toggle(`tool:${tool.id}`)}
          >
            <span className="ui-awb__toolrow">
              {tool.logo && <span className="ui-awb__toollogo">{tool.logo}</span>}
              <span className="ui-awb__toolname">{tool.name}</span>
            </span>
            {tool.scope && <span className="ui-awb__toolscope">{tool.scope}</span>}
            {runningStep(tool.id)
              ? <span className="ui-awb__toolnow">{runningStep(tool.id)?.text}</span>
              : tool.last && (
                  <span className="ui-awb__toollast">
                    {tool.last}
                    {tool.when ? ` · ${tool.when}` : ""}
                  </span>
                )}
          </button>
        ))}
        {tools.length > 4 && (
          <button type="button" className="ui-awb__toolmore" aria-expanded={allTools} onClick={() => setAllTools(!allTools)}>
            {allTools ? words.fewer : words.more(tools.length - 4)}
          </button>
        )}
      </div>
      {info && (
        <div className="ui-awb__info">
          <div className="ui-awb__infotitle">
            {info.kind === "agent" && <PixelMark id={agent.id} />}
            {info.kind === "tool" && tools.find((t) => `tool:${t.id}` === open)?.logo}
            {info.kind === "file" && files.find((f) => `file:${f.id}` === open)?.logo}
            {info.name}
          </div>
          {info.rows.length > 0 && (
            <div className="ui-awb__inforows">
              {info.rows.map((row, i) => (
                <div key={i} className="ui-awb__inforow">
                  <span className="ui-awb__infolabel">{row.label}</span>
                  <span className="ui-awb__infoval">{row.value}</span>
                </div>
              ))}
            </div>
          )}
          {info.note && <div className="ui-awb__infonote">{info.note}</div>}
        </div>
      )}
    </div>
  );
}
