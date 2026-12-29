"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Bot = (props: IconProps) => <Icon {...props}><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const Clock = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const Play = (props: IconProps) => <Icon {...props}><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type MapCall = {
  id: string;
  status: "queued" | "running" | "done" | "failed";
  input: unknown;
  output?: unknown;
  error?: string;
  at?: number;
  duration?: number;
  replay?: boolean;
};

export type AgentTool = {
  id: string;
  calls?: MapCall[];
};

export type MapAgent = {
  id: string;
  name: string;
  model?: string;
  avatar?: ReactNode;
  status: "queued" | "running" | "waiting" | "done" | "failed";
  task?: string;
  tools: AgentTool[];
};

export type AccessTool = {
  id: string;
  name: string;
  icon?: ReactNode;
  description?: string;
};

function tamFmt(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `0:${String(s).padStart(2, "0")}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function tamTook(ms: number) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return ms < 60_000 ? `${(ms / 1000).toFixed(1)}s` : tamFmt(ms);
}

function tamJson(v: unknown) {
  if (typeof v === "string") return v;
  try {
    return JSON.stringify(v, null, 2) ?? String(v);
  } catch {
    return String(v);
  }
}

const TAM_TONE: Record<string, string> = {
  queued: "var(--ui-tam-muted)",
  running: "#3b82f6",
  waiting: "#f59e0b",
  done: "#22c55e",
  failed: "#ef4444",
};

const TAM_CSS = `
.ui-tam, .ui-tam * { box-sizing: border-box; }
:where(.ui-tam :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tam {
  width: 100%;
  --ui-tam-surface: var(--jk-surface, #ffffff);
  --ui-tam-border: var(--jk-line-strong, #e4e4e7);
  --ui-tam-ink: var(--jk-ink, #18181b);
  --ui-tam-muted: var(--jk-sub, #71717a);
  --ui-tam-focus: var(--jk-focus, #2563eb);
  --ui-tam-blue: var(--jk-blue, #2563eb);
  --ui-tam-red: var(--jk-red-text, #c81e1e);
  --ui-tam-primary: var(--jk-primary, #18181b);
  --ui-tam-on-primary: var(--jk-on-primary, #ffffff);
  --ui-tam-tint: var(--jk-primary-tint, #e6f8e8);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tam {
  --ui-tam-surface: var(--jk-surface, #18181b);
  --ui-tam-border: var(--jk-line-strong, #3f3f46);
  --ui-tam-ink: var(--jk-ink, #fafafa);
  --ui-tam-muted: var(--jk-sub, #a1a1aa);
  --ui-tam-focus: var(--jk-focus, #60a5fa);
  --ui-tam-blue: var(--jk-blue, #60a5fa);
  --ui-tam-red: var(--jk-red-text, #f87171);
  --ui-tam-primary: var(--jk-primary, #fafafa);
  --ui-tam-on-primary: var(--jk-on-primary, #18181b);
  --ui-tam-tint: var(--jk-primary-tint, #233025);
}
.ui-tam {
  position: relative;
  container-type: inline-size;
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tam-surface);
  color: var(--ui-tam-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  padding: 8px 12px;
}
.ui-tam__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.ui-tam__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
}
.ui-tam__tabs {
  display: flex;
  gap: 4px;
  margin-left: auto;
  flex-wrap: wrap;
}
.ui-tam .ui-tam__tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tam-surface);
  color: var(--ui-tam-muted);
  font-size: var(--jk-text-caption, 11px);
  padding: 3px 8px;
  cursor: pointer; min-height: 24px;
}
.ui-tam .ui-tam__tab[data-sel] {
  border-color: var(--ui-tam-primary);
  color: var(--ui-tam-ink);
  background: var(--ui-tam-tint); font-weight: 600;
}
.ui-tam__map {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 12px;
  position: relative;
}
.ui-tam__side {
  display: flex;
  flex-direction: column;
  gap: 6px;
  justify-content: center;
}
.ui-tam .ui-tam__tool {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-tam-surface);
  padding: 4px 8px;
  cursor: pointer;
  text-align: left;
  font: inherit;
  color: inherit;
}
.ui-tam .ui-tam__tool[data-sel] {
  border-color: var(--ui-tam-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-tam-primary) 25%, transparent);
}
.ui-tam .ui-tam__tool[data-dash] {
  border-style: dashed;
  color: var(--ui-tam-muted); background: transparent;
}
.ui-tam .ui-tam__tool[data-off] {
  
}
.ui-tam__ticon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--tam-c, var(--ui-tam-muted)) 14%, var(--ui-tam-surface));
  color: var(--tam-c, var(--ui-tam-muted));
  flex-shrink: 0;
}
.ui-tam__ticon svg {
  width: 14px;
  height: 14px;
}
.ui-tam__tnames {
  flex: 1;
  min-width: 0;
}
.ui-tam__tname {
  display: block;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-tam__tsub {
  display: block;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tam-muted);
  overflow-wrap: anywhere;
}
.ui-tam__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.ui-tam__center {
  display: flex;
  align-items: center;
  justify-content: center;
}
.ui-tam__agent {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-tam-surface);
  padding: 10px 14px;
  min-width: 150px;
  text-align: center;
}
.ui-tam__atile {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--jk-radius-l, 12px);
  background: color-mix(in srgb, var(--tam-c, var(--ui-tam-blue)) 14%, var(--ui-tam-surface));
  color: var(--tam-c, var(--ui-tam-blue));
}
.ui-tam__atile svg {
  width: 20px;
  height: 20px;
}
.ui-tam__aname {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 650;
}
.ui-tam__ameta {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tam-muted);
}
.ui-tam__badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 1px 7px;
  color: color-mix(in srgb, var(--tam-c) 50%, var(--ui-tam-ink));
  background: color-mix(in srgb, var(--tam-c) 14%, transparent);
}
.ui-tam__task {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tam-muted);
  max-width: 160px;
}
.ui-tam__wires {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
}
.ui-tam__wire {
  fill: none;
  stroke: var(--ui-tam-border);
  stroke-width: 1.5;
  opacity: 0.8;
}
.ui-tam__wire[data-dash] {
  stroke-dasharray: 3 4;
  opacity: 0.4;
}
.ui-tam__wire[data-sel] {
  stroke: var(--tam-c, var(--ui-tam-primary));
  stroke-width: 2;
  opacity: 1;
}
.ui-tam__detail {
  margin-top: 12px;
  border-top: 1px solid var(--ui-tam-border);
  padding-top: 10px;
}
.ui-tam__dhead {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
}
.ui-tam .ui-tam__dclose {
  margin-left: auto;
  border: none;
  background: none;
  color: var(--ui-tam-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
  padding: 2px;
}
.ui-tam__calls {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ui-tam__call {
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-s, 8px);
  padding: 4px 8px;
}
.ui-tam__call[data-run] {
  border-color: var(--ui-tam-blue);
}
.ui-tam__calltop {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--jk-text-caption, 11px);
}
.ui-tam__cstat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: color-mix(in srgb, var(--tam-c) 65%, var(--ui-tam-ink));
}
.ui-tam__cstat svg {
  width: 11px;
  height: 11px;
}
.ui-tam__ctime {
  color: var(--ui-tam-muted);
  margin-left: auto;
}
.ui-tam .ui-tam__replay {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tam-surface);
  color: var(--ui-tam-ink);
  font-size: var(--jk-text-caption, 11px);
  min-height: 24px; padding: 0 8px;
  cursor: pointer;
}
.ui-tam__replay svg {
  width: 10px;
  height: 10px;
}
.ui-tam__body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-top: 6px;
}
.ui-tam__block {
  min-width: 0;
}
.ui-tam__blabel {
  font-size: var(--jk-text-caption, 11px);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ui-tam-muted);
  margin-bottom: 3px;
}
.ui-tam__code {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  background: color-mix(in srgb, var(--ui-tam-muted) 8%, var(--ui-tam-surface));
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-xs, 6px);
  padding: 4px 6px;
  overflow: auto;
  max-height: 120px;
  white-space: pre-wrap;
  word-break: break-word;
}
.ui-tam__err {
  color: var(--ui-tam-red);
}
.ui-tam .ui-tam__ed {
  width: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  border: 1px solid var(--ui-tam-border);
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-tam-surface);
  color: var(--ui-tam-ink);
  padding: 4px 6px;
  min-height: 60px;
  resize: vertical;
}
.ui-tam .ui-tam__tab:focus-visible, .ui-tam .ui-tam__tool:focus-visible, .ui-tam .ui-tam__dclose:focus-visible, .ui-tam .ui-tam__replay:focus-visible, .ui-tam .ui-tam__ed:focus-visible {
  outline: 2px solid var(--ui-tam-focus);
  outline-offset: 1px;
}
.ui-tam .ui-tam__replay:disabled { opacity: 0.5; cursor: default; }
.ui-tam__btns { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.ui-tam__empty { font-size: var(--jk-text-caption, 11px); color: var(--ui-tam-muted); }
@container (max-width: 560px) {
  .ui-tam__map { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .ui-tam__center { order: -1; }
  .ui-tam__wires { display: none; }
  .ui-tam__body { grid-template-columns: minmax(0, 1fr); }
}
`;

export type ToolPermissionsProps = {
  agents: MapAgent[];
  /** Every tool on the map — defaults to the ones the agents have. */
  tools?: AccessTool[];
  agent?: string;
  defaultAgent?: string;
  onAgentChange?: (id: string) => void;
  /** Runs a finished call again, with the input as edited. */
  onReplay?: (call: MapCall, input: unknown, tool: AccessTool, agent: MapAgent) => void;
  /** Formats when a call started (at). */
  formatTime?: (ms: number) => string;
  title?: string;
  labels?: Partial<ToolPermissionsLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type ToolPermissionsLabels = {
  title: string;
  agentStatus: Record<MapAgent["status"], string>;
  callStatus: Record<MapCall["status"], string>;
  calls: (n: number) => string;
  unused: string;
  noAccess: string;
  took: (ms: number) => string;
  replay: string;
  show: string;
  hide: string;
  input: string;
  output: string;
  edit: string;
  reset: string;
  invalid: string;
  close: string;
  empty: string;
};

const LABELS: ToolPermissionsLabels = {
  title: "Tool access",
  agentStatus: { queued: "Queued", running: "Running", waiting: "Needs you", done: "Done", failed: "Failed" },
  callStatus: { queued: "Queued", running: "Running", done: "Done", failed: "Failed" },
  calls: (n) => `${n} ${n === 1 ? "call" : "calls"}`,
  unused: "Not used yet",
  noAccess: "No access",
  took: (ms) => `took ${tamTook(ms)}`,
  replay: "Replay",
  show: "Input / output",
  hide: "Hide",
  input: "Input",
  output: "Output",
  edit: "Edit input",
  reset: "Undo edits",
  invalid: "This is not valid JSON.",
  close: "Close tool detail",
  empty: "No agents yet",
};

type TamTone = "queued" | "running" | "done" | "failed";

function tamState(calls: MapCall[] | undefined): { access: boolean; tone: TamTone } {
  if (calls === undefined) return { access: false, tone: "queued" };
  if (calls.some((c) => c.status === "running")) return { access: true, tone: "running" };
  if (calls.some((c) => c.status === "failed")) return { access: true, tone: "failed" };
  return { access: true, tone: calls.some((c) => c.status === "done") ? "done" : "queued" };
}

/** The input to replay: edited text goes back to the shape the call had. */
function tamInput(call: MapCall, edited: string | undefined): { ok: boolean; input: unknown } {
  if (edited === undefined) return { ok: true, input: call.input };
  if (typeof call.input === "string") return { ok: true, input: edited };
  try {
    return { ok: true, input: JSON.parse(edited) as unknown };
  } catch {
    return { ok: false, input: undefined };
  }
}

const tone = (status: string) => ({ "--tam-c": TAM_TONE[status] }) as CSSProperties;

function moveChoice(event: KeyboardEvent<HTMLElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = tabs.indexOf(event.target as HTMLElement);
  const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (at < 0 || to === undefined) return;
  event.preventDefault();
  const next = tabs[(to + tabs.length) % tabs.length];
  next.focus();
  next.click();
}

export function ToolPermissions({
  agents,
  tools,
  agent,
  defaultAgent,
  onAgentChange,
  onReplay,
  formatTime = tamFmt,
  title,
  labels,
  className,
}: ToolPermissionsProps) {
  const words = { ...LABELS, ...labels };
  const mapRef = useRef<HTMLDivElement>(null);
  const agentRef = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(defaultAgent);
  const [selTool, setSelTool] = useState<string | null>(null);
  const [openCall, setOpenCall] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, string | undefined>>({});
  const [size, setSize] = useState("");
  const [wires, setWires] = useState<Record<string, string>>({});

  const allTools = useMemo<AccessTool[]>(() => tools ?? [...new Set(agents.flatMap((a) => a.tools.map((t) => t.id)))].map((id) => ({ id, name: id })), [tools, agents]);
  const cur = agents.find((a) => a.id === (agent ?? inner)) ?? agents[0];
  const callsOf = (id: string) => {
    const has = cur?.tools.find((t) => t.id === id);
    return has && (has.calls ?? []);
  };

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize(`${el.clientWidth}x${el.clientHeight}`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const map = mapRef.current?.getBoundingClientRect();
    const hub = agentRef.current?.getBoundingClientRect();
    if (!map || !hub) return;
    const zoom = mapRef.current?.currentCSSZoom ?? 1;
    const next: Record<string, string> = {};
    for (const el of mapRef.current?.querySelectorAll<HTMLElement>("[data-tool]") ?? []) {
      const box = el.getBoundingClientRect();
      const onLeft = box.left < hub.left;
      const x1 = ((onLeft ? box.right : box.left) - map.left) / zoom;
      const y1 = (box.top + box.height / 2 - map.top) / zoom;
      const x2 = ((onLeft ? hub.left : hub.right) - map.left) / zoom;
      const y2 = (hub.top + hub.height / 2 - map.top) / zoom;
      const mid = (x1 + x2) / 2;
      next[el.dataset.tool ?? ""] = `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
    }
    setWires((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [allTools, size, cur]);

  const summary = (calls: MapCall[] | undefined) => (calls === undefined ? words.noAccess : calls.length === 0 ? words.unused : words.calls(calls.length));

  const toolButton = (t: AccessTool) => {
    const calls = callsOf(t.id);
    const st = tamState(calls);
    const state = st.access && calls?.length ? `${words.calls(calls.length)}, ${words.callStatus[st.tone]}` : summary(calls);
    return (
      <button
        key={t.id}
        type="button"
        className="ui-tam__tool"
        data-tool={t.id}
        data-sel={selTool === t.id ? "" : undefined}
        data-dash={st.access ? undefined : ""}
        data-off={st.access ? undefined : ""}
        aria-pressed={selTool === t.id}
        aria-label={[t.name, t.description, state].filter(Boolean).join(", ")}
        title={state}
        style={tone(st.tone)}
        onClick={() => setSelTool(selTool === t.id ? null : t.id)}
      >
        <span className="ui-tam__ticon">{t.icon ?? <Wrench />}</span>
        <span className="ui-tam__tnames">
          <span className="ui-tam__tname">{t.name}</span>
          {t.description && <span className="ui-tam__tsub">{t.description}</span>}
        </span>
        <span className="ui-tam__dot" style={{ background: TAM_TONE[st.tone] }} />
      </button>
    );
  };

  const callCard = (c: MapCall, tool: AccessTool, owner: MapAgent) => {
    const open = openCall === c.id;
    const edited = edits[c.id];
    const { ok, input } = tamInput(c, edited);
    const again = onReplay !== undefined && c.replay !== false && (c.status === "done" || c.status === "failed");
    return (
      <div key={c.id} className="ui-tam__call" data-run={c.status === "running" ? "" : undefined}>
        <div className="ui-tam__calltop">
          <span className="ui-tam__cstat" style={tone(c.status)}>
            {c.status === "done" ? <Check /> : c.status === "failed" ? <X /> : <Clock />}
            {words.callStatus[c.status]}
          </span>
          <span className="ui-tam__ctime">
            {[c.at !== undefined && formatTime(c.at), c.duration !== undefined && words.took(c.duration)].filter(Boolean).join(" · ")}
          </span>
        </div>
        <div className="ui-tam__btns">
          <button type="button" className="ui-tam__replay" aria-expanded={open} onClick={() => setOpenCall(open ? null : c.id)}>
            {open ? words.hide : words.show}
          </button>
          {again && (
            <button type="button" className="ui-tam__replay" disabled={!ok} onClick={() => onReplay(c, input, tool, owner)}>
              <Play />
              {words.replay}
            </button>
          )}
        </div>
        {open && (
          <div className="ui-tam__body">
            <div className="ui-tam__block">
              <div className="ui-tam__blabel">{words.input}</div>
              {edited !== undefined ? (
                <textarea
                  className="ui-tam__ed"
                  aria-label={words.input}
                  aria-invalid={!ok}
                  value={edited}
                  onChange={(e) => setEdits({ ...edits, [c.id]: e.target.value })}
                />
              ) : (
                <pre className="ui-tam__code">{tamJson(c.input)}</pre>
              )}
              {!ok && <div className="ui-tam__tsub ui-tam__err" role="alert">{words.invalid}</div>}
              {again && (
                <div className="ui-tam__btns">
                  <button type="button" className="ui-tam__replay" onClick={() => setEdits({ ...edits, [c.id]: edited === undefined ? tamJson(c.input) : undefined })}>
                    <Pencil />
                    {edited === undefined ? words.edit : words.reset}
                  </button>
                </div>
              )}
            </div>
            <div className="ui-tam__block">
              <div className="ui-tam__blabel">{words.output}</div>
              <pre className={cn("ui-tam__code", c.error && "ui-tam__err")}>{c.error ?? (c.output !== undefined ? tamJson(c.output) : "—")}</pre>
            </div>
          </div>
        )}
      </div>
    );
  };

  const half = Math.ceil(allTools.length / 2);
  const picked = allTools.find((t) => t.id === selTool);
  const pickedCalls = picked && callsOf(picked.id);

  return (
    <div className={cn("ui-tam", className)}>
      <style href="ui-tam" precedence="default">{TAM_CSS}</style>
      <div className="ui-tam__bar">
        <span className="ui-tam__title">{title ?? words.title}</span>
        {agents.length > 1 && (
          <div className="ui-tam__tabs" role="tablist" aria-label={title ?? words.title} onKeyDown={moveChoice}>
            {agents.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={a.id === cur?.id}
                tabIndex={a.id === cur?.id ? 0 : -1}
                className="ui-tam__tab"
                data-sel={a.id === cur?.id ? "" : undefined}
                title={words.agentStatus[a.status]}
                onClick={() => {
                  setInner(a.id);
                  onAgentChange?.(a.id);
                }}
              >
                <span className="ui-tam__dot" style={{ background: TAM_TONE[a.status] }} />
                {a.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {cur === undefined ? <div className="ui-tam__empty">{words.empty}</div> : null}
      <div className="ui-tam__map" ref={mapRef}>
        <svg className="ui-tam__wires" width="100%" height="100%" aria-hidden="true">
          {allTools.map((t) => {
            const st = tamState(callsOf(t.id));
            return (
              <path
                key={t.id}
                d={wires[t.id]}
                className="ui-tam__wire"
                data-dash={st.access ? undefined : ""}
                data-sel={selTool === t.id ? "" : undefined}
                style={tone(st.tone)}
              />
            );
          })}
        </svg>
        <div className="ui-tam__side">{allTools.slice(0, half).map(toolButton)}</div>
        <div className="ui-tam__center">
          {cur && (
            <div className="ui-tam__agent" ref={agentRef}>
              <span className="ui-tam__atile">{cur.avatar ?? <Bot />}</span>
              <span className="ui-tam__aname">{cur.name}</span>
              {cur.model && <span className="ui-tam__ameta">{cur.model}</span>}
              <span className="ui-tam__badge" style={tone(cur.status)}>{words.agentStatus[cur.status]}</span>
              {cur.task && <span className="ui-tam__task">{cur.task}</span>}
            </div>
          )}
        </div>
        <div className="ui-tam__side">{allTools.slice(half).map(toolButton)}</div>
      </div>
      {picked && cur && (
        <div className="ui-tam__detail">
          <div className="ui-tam__dhead">
            <span className="ui-tam__ticon">{picked.icon ?? <Wrench />}</span>
            {picked.name}
            <span className="ui-tam__tsub">{summary(pickedCalls)}</span>
            <button type="button" className="ui-tam__dclose" aria-label={words.close} onClick={() => setSelTool(null)}>
              <X size={13} />
            </button>
          </div>
          {pickedCalls && pickedCalls.length > 0 && <div className="ui-tam__calls">{pickedCalls.map((c) => callCard(c, picked, cur))}</div>}
        </div>
      )}
    </div>
  );
}
