"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Bot = (props: IconProps) => <Icon {...props}><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></Icon>;
const Brain = (props: IconProps) => <Icon {...props}><path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const User = (props: IconProps) => <Icon {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type TokenApp = {
  name: string;
  path?: string;
  icon?: ReactNode;
  color?: string;
  tile?: ReactNode;
};

export type TokenSource = {
  id: string;
  label: string;
  kind?: "system" | "user" | "agent" | "tool" | "file" | "memory";
  color?: string;
  avatar?: ReactNode;
  apps?: TokenApp[];
  total?: number;
  file?: string;
};

export type TokenModel = {
  id: string;
  label: string;
  logo?: ReactNode;
  price?: number;
  color?: string;
};

export type TokenOutcome = {
  id: string;
  label: string;
  tone?: "delivered" | "retried" | "wasted";
  color?: string;
};

export type TokenLink = {
  from: string;
  to: string;
  tokens: number;
  cost?: number;
};

function tflHash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function tflPixels(s: string) {
  const h = tflHash(s);
  return Array.from({ length: 16 }, (_, i) => (h >>> (i * 2)) & 3);
}

function tflFmtTokens(n: number) {
  if (n >= 999_500) {
    const v = n / 1_000_000;
    return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10}M`;
  }
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

function tflFmtCost(n: number) {
  if (n >= 100) return `$${Math.round(n)}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return n === 0 ? "$0" : `$${n.toFixed(3)}`;
}

/** Every text the component writes itself. */
export type TokenStreamsLabels = {
  total: (tokens: string) => string;
  tokens: (tokens: string) => string;
  price: (amount: string) => string;
  flow: (from: string, to: string) => string;
};

const LABELS: TokenStreamsLabels = {
  total: (tokens) => `${tokens} tokens total`,
  tokens: (tokens) => `${tokens} tokens`,
  price: (amount) => `${amount} / 1M tok`,
  flow: (from, to) => `${from} → ${to}`,
};

const TFL_KIND_COLOR: Record<string, string> = {
  system: "#8b5cf6",
  user: "#3b82f6",
  agent: "#22d3ee",
  tool: "#22c55e",
  file: "#f59e0b",
  memory: "#ec4899",
};

const TFL_TONE_COLOR: Record<string, string> = {
  delivered: "#22c55e",
  retried: "#f59e0b",
  wasted: "#ef4444",
};

const TFL_CSS = `
.ui-tfl, .ui-tfl * { box-sizing: border-box; }
:where(.ui-tfl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-tfl {
  width: 100%;
  --ui-tfl-surface: var(--jk-surface, #ffffff);
  --ui-tfl-border: var(--jk-line-strong, #e4e4e7);
  --ui-tfl-ink: var(--jk-ink, #18181b);
  --ui-tfl-muted: var(--jk-sub, #71717a);
  --ui-tfl-focus: var(--jk-focus, #2563eb);
  --ui-tfl-primary: var(--jk-primary, #18181b);
  --ui-tfl-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-tfl {
  --ui-tfl-surface: var(--jk-surface, #18181b);
  --ui-tfl-border: var(--jk-line-strong, #3f3f46);
  --ui-tfl-ink: var(--jk-ink, #fafafa);
  --ui-tfl-muted: var(--jk-sub, #a1a1aa);
  --ui-tfl-focus: var(--jk-focus, #60a5fa);
  --ui-tfl-primary: var(--jk-primary, #fafafa);
  --ui-tfl-on-primary: var(--jk-on-primary, #18181b);
}
.ui-tfl {
  position: relative;
  border: 1px solid var(--ui-tfl-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-tfl-surface);
  color: var(--ui-tfl-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  padding: 10px 12px;
}
.ui-tfl__head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.ui-tfl__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-tfl__tot {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tfl-muted);
}
.ui-tfl__scroll {
  overflow-x: auto;
  padding: 3px;
  margin: -3px;
}
.ui-tfl__stage {
  position: relative;
  min-width: 600px;
  display: flex;
  justify-content: space-between;
  gap: 48px;
  align-items: stretch;
}
.ui-tfl__col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  justify-content: center;
}
.ui-tfl .ui-tfl__card {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--ui-tfl-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-tfl-surface);
  padding: 5px 8px;
  width: 168px;
  position: relative;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.ui-tfl .ui-tfl__card:focus-visible,
.ui-tfl .ui-tfl__link:focus-visible {
  outline: 2px solid var(--ui-tfl-focus);
  outline-offset: 1px;
}
.ui-tfl .ui-tfl__card[aria-pressed="true"] {
  border-color: var(--ui-tfl-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-tfl-primary) 25%, transparent);
}
.ui-tfl__tile {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--tfl-c, var(--ui-tfl-muted)) 14%, var(--ui-tfl-surface));
  color: var(--tfl-c, var(--ui-tfl-muted));
  flex-shrink: 0;
}
.ui-tfl__tile svg {
  width: 14px;
  height: 14px;
}
.ui-tfl__names {
  flex: 1;
  min-width: 0;
}
.ui-tfl__name {
  display: block;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-tfl__path {
  display: block;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tfl-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-tfl__val {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tfl-muted);
  flex-shrink: 0;
}
.ui-tfl__sub {
  display: flex;
  gap: 4px;
  max-width: 168px;
  padding: 4px 0 0 8px;
  flex-wrap: wrap;
}
.ui-tfl__app {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-tfl-muted);
  border: 1px solid var(--ui-tfl-border);
  border-radius: var(--jk-radius-pill, 999px);
  padding: 1px 6px;
  background: var(--ui-tfl-surface);
}
.ui-tfl__appdot {
  width: 6px;
  height: 6px;
  border-radius: 2px;
}
.ui-tfl__px {
  display: grid;
  grid-template-columns: repeat(4, 4px);
  gap: 1px;
}
.ui-tfl__px span {
  width: 4px;
  height: 4px;
  border-radius: 1px;
}
.ui-tfl__wires {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
.ui-tfl__wire {
  fill: none;
  opacity: 0.4;
  pointer-events: stroke;
}
.ui-tfl__wire[data-dim] {
  opacity: 0.12;
}
.ui-tfl__wire:hover {
  opacity: 0.75;
}
.ui-tfl__tip {
  position: absolute;
  z-index: 5;
  background: var(--ui-tfl-surface);
  border: 1px solid var(--ui-tfl-border);
  border-radius: var(--jk-radius-s, 8px);
  padding: 4px 8px;
  font-size: var(--jk-text-caption, 11px);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.12);
  pointer-events: none;
  white-space: nowrap;
  display: flex;
  gap: 5px;
}
.ui-tfl__tip span {
  color: var(--ui-tfl-muted);
}
.ui-tfl .ui-tfl__links {
  list-style: none;
  margin: 12px 0 0;
  padding: 6px 0 0;
  border-top: 1px solid var(--ui-tfl-border);
}
.ui-tfl .ui-tfl__link {
  display: flex;
  gap: 8px;
  width: 100%;
  border: 0;
  padding: 4px 2px;
  background: none;
  color: var(--ui-tfl-muted);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  text-align: left;
}
.ui-tfl button.ui-tfl__link {
  cursor: pointer;
}
.ui-tfl__linkname {
  flex: 1;
  min-width: 0;
  color: var(--ui-tfl-ink);
}
`;

export type TokenStreamsProps = {
  title?: string;
  sources?: TokenSource[];
  models?: TokenModel[];
  outcomes?: TokenOutcome[];
  links: TokenLink[];
  /** Called when a flow is picked, on the chart or in the list under it. */
  onSelectLink?: (link: TokenLink) => void;
  labels?: Partial<TokenStreamsLabels>;
  className?: string;
};

const TFL_KIND_ICON: Record<string, ReactNode> = {
  system: <FileText aria-hidden />,
  user: <User aria-hidden />,
  agent: <Bot aria-hidden />,
  tool: <Wrench aria-hidden />,
  file: <FileText aria-hidden />,
  memory: <Brain aria-hidden />,
};

const TFL_TONE_ICON: Record<string, ReactNode> = {
  delivered: <Check aria-hidden />,
  retried: <RotateCcw aria-hidden />,
  wasted: <X aria-hidden />,
};

const TFL_MODEL_COLORS = ["#8b5cf6", "#22d3ee", "#f59e0b", "#ec4899", "#22c55e"];

type TflNode = { id: string; label: string; color: string; tile: ReactNode; note?: string; tokens?: number; apps?: TokenApp[] };

export function TokenStreams({
  title,
  sources = [],
  models = [],
  outcomes = [],
  links,
  onSelectLink,
  labels,
  className,
}: TokenStreamsProps) {
  const words = { ...LABELS, ...labels };
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const [picked, setPicked] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; i: number } | null>(null);
  const [wires, setWires] = useState<(string | null)[]>([]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const base = stage.getBoundingClientRect();
      const zoom = stage.currentCSSZoom ?? 1;
      const next = links.map((l) => {
        const from = cardRefs.current.get(l.from)?.getBoundingClientRect();
        const to = cardRefs.current.get(l.to)?.getBoundingClientRect();
        if (!from || !to) return null;
        const x1 = (from.right - base.left) / zoom;
        const y1 = (from.top + from.height / 2 - base.top) / zoom;
        const y2 = (to.top + to.height / 2 - base.top) / zoom;
        if (to.left < from.right) {
          const back = (to.right - base.left) / zoom;
          return `M ${x1} ${y1} C ${x1 + 36} ${y1}, ${back + 36} ${y2}, ${back} ${y2}`;
        }
        const x2 = (to.left - base.left) / zoom;
        const mx = (x1 + x2) / 2;
        return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
      });
      setWires((prev) => (prev.length === next.length && prev.every((d, i) => d === next[i]) ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [links, sources, models, outcomes]);

  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();
  for (const l of links) {
    outgoing.set(l.from, (outgoing.get(l.from) ?? 0) + l.tokens);
    incoming.set(l.to, (incoming.get(l.to) ?? 0) + l.tokens);
  }
  const through = (id: string) => Math.max(incoming.get(id) ?? 0, outgoing.get(id) ?? 0);
  const total = links.reduce((sum, l) => (incoming.has(l.from) ? sum : sum + l.tokens), 0);
  const widest = Math.max(1, ...links.map((l) => l.tokens));

  const columns: TflNode[][] = [
    sources.map((s) => ({
      id: s.id, label: s.label, note: s.file, tokens: s.total, apps: s.apps,
      color: s.color ?? TFL_KIND_COLOR[s.kind ?? "system"],
      tile: s.avatar ?? TFL_KIND_ICON[s.kind ?? "system"],
    })),
    models.map((m, i) => ({
      id: m.id, label: m.label,
      note: m.price === undefined ? undefined : words.price(tflFmtCost(m.price)),
      color: m.color ?? TFL_MODEL_COLORS[i % TFL_MODEL_COLORS.length],
      tile: m.logo ?? (
        <span className="ui-tfl__px">
          {tflPixels(m.id).map((v, j) => (
            <span key={j} style={{ background: `color-mix(in srgb, var(--tfl-c) ${25 + v * 25}%, transparent)` }} />
          ))}
        </span>
      ),
    })),
    outcomes.map((o) => ({
      id: o.id, label: o.label,
      color: o.color ?? TFL_TONE_COLOR[o.tone ?? "delivered"],
      tile: TFL_TONE_ICON[o.tone ?? "delivered"],
    })),
  ];
  const nodes = new Map(columns.flat().map((node) => [node.id, node]));
  const touches = (l: TokenLink) => l.from === picked || l.to === picked;
  const name = (id: string) => nodes.get(id)?.label ?? id;

  return (
    <div className={cn("ui-tfl", className)}>
      <style href="ui-tfl" precedence="default">
        {TFL_CSS}
      </style>
      <div className="ui-tfl__head">
        {title ? <span className="ui-tfl__title">{title}</span> : null}
        <span className="ui-tfl__tot">{words.total(tflFmtTokens(total))}</span>
      </div>
      <div className="ui-tfl__scroll">
        <div className="ui-tfl__stage" ref={stageRef}>
          <svg className="ui-tfl__wires" aria-hidden>
            {links.map((l, i) =>
              wires[i] ? (
                <path
                  key={i}
                  d={wires[i]}
                  className="ui-tfl__wire"
                  data-dim={picked !== null && !touches(l) ? "" : undefined}
                  stroke={nodes.get(l.from)?.color ?? "var(--ui-tfl-muted)"}
                  strokeWidth={1.5 + (l.tokens / widest) * 8}
                  style={{ cursor: onSelectLink ? "pointer" : undefined }}
                  onPointerMove={(e) => {
                    const base = stageRef.current!.getBoundingClientRect();
                    const zoom = stageRef.current!.currentCSSZoom ?? 1;
                    setTip({ x: (e.clientX - base.left) / zoom, y: (e.clientY - base.top) / zoom, i });
                  }}
                  onPointerLeave={() => setTip(null)}
                  onClick={() => onSelectLink?.(l)}
                />
              ) : null,
            )}
          </svg>
          {columns.map((column, c) => (
            <div key={c} className="ui-tfl__col">
              {column.map((node) => (
                <div key={node.id}>
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) cardRefs.current.set(node.id, el);
                      else cardRefs.current.delete(node.id);
                    }}
                    className="ui-tfl__card"
                    aria-pressed={picked === node.id}
                    onClick={() => setPicked(picked === node.id ? null : node.id)}
                    style={{ "--tfl-c": node.color } as CSSProperties}
                  >
                    <span className="ui-tfl__tile">{node.tile}</span>
                    <span className="ui-tfl__names">
                      <span className="ui-tfl__name" title={node.label}>{node.label}</span>
                      {node.note ? <span className="ui-tfl__path">{node.note}</span> : null}
                    </span>
                    <span className="ui-tfl__val">{tflFmtTokens(node.tokens ?? through(node.id))}</span>
                  </button>
                  {node.apps?.length ? (
                    <div className="ui-tfl__sub">
                      {node.apps.map((a) => (
                        <span key={a.name} className="ui-tfl__app" title={a.path}>
                          {a.icon ?? a.tile ?? <span className="ui-tfl__appdot" style={{ background: a.color ?? "var(--ui-tfl-muted)" }} />}
                          {a.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
          {tip && links[tip.i] ? (
            <div className="ui-tfl__tip" style={{ left: tip.x + 10, top: tip.y + 10 }}>
              <b>{words.tokens(tflFmtTokens(links[tip.i].tokens))}</b>
              {links[tip.i].cost !== undefined ? <span>{tflFmtCost(links[tip.i].cost!)}</span> : null}
            </div>
          ) : null}
        </div>
      </div>
      {picked !== null && links.some(touches) ? (
        <ul className="ui-tfl__links">
          {links.filter(touches).map((l, i) => {
            const row = (
              <>
                <span className="ui-tfl__linkname">{words.flow(name(l.from), name(l.to))}</span>
                <span>{words.tokens(tflFmtTokens(l.tokens))}</span>
                {l.cost !== undefined ? <span>{tflFmtCost(l.cost)}</span> : null}
              </>
            );
            return (
              <li key={i}>
                {onSelectLink ? (
                  <button type="button" className="ui-tfl__link" onClick={() => onSelectLink(l)}>{row}</button>
                ) : (
                  <span className="ui-tfl__link">{row}</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
