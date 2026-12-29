"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ExternalLink = (props: IconProps) => <Icon {...props}><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Mail = (props: IconProps) => <Icon {...props}><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></Icon>;
const MessageSquare = (props: IconProps) => <Icon {...props}><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /></Icon>;
const Trash2 = (props: IconProps) => <Icon {...props}><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Icon>;
const Upload = (props: IconProps) => <Icon {...props}><path d="M12 3v12" /><path d="m17 8-5-5-5 5" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type MemoryKind = "chat" | "email" | "file" | string;

export interface MemoryArtifact {
  /** File, sheet or document the memory came from. */
  name: string;
  /** Artifact kind — picks the logo (chat, email, file); unknown values show a document icon. */
  kind?: MemoryKind;
  /** Custom logo, overrides the kind icon. */
  logo?: ReactNode;
  /** Adds an Open link to the memory's details. */
  href?: string;
}

export interface Memory {
  id: string;
  /** What it remembers. */
  text: string;
  /** A line on where it came from. */
  source: string;
  /** What kind it is, shown in its details. */
  tag?: string;
  /** What it came from. */
  artifact?: MemoryArtifact;
  /** The tool it was learned through — a new memory's light runs in from that tool. */
  via?: string;
  /** Id of a memory this one replaces — the other turns outdated and links up. */
  replaces?: string;
  /** Starts switched off. */
  outdated?: boolean;
  /** Ids it belongs with — pointing at one draws lines to them. */
  related?: string[];
  /** When it was learned, in ms. */
  learned?: number;
  /** How often it was used. */
  uses?: number;
  /** Starts switched off. */
  disabled?: boolean;
}

export interface MemoryTool {
  id: string;
  name: string;
  /** Logo before its name — without one, its first letter shows. */
  logo?: ReactNode;
  /** What it may do. */
  access: string;
  /** Where it may act. */
  scope: string;
  /** What it did last. */
  note?: string;
  /** When it was last used, in ms. */
  used?: number;
  /** How often it was called. */
  calls?: number;
  /** Starts switched off. */
  disabled?: boolean;
}

export interface MgAgent {
  id: string;
  name: string;
  subtitle?: string;
  logo?: ReactNode;
}

export interface MemoryLinksProps {
  /** The agent in the middle. */
  agent: MgAgent;
  memories: Memory[];
  tools?: MemoryTool[];
  /** Tools the agent uses right now — each gets a light out to it. */
  using?: string[];
  /** Memories the agent recalls right now. */
  recalling?: string[];
  /** Adds a switch to every card's details. */
  onToggle?: (
    kind: "memory" | "tool",
    id: string,
    enabled: boolean,
  ) => void;
  /** Adds Forget to a memory's details. */
  onForget?: (memory: Memory) => void;
  /** Tools offered in Add. */
  catalog?: MemoryTool[];
  onAddTool?: (tool: MemoryTool) => void;
  /** Adds a file drop area to Add. */
  onAddFiles?: (files: File[]) => void;
  /** A click or Enter on a memory — null when details close. */
  onSelect?: (memory: Memory | null) => void;
  /** Header name. */
  title?: string;
  /** What "3h ago" counts from. */
  now?: number;
  /** How learned dates read — "Nov 12" by default. */
  labels?: Partial<MemoryLinksLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type MemoryLinksLabels = {
  count: (memories: number, tools: number) => string;
  using: (tool: string) => string;
  recalling: (n: number) => string;
  addTo: (agent: string) => string;
  more: (n: number) => string;
  via: (tool: string) => string;
  open: string;
  uses: (n: number) => string;
  calls: (n: number) => string;
  ago: (ms: number) => string;
  date: (ms: number) => string;
  enabled: string;
  forget: string;
  add: string;
  close: string;
  drop: string;
};

const LABELS: MemoryLinksLabels = {
  count: (memories, tools) => `${memories} ${memories === 1 ? "memory" : "memories"} · ${tools} ${tools === 1 ? "tool" : "tools"}`,
  using: (tool) => `Using ${tool}`,
  recalling: (n) => `Recalling ${n} ${n === 1 ? "memory" : "memories"}`,
  addTo: (agent) => `${agent}, add files or tools`,
  more: (n) => `+${n} more`,
  via: (tool) => `via ${tool}`,
  open: "Open",
  uses: (n) => `${n} ${n === 1 ? "use" : "uses"}`,
  calls: (n) => `${n} ${n === 1 ? "call" : "calls"}`,
  ago: mgAgo,
  date: mgDefaultDate,
  enabled: "Enabled",
  forget: "Forget",
  add: "Add",
  close: "Close",
  drop: "Drop files or click to browse",
};

function mgHash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mgPixelRows(id: string): boolean[] {
  const h = mgHash(id);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i++) {
    rows.push((((h >>> (i % 30)) ^ (h >>> (i % 17)) ^ i) & 1) === 1);
  }
  return rows;
}

function mgAgo(ms: number): string {
  const diff = Math.max(0, ms);
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function mgDefaultDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function mgArtifactIcon(artifact: MemoryArtifact): ReactNode {
  if (artifact.logo !== undefined) return artifact.logo;
  if (artifact.kind === "chat") return <MessageSquare size={10} aria-hidden="true" />;
  if (artifact.kind === "email") return <Mail size={10} aria-hidden="true" />;
  return <FileText size={10} aria-hidden="true" />;
}

const MG_CSS = `
.ui-mg, .ui-mg * { box-sizing: border-box; }
:where(.ui-mg :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mg {
  width: 100%;
  --ui-mg-surface: var(--jk-surface, #ffffff);
  --ui-mg-border: var(--jk-line-strong, #e4e4e7);
  --ui-mg-ink: var(--jk-ink, #18181b);
  --ui-mg-muted: var(--jk-sub, #71717a);
  --ui-mg-focus: var(--jk-focus, #2563eb);
  --ui-mg-red: var(--jk-red-text, #c81e1e);
  --ui-mg-primary: var(--jk-primary, #18181b);
  --ui-mg-on-primary: var(--jk-on-primary, #ffffff);
  --ui-mg-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mg {
  --ui-mg-surface: var(--jk-surface, #18181b);
  --ui-mg-border: var(--jk-line-strong, #3f3f46);
  --ui-mg-ink: var(--jk-ink, #fafafa);
  --ui-mg-muted: var(--jk-sub, #a1a1aa);
  --ui-mg-focus: var(--jk-focus, #60a5fa);
  --ui-mg-red: var(--jk-red-text, #f87171);
  --ui-mg-primary: var(--jk-primary, #fafafa);
  --ui-mg-on-primary: var(--jk-on-primary, #18181b);
  --ui-mg-red-fill: var(--jk-red, #f44712);
}
.ui-mg {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-mg-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-mg__root { display: flex; flex-direction: column; gap: 8px; }
.ui-mg__head { display: flex; align-items: baseline; gap: 6px; }
.ui-mg__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-mg__count { font-size: var(--jk-text-caption, 11px); color: var(--ui-mg-muted); }
.ui-mg__ring {
  position: relative; height: max(440px, calc(var(--ui-mg-rows) * 74px)); max-width: 460px; width: 100%;
  margin: 0 auto;
}
/* The hole keeps the lines from crossing the agent's name. */
.ui-mg__links { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;
  mask: radial-gradient(40px 18px at 50% calc(50% + 7px), transparent 99%, var(--ui-mg-ink)); }
.ui-mg__links line { stroke-width: 1; vector-effect: non-scaling-stroke; }
.ui-mg__center {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  width: min(118px, 30%); text-align: center;
}
.ui-mg .ui-mg__core {
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  width: 52px; height: 52px; border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-mg-border); background: var(--ui-mg-surface);
  color: var(--ui-mg-focus);
}
.ui-mg .ui-mg__core:disabled { cursor: default; border-color: var(--ui-mg-border); }
.ui-mg .ui-mg__core:hover:enabled { border-color: var(--ui-mg-primary); }
.ui-mg .ui-mg__core:focus-visible { outline: 2px solid var(--ui-mg-focus); outline-offset: 2px; }
.ui-mg__core svg { display: block; }
.ui-mg__name { font-size: var(--jk-text-small, 12.5px); font-weight: 700; margin-top: 2px; }
.ui-mg__sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-mg-muted); line-height: 1.3; }
.ui-mg__sub--busy { color: var(--ui-mg-focus); }
.ui-mg__dots { display: inline-flex; gap: 3px; margin-top: 1px; }
.ui-mg__dots span {
  width: 3px; height: 3px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-mg-muted);
  animation: ui-mg-tw 1.2s ease-in-out infinite;
}
.ui-mg__dots span:nth-child(2) { animation-delay: 0.2s; }
.ui-mg__dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes ui-mg-tw { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
.ui-mg__strip { display: flex; gap: 4px; margin-top: 3px; }
.ui-mg__logo {
  display: inline-flex; align-items: center; justify-content: center;
  width: 17px; height: 17px; border-radius: 5px;
  border: 1px solid var(--ui-mg-border); background: var(--ui-mg-surface);
  font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-mg-muted);
}
.ui-mg__logo--on { border-color: var(--ui-mg-primary); color: var(--ui-mg-focus); }
.ui-mg__spot { position: absolute; width: min(130px, 34%); transform: translate(-50%, -50%); }
.ui-mg .ui-mg__card {
  cursor: pointer; width: 100%; text-align: left; border: 1px solid var(--ui-mg-border);
  border-radius: var(--jk-radius-s, 8px); padding: 4px 7px; font: inherit; font-size: var(--jk-text-caption, 11px);
  background: var(--ui-mg-surface); color: var(--ui-mg-ink);
  display: flex; flex-direction: column; gap: 3px;
}
.ui-mg .ui-mg__card:hover { border-color: var(--ui-mg-primary); }
.ui-mg .ui-mg__card:focus-visible { outline: 2px solid var(--ui-mg-focus); outline-offset: 1px; }
.ui-mg .ui-mg__card--off { opacity: 0.45; }
.ui-mg .ui-mg__card--old { border-style: dashed; color: var(--ui-mg-muted);  }
.ui-mg__card--old .ui-mg__text { text-decoration: line-through; }
.ui-mg .ui-mg__card--more { border-style: dashed; }
.ui-mg__text { line-height: 1.35; }
.ui-mg__src {
  font-size: var(--jk-text-caption, 11px); color: var(--ui-mg-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-mg__more { font-size: var(--jk-text-caption, 11px); font-weight: 650; }
.ui-mg__via { font-size: var(--jk-text-caption, 11px); color: var(--ui-mg-focus); }
.ui-mg__spot:has(> .ui-mg__details) { z-index: 7; }
.ui-mg__details {
  position: absolute; top: calc(100% + 3px); left: 0; right: 0; border: 1px solid var(--ui-mg-border); border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-mg-surface); padding: 5px 8px;
  display: flex; flex-direction: column; gap: 4px; font-size: var(--jk-text-caption, 11px);
}
.ui-mg__details--up { top: auto; bottom: calc(100% + 3px); }
.ui-mg__drow { display: flex; align-items: center; gap: 4px; color: var(--ui-mg-muted); }
.ui-mg__drow b { color: var(--ui-mg-ink); font-weight: 600; }
.ui-mg .ui-mg__open {
  display: inline-flex; align-items: center; gap: 3px;
  color: var(--ui-mg-focus); text-decoration: none; font-weight: 600;
}
.ui-mg__switch { margin-left: auto; display: inline-flex; }
.ui-mg .ui-mg__switchbtn {
  cursor: pointer; width: 26px; height: 15px; border-radius: var(--jk-radius-pill, 999px); border: 0;
  background: var(--ui-mg-border); padding: 2px; display: inline-flex;
}
.ui-mg .ui-mg__switchbtn--on { background: var(--ui-mg-primary); justify-content: flex-end; }
.ui-mg__knob { width: 11px; height: 11px; border-radius: var(--jk-radius-pill, 999px); background: white; }
.ui-mg .ui-mg__forget {
  cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
  border: 1px solid var(--ui-mg-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: transparent; color: var(--ui-mg-ink);
  align-self: flex-start;
}
.ui-mg .ui-mg__forget:hover { border-color: var(--ui-mg-red-fill); color: var(--ui-mg-red); }
.ui-mg__pulse {
  position: absolute; left: 50%; top: 50%; width: 7px; height: 7px;
  margin: -3.5px 0 0 -3.5px; border-radius: var(--jk-radius-pill, 999px); z-index: 6;
  background: var(--ui-mg-primary); pointer-events: none;
  animation: ui-mg-run 0.9s ease-in forwards;
}
@keyframes ui-mg-run {
  from { transform: translate(var(--fx, 0px), var(--fy, 0px)) scale(0.6); opacity: 1; }
  to { transform: translate(var(--tx, 0px), var(--ty, 0px)) scale(1.1); opacity: 0; }
}
.ui-mg__add {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  z-index: 8; width: min(300px, 92%); border: 1px solid var(--ui-mg-border);
  border-radius: var(--jk-radius-l, 12px); background: var(--ui-mg-surface);
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.16); padding: 8px 10px;
  display: flex; flex-direction: column; gap: 6px;
}
.ui-mg__addhead { display: flex; align-items: center; font-size: var(--jk-text-small, 12.5px); font-weight: 700; }
.ui-mg .ui-mg__close {
  cursor: pointer; margin-left: auto; display: inline-flex; border: 0;
  background: transparent; color: var(--ui-mg-muted); padding: 2px;
}
.ui-mg .ui-mg__close:hover { color: var(--ui-mg-ink); }
.ui-mg .ui-mg__drop {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  border: 1px dashed var(--ui-mg-border); border-radius: var(--jk-radius-s, 8px); padding: 10px 12px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: transparent; color: var(--ui-mg-muted); cursor: pointer;
}
.ui-mg .ui-mg__drop:hover { border-color: var(--ui-mg-primary); color: var(--ui-mg-focus); }
.ui-mg__cat { display: flex; flex-direction: column; gap: 3px; max-height: 130px; overflow-y: auto; }
.ui-mg .ui-mg__catitem {
  cursor: pointer; display: flex; align-items: center; gap: 6px; width: 100%;
  border: 0; border-radius: var(--jk-radius-xs, 6px); padding: 4px 6px; font: inherit; font-size: var(--jk-text-caption, 11px);
  background: transparent; color: var(--ui-mg-ink); text-align: left;
}
.ui-mg .ui-mg__catitem:hover { background: color-mix(in srgb, var(--ui-mg-primary) 8%, transparent); }
.ui-mg__catitem small { color: var(--ui-mg-muted); font-size: var(--jk-text-caption, 11px); }
@media (max-width: 640px) { .ui-mg__ring { height: max(440px, calc(var(--ui-mg-rows) * 106px)); } }
@media (prefers-reduced-motion: reduce) {
  .ui-mg__dots span { animation: none; }
  .ui-mg__pulse { animation-duration: 0.01s; }
}
`;

function mgPos(index: number, count: number, side: -1 | 1): { x: number; y: number } {
  return { x: 50 + side * 33, y: ((index + 0.5) / count) * 100 };
}

export function MemoryLinks({
  agent,
  memories,
  tools = [],
  using = [],
  recalling = [],
  onToggle,
  onForget,
  catalog,
  onAddTool,
  onAddFiles,
  onSelect,
  title,
  now,
  labels,
  className,
}: MemoryLinksProps) {
  const words = { ...LABELS, ...labels };
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [selTool, setSelTool] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [pulses, setPulses] = useState<
    { key: number; fx: number; fy: number; tx: number; ty: number }[]
  >([]);
  const prevRef = useRef<{ using: string[]; recalling: string[]; ids: string[] }>({
    using: [],
    recalling: [],
    ids: memories.map((m) => m.id),
  });
  const ringRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pulseKey = useRef(0);

  const isOff = (id: string, fallback: boolean): boolean => off[id] ?? fallback;

  const visible = useMemo(() => (memories.length > 6 && !showAll ? memories.slice(0, 5) : memories), [memories, showAll]);
  const extra = memories.length - visible.length;
  const ringTools = tools;
  const rows = Math.max(visible.length + (extra > 0 ? 1 : 0), ringTools.length);

  const memPos = useMemo(
    () => {
      const count = visible.length + (extra > 0 ? 1 : 0);
      return Array.from({ length: count }, (_, i) => mgPos(i, count, -1));
    },
    [visible, extra],
  );
  const toolPos = useMemo(
    () => ringTools.map((_, i) => mgPos(i, ringTools.length, 1)),
    [ringTools],
  );
  const memIndex = useMemo(() => {
    const m = new Map<string, number>();
    visible.forEach((mem, i) => m.set(mem.id, i));
    return m;
  }, [visible]);

  function firePulse(target: { x: number; y: number }, from = { x: 50, y: 50 }) {
    const ring = ringRef.current;
    if (!ring) return;
    const key = pulseKey.current++;
    setPulses((v) => [
      ...v,
      {
        key,
        fx: ((from.x - 50) / 100) * ring.offsetWidth,
        fy: ((from.y - 50) / 100) * ring.offsetHeight,
        tx: ((target.x - 50) / 100) * ring.offsetWidth,
        ty: ((target.y - 50) / 100) * ring.offsetHeight,
      },
    ]);
    window.setTimeout(
      () => setPulses((v) => v.filter((p) => p.key !== key)),
      950,
    );
  }

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { using, recalling, ids: memories.map((m) => m.id) };
    for (const mem of memories) {
      const i = memIndex.get(mem.id);
      const t = ringTools.findIndex((tool) => tool.id === mem.via);
      if (!prev.ids.includes(mem.id) && i !== undefined && t >= 0) firePulse(memPos[i], toolPos[t]);
    }
    for (const id of using) {
      if (prev.using.includes(id)) continue;
      const i = ringTools.findIndex((t) => t.id === id);
      if (i >= 0 && !isOff(id, ringTools[i].disabled ?? false)) {
        firePulse(toolPos[i]);
      }
    }
    for (const id of recalling) {
      if (prev.recalling.includes(id)) continue;
      const i = memIndex.get(id);
      if (i !== undefined) firePulse(memPos[i]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [using, recalling, ringTools, memIndex]);

  function toggle(kind: "memory" | "tool", id: string, fallback: boolean) {
    const enabled = isOff(id, fallback);
    setOff((v) => ({ ...v, [id]: !enabled }));
    onToggle?.(kind, id, enabled);
  }

  function select(mem: Memory | null) {
    const id = mem === null ? null : mem.id;
    setSel(id);
    setSelTool(null);
    onSelect?.(mem);
  }

  const mark = useMemo(() => mgPixelRows(agent.id), [agent.id]);
  const activeTool = ringTools.find(
    (t) => using.includes(t.id) && !isOff(t.id, t.disabled ?? false),
  );
  const status =
    activeTool !== undefined
      ? words.using(activeTool.name)
      : recalling.length > 0
        ? words.recalling(recalling.length)
        : agent.subtitle;

  const selMem = memories.find((m) => m.id === sel);
  const ts = now ?? Date.now();
  const canAdd = onAddFiles !== undefined || (catalog !== undefined && catalog.length > 0);
  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onAddFiles?.([...files]);
    setAddOpen(false);
  };

  return (
    <div className={cn("ui-mg", className)}>
      <style href="ui-mg" precedence="default">{MG_CSS}</style>
      <div className="ui-mg__root">
        <div className="ui-mg__head">
          {title !== undefined && <span className="ui-mg__title">{title}</span>}
          <span className="ui-mg__count">
            {words.count(memories.length, tools.length)}
          </span>
        </div>

        <div
          ref={ringRef}
          className="ui-mg__ring"
          style={{ "--ui-mg-rows": rows } as CSSProperties}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            setAddOpen(false);
            setSelTool(null);
            if (sel !== null) select(null);
          }}
        >
          <svg className="ui-mg__links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {visible.map((mem, i) =>
              isOff(mem.id, mem.disabled ?? false) ? null : (
                <line
                  key={`ml-${mem.id}`}
                  x1={50}
                  y1={50}
                  x2={memPos[i].x}
                  y2={memPos[i].y}
                  stroke={
                    recalling.includes(mem.id)
                      ? "var(--ui-mg-focus)"
                      : "var(--ui-mg-border)"
                  }
                  strokeOpacity={recalling.includes(mem.id) ? 0.9 : 0.6}
                />
              ),
            )}
            {ringTools.map((t, i) =>
              isOff(t.id, t.disabled ?? false) ? null : (
                <line
                  key={`tl-${t.id}`}
                  x1={50}
                  y1={50}
                  x2={toolPos[i].x}
                  y2={toolPos[i].y}
                  stroke={
                    using.includes(t.id)
                      ? "var(--ui-mg-focus)"
                      : "var(--ui-mg-border)"
                  }
                  strokeOpacity={using.includes(t.id) ? 0.9 : 0.6}
                />
              ),
            )}
            {selMem !== undefined &&
              (selMem.related ?? []).map((rid) => {
                const j = memIndex.get(rid);
                const i = memIndex.get(selMem.id);
                if (j === undefined || i === undefined) return null;
                return (
                  <line
                    key={`rel-${selMem.id}-${rid}`}
                    x1={memPos[i].x}
                    y1={memPos[i].y}
                    x2={memPos[j].x}
                    y2={memPos[j].y}
                    stroke="var(--ui-mg-focus)"
                    strokeOpacity={0.45}
                    strokeDasharray="2 2"
                  />
                );
              })}
            {visible
              .filter((m) => m.replaces !== undefined)
              .map((m) => {
                const i = memIndex.get(m.id);
                const j = memIndex.get(m.replaces as string);
                if (i === undefined || j === undefined) return null;
                return (
                  <line
                    key={`rep-${m.id}`}
                    x1={memPos[i].x}
                    y1={memPos[i].y}
                    x2={memPos[j].x}
                    y2={memPos[j].y}
                    stroke="var(--ui-mg-muted)"
                    strokeOpacity={0.5}
                    strokeDasharray="1 3"
                  />
                );
              })}
          </svg>

          <div className="ui-mg__center">
            <button
              type="button"
              className="ui-mg__core"
              disabled={!canAdd}
              aria-label={canAdd ? words.addTo(agent.name) : agent.name}
              aria-expanded={canAdd ? addOpen : undefined}
              onClick={() => setAddOpen((v) => !v)}
            >
              {agent.logo ?? (
                <svg width="26" height="26" viewBox="0 0 5 5">
                  {mark.map((on, i) =>
                    on ? (
                      <rect
                        key={i}
                        x={i % 5}
                        y={Math.floor(i / 5)}
                        width="1"
                        height="1"
                        fill="currentColor"
                      />
                    ) : null,
                  )}
                </svg>
              )}
            </button>
            <span className="ui-mg__name">{agent.name}</span>
            <span
              className={cn(
                "ui-mg__sub",
                (activeTool !== undefined || recalling.length > 0) &&
                  "ui-mg__sub--busy",
              )}
            >
              {status}
            </span>
            {(activeTool !== undefined || recalling.length > 0) && (
              <span className="ui-mg__dots" aria-hidden="true">
                <span /><span /><span />
              </span>
            )}
            <span className="ui-mg__strip">
              {tools.map((t) => (
                <span
                  key={t.id}
                  className={cn(
                    "ui-mg__logo",
                    using.includes(t.id) && !isOff(t.id, t.disabled ?? false) &&
                      "ui-mg__logo--on",
                  )}
                  title={t.name}
                >
                  {t.logo ?? t.name.slice(0, 1)}
                </span>
              ))}
            </span>
          </div>

          {visible.map((mem, i) => {
            const replaced = memories.some((m) => m.replaces === mem.id);
            const isOld = mem.outdated === true || replaced;
            return (
              <div
                key={mem.id}
                className="ui-mg__spot"
                style={{ left: `${memPos[i].x}%`, top: `${memPos[i].y}%` }}
              >
                <button
                  type="button"
                  className={cn(
                    "ui-mg__card",
                    isOff(mem.id, mem.disabled ?? false) && "ui-mg__card--off",
                    isOld && "ui-mg__card--old",
                  )}
                  aria-expanded={sel === mem.id}
                  onClick={() => select(sel === mem.id ? null : mem)}
                >
                  <span className="ui-mg__text">{mem.text}</span>
                  <span className="ui-mg__src">{mem.source}</span>
                  {mem.via !== undefined && (
                    <span className="ui-mg__via">{words.via(tools.find((t) => t.id === mem.via)?.name ?? mem.via)}</span>
                  )}
                </button>
                {sel === mem.id && (
                  <span className={cn("ui-mg__details", memPos[i].y > 50 && "ui-mg__details--up")}>
                    {mem.tag !== undefined && (
                      <span className="ui-mg__drow">
                        <b>{mem.tag}</b>
                      </span>
                    )}
                    {mem.artifact !== undefined && (
                      <span className="ui-mg__drow">
                        {mgArtifactIcon(mem.artifact)}
                        <b>{mem.artifact.name}</b>
                        {mem.artifact.href !== undefined && (
                          <a
                            className="ui-mg__open"
                            href={mem.artifact.href}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {words.open}
                            <ExternalLink size={9} aria-hidden="true" />
                          </a>
                        )}
                      </span>
                    )}
                    <span className="ui-mg__drow">{mem.source}</span>
                    {(mem.learned !== undefined || mem.uses !== undefined) && (
                      <span className="ui-mg__drow">
                        {mem.learned !== undefined && words.date(mem.learned)}
                        {mem.learned !== undefined && mem.uses !== undefined && " · "}
                        {mem.uses !== undefined && words.uses(mem.uses)}
                      </span>
                    )}
                    {onToggle !== undefined && (
                      <span className="ui-mg__drow">
                        {words.enabled}
                        <span className="ui-mg__switch">
                          <button
                            type="button"
                            role="switch"
                            aria-label={words.enabled}
                            aria-checked={!isOff(mem.id, mem.disabled ?? false)}
                            className={cn(
                              "ui-mg__switchbtn",
                              !isOff(mem.id, mem.disabled ?? false) &&
                                "ui-mg__switchbtn--on",
                            )}
                            onClick={() => toggle("memory", mem.id, mem.disabled ?? false)}
                          >
                            <span className="ui-mg__knob" />
                          </button>
                        </span>
                      </span>
                    )}
                    {onForget !== undefined && (
                      <button
                        type="button"
                        className="ui-mg__forget"
                        onClick={() => onForget(mem)}
                      >
                        <Trash2 size={10} aria-hidden="true" />
                        {words.forget}
                      </button>
                    )}
                  </span>
                )}
              </div>
            );
          })}

          {extra > 0 && (
            <div
              className="ui-mg__spot"
              style={{
                left: `${memPos[visible.length].x}%`,
                top: `${memPos[visible.length].y}%`,
              }}
            >
              <button type="button" className="ui-mg__card ui-mg__card--more" onClick={() => setShowAll(true)}>
                <span className="ui-mg__more">{words.more(extra)}</span>
              </button>
            </div>
          )}

          {ringTools.map((t, i) => (
            <div
              key={t.id}
              className="ui-mg__spot"
              style={{ left: `${toolPos[i].x}%`, top: `${toolPos[i].y}%` }}
            >
              <button
                type="button"
                className={cn(
                  "ui-mg__card",
                  isOff(t.id, t.disabled ?? false) && "ui-mg__card--off",
                )}
                aria-expanded={selTool === t.id}
                onClick={() => {
                  if (sel !== null) select(null);
                  setSelTool(selTool === t.id ? null : t.id);
                }}
              >
                <span className="ui-mg__src">
                  {t.logo} {t.name}
                </span>
                <span className="ui-mg__text">{t.access}</span>
              </button>
              {selTool === t.id && (
                <span className={cn("ui-mg__details", toolPos[i].y > 50 && "ui-mg__details--up")}>
                  <span className="ui-mg__drow">
                    <b>{t.scope}</b>
                  </span>
                  {t.note !== undefined && (
                    <span className="ui-mg__drow">{t.note}</span>
                  )}
                  <span className="ui-mg__drow">
                    {t.used !== undefined && words.ago(ts - t.used)}
                    {t.used !== undefined && t.calls !== undefined && " · "}
                    {t.calls !== undefined && words.calls(t.calls)}
                  </span>
                  {onToggle !== undefined && (
                    <span className="ui-mg__drow">
                      {words.enabled}
                      <span className="ui-mg__switch">
                        <button
                          type="button"
                          role="switch"
                          aria-label={words.enabled}
                          aria-checked={!isOff(t.id, t.disabled ?? false)}
                          className={cn(
                            "ui-mg__switchbtn",
                            !isOff(t.id, t.disabled ?? false) &&
                              "ui-mg__switchbtn--on",
                          )}
                          onClick={() => toggle("tool", t.id, t.disabled ?? false)}
                        >
                          <span className="ui-mg__knob" />
                        </button>
                      </span>
                    </span>
                  )}
                </span>
              )}
            </div>
          ))}

          {pulses.map((p) => (
            <span
              key={p.key}
              className="ui-mg__pulse"
              style={{ "--fx": `${p.fx}px`, "--fy": `${p.fy}px`, "--tx": `${p.tx}px`, "--ty": `${p.ty}px` } as CSSProperties}
            />
          ))}

          {addOpen && (
            <span className="ui-mg__add">
              <span className="ui-mg__addhead">
                {words.add}
                <button
                  type="button"
                  className="ui-mg__close"
                  aria-label={words.close}
                  onClick={() => setAddOpen(false)}
                >
                  <X size={12} />
                </button>
              </span>
              {onAddFiles !== undefined && (
                <button
                  type="button"
                  className="ui-mg__drop"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(e.dataTransfer.files);
                  }}
                >
                  <Upload size={14} aria-hidden="true" />
                  {words.drop}
                </button>
              )}
              {onAddFiles !== undefined && (
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  hidden
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              )}
              {catalog !== undefined && catalog.length > 0 && (
                <span className="ui-mg__cat">
                  {catalog.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="ui-mg__catitem"
                      onClick={() => {
                        onAddTool?.(t);
                        setAddOpen(false);
                      }}
                    >
                      <span className="ui-mg__logo">{t.logo ?? t.name.slice(0, 1)}</span>
                      <span>
                        {t.name}
                        {t.scope !== "" && <small> · {t.scope}</small>}
                      </span>
                    </button>
                  ))}
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
