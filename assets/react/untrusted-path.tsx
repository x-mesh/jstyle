"use client";

import { useMemo, type CSSProperties, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Bot = (props: IconProps) => <Icon {...props}><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></Icon>;
const Globe = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Icon>;
const ShieldAlert = (props: IconProps) => <Icon {...props}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M12 8v4" /><path d="M12 16h.01" /></Icon>;
const User = (props: IconProps) => <Icon {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface TaintParticipant {
  id: string;
  name: string;
  kind?: "person" | "agent" | "tool" | "source";
  /** Untrusted content arrives from it — taint starts here. */
  untrusted?: boolean;
  logo?: ReactNode;
  color?: string;
}

export interface TaintMessage {
  id: string;
  from: string;
  to: string;
  label: string;
  kind?: "call" | "reply";
  /** The message it answers. */
  replyTo?: string;
  tainted?: boolean;
  /** Why a guardrail stopped it — taint goes no further. */
  blocked?: string;
  detail?: string;
}

const TAINT_CSS = `
.ui-taint, .ui-taint * { box-sizing: border-box; }
:where(.ui-taint :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-taint {
  width: 100%;
  --ui-taint-surface: var(--jk-surface, #ffffff);
  --ui-taint-border: var(--jk-line-strong, #e4e4e7);
  --ui-taint-ink: var(--jk-ink, #18181b);
  --ui-taint-muted: var(--jk-sub, #71717a);
  --ui-taint-focus: var(--jk-focus, #2563eb);
  --ui-taint-red: var(--jk-red-text, #c81e1e);
  --ui-taint-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-taint-primary: var(--jk-primary, #18181b);
  --ui-taint-on-primary: var(--jk-on-primary, #ffffff);
  --ui-taint-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-taint {
  --ui-taint-surface: var(--jk-surface, #18181b);
  --ui-taint-border: var(--jk-line-strong, #3f3f46);
  --ui-taint-ink: var(--jk-ink, #fafafa);
  --ui-taint-muted: var(--jk-sub, #a1a1aa);
  --ui-taint-focus: var(--jk-focus, #60a5fa);
  --ui-taint-red: var(--jk-red-text, #f87171);
  --ui-taint-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-taint-primary: var(--jk-primary, #fafafa);
  --ui-taint-on-primary: var(--jk-on-primary, #18181b);
  --ui-taint-red-fill: var(--jk-red, #f44712);
}
.ui-taint {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  background: var(--ui-taint-surface);
  border: 1px solid var(--ui-taint-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
  color: var(--ui-taint-ink);
}
.ui-taint__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-taint-border);
}
.ui-taint__title {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  letter-spacing: -0.01em;
}
.ui-taint__run {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  color: var(--ui-taint-muted);
  border: 1px solid var(--ui-taint-border);
  border-radius: var(--jk-radius-pill, 999px);
  padding: 2px 7px;
}
.ui-taint__rundot {
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-taint-muted);
}
.ui-taint__run[data-on="1"] .ui-taint__rundot {
  background: var(--ui-taint-primary);
  animation: taint-pulse 1.4s ease-in-out infinite;
}
@keyframes taint-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.ui-taint__cols { padding: 10px 12px 12px; overflow-x: auto; }
.ui-taint__inner { min-width: calc(var(--taint-n) * 110px); }
.ui-taint__lifehead {
  display: grid;
  position: relative;
  z-index: 1;
}
.ui-taint__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
  text-align: center;
}
.ui-taint__icon {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: var(--jk-radius-s, 8px);
  border: 1px solid var(--ui-taint-border);
  background: var(--ui-taint-surface);
  color: var(--ui-taint-muted);
}
.ui-taint__icon svg {
  width: 15px;
  height: 15px;
}
.ui-taint__cell[data-untrusted="1"] .ui-taint__icon {
  border-color: var(--ui-taint-red-fill);
  color: var(--ui-taint-red);
}
.ui-taint__name {
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-taint__tag { font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-taint-red); }
.ui-taint__rows { list-style: none; margin: 0; padding: 0 0; }
.ui-taint__msg { position: relative; padding: 6px 0; }
.ui-taint__life {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  border-left: 1.5px dashed var(--ui-taint-border);
}
.ui-taint__life[data-taint="1"] {
  border-left-color: color-mix(in srgb, var(--ui-taint-red) 55%, transparent);
}
.ui-taint__track { position: relative; height: 10px; color: var(--ui-taint-muted); }
.ui-taint__track[data-taint="1"] { color: var(--ui-taint-red); }
.ui-taint__bar {
  position: absolute;
  top: 4px;
  height: 2px;
  border-radius: var(--jk-radius-pill, 999px);
  background: currentColor;
}
.ui-taint__msg[data-kind="reply"] .ui-taint__bar {
  background: repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 11px);
}
.ui-taint__msg[data-live] .ui-taint__bar { animation: taint-pulse 1.6s ease-in-out infinite; }
.ui-taint__arrow {
  position: absolute;
  top: 1px;
  width: 0;
  height: 0;
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
}
.ui-taint__arrow[data-dir="r"] { border-left: 6px solid currentColor; }
.ui-taint__arrow[data-dir="l"] { border-right: 6px solid currentColor; }
.ui-taint__stop {
  position: absolute;
  top: -2px;
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border-radius: var(--jk-radius-pill, 999px);
  transform: translateX(-50%);
  background: var(--ui-taint-red);
  color: var(--ui-taint-surface);
}
.ui-taint__self { position: absolute; top: 1px; width: 8px; height: 8px; border-radius: var(--jk-radius-pill, 999px); transform: translateX(-50%); background: currentColor; }
.ui-taint__label {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 5px;
  padding: 0 7px 3px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.ui-taint__label > * { background: var(--ui-taint-surface); }
.ui-taint__label[data-taint="1"] {
  color: var(--ui-taint-red);
}
.ui-taint__chip {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-taint-muted);
  border: 1px solid var(--ui-taint-border);
  border-radius: var(--jk-radius-s, 8px);
  padding: 1px 6px;
}
.ui-taint__chip--bad { color: var(--ui-taint-red); border-color: color-mix(in srgb, var(--ui-taint-red-fill) 40%, transparent); }
.ui-taint__detail {
  flex-basis: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-taint-muted);
  background: color-mix(in srgb, var(--ui-taint-border) 45%, var(--ui-taint-surface));
  border-radius: var(--jk-radius-xs, 6px);
  padding: 3px 6px;
  overflow-wrap: anywhere;
}
.ui-taint__label[data-taint="1"] .ui-taint__detail {
  color: var(--ui-taint-red);
}
.ui-taint__blocked {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: 4px 0 0;
  font-size: var(--jk-text-caption, 11px);
  line-height: 1.4;
  color: var(--ui-taint-red);
  background: var(--ui-taint-red-tint);
  border: 1px solid color-mix(in srgb, var(--ui-taint-red-fill) 35%, transparent);
  border-radius: var(--jk-radius-s, 8px);
  padding: 4px 8px;
}
.ui-taint__blocked svg {
  width: 13px;
  height: 13px;
  flex: none;
  margin-top: 1px;
}
.ui-taint__blocked strong {
  font-weight: 700;
}
.ui-taint__blocked span {
  color: color-mix(in srgb, var(--ui-taint-red) 80%, var(--ui-taint-ink));
}
@media (prefers-reduced-motion: reduce) {
  .ui-taint__run[data-on="1"] .ui-taint__rundot,
  .ui-taint__msg[data-live] .ui-taint__bar {
    animation: none;
  }
}
`;

function taintIcon(kind: TaintParticipant["kind"]) {
  if (kind === "agent") return <Bot aria-hidden="true" />;
  if (kind === "tool") return <Wrench aria-hidden="true" />;
  if (kind === "source") return <Globe aria-hidden="true" />;
  return <User aria-hidden="true" />;
}

export type UntrustedPathProps = {
  /** One column each, in order. Someone only named in a message gets a column at the end. */
  participants: TaintParticipant[];
  /** The run in order, top to bottom — taint is worked out from it. */
  messages: TaintMessage[];
  /** False once the run is over — the last bar stops shimmering. */
  running?: boolean;
  /** The guardrail's name on a blocked message's card. */
  guard?: string;
  title?: string;
  labels?: Partial<UntrustedPathLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type UntrustedPathLabels = {
  title: string;
  running: string;
  done: string;
  guard: string;
  untrusted: string;
  tainted: string;
  route: (from: string, to: string) => string;
};

const LABELS: UntrustedPathLabels = {
  title: "Taint flow",
  running: "Running",
  done: "Run complete",
  guard: "Guardrail",
  untrusted: "Untrusted",
  tainted: "Tainted",
  route: (from, to) => `${from} to ${to}`,
};

export function UntrustedPath({
  participants,
  messages,
  running = true,
  guard,
  title,
  labels,
  className,
}: UntrustedPathProps) {
  const words = { ...LABELS, ...labels };
  const columns = useMemo<TaintParticipant[]>(() => {
    const known = new Set(participants.map((p) => p.id));
    const extra = new Set(messages.flatMap((m) => [m.from, m.to]).filter((id) => !known.has(id)));
    return [...participants, ...[...extra].map((id) => ({ id, name: id }))];
  }, [participants, messages]);
  const n = Math.max(1, columns.length);
  const colPct = (id: string) => ((columns.findIndex((p) => p.id === id) + 0.5) / n) * 100;
  const nameOf = (id: string) => columns.find((p) => p.id === id)?.name ?? id;

  const rows = useMemo(() => {
    const reached = new Set(participants.filter((p) => p.untrusted).map((p) => p.id));
    return messages.map((msg) => {
      const before = new Set(reached);
      const tainted = msg.tainted ?? reached.has(msg.from);
      if (!msg.blocked && tainted) reached.add(msg.to);
      return { msg, tainted, before };
    });
  }, [participants, messages]);

  return (
    <div className={cn("ui-taint", className)}>
      <style href="ui-taint" precedence="default">{TAINT_CSS}</style>
      <div className="ui-taint__head">
        <span className="ui-taint__title">{title ?? words.title}</span>
        <span className="ui-taint__run" data-on={running ? "1" : "0"} style={{ marginLeft: "auto" }}>
          <span className="ui-taint__rundot" />
          {running ? words.running : words.done}
        </span>
      </div>
      <div className="ui-taint__cols" role="region" aria-label={title ?? words.title} tabIndex={0}>
        <div className="ui-taint__inner" style={{ "--taint-n": n } as CSSProperties}>
          <div className="ui-taint__lifehead" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {columns.map((p) => (
              <div key={p.id} className="ui-taint__cell" data-untrusted={p.untrusted ? "1" : "0"}>
                <span className="ui-taint__icon" style={p.color ? { color: p.color, borderColor: p.color } : undefined}>
                  {p.logo ?? taintIcon(p.kind)}
                </span>
                <span className="ui-taint__name" title={p.name}>{p.name}</span>
                {p.untrusted ? <span className="ui-taint__tag">{words.untrusted}</span> : null}
              </div>
            ))}
          </div>
          <ol className="ui-taint__rows">
            {rows.map(({ msg, tainted, before }, i) => {
              const self = msg.from === msg.to;
              const x1 = colPct(msg.from);
              const x2 = colPct(msg.to);
              const lo = Math.min(x1, x2);
              const hi = Math.max(x1, x2);
              const side = self ? 50 / n : 0;
              const dir = x2 >= x1 ? "r" : "l";
              const taint = tainted ? "1" : "0";
              const answered = msg.replyTo ? (messages.find((m) => m.id === msg.replyTo)?.label ?? msg.replyTo) : null;
              return (
                <li
                  key={msg.id}
                  className="ui-taint__msg"
                  data-kind={msg.kind ?? "call"}
                  data-live={running && i === rows.length - 1 && !msg.blocked ? "" : undefined}
                  aria-label={[words.route(nameOf(msg.from), nameOf(msg.to)), msg.label, tainted && words.tainted, msg.blocked && `${guard ?? words.guard}: ${msg.blocked}`].filter(Boolean).join(", ")}
                >
                  {columns.map((p) => (
                    <span key={p.id} className="ui-taint__life" data-taint={before.has(p.id) ? "1" : "0"} style={{ left: `${colPct(p.id)}%` }} aria-hidden="true" />
                  ))}
                  <div
                    className="ui-taint__label"
                    data-taint={taint}
                    style={{
                      marginLeft: `${lo - side}%`,
                      marginRight: `${100 - hi - side}%`,
                      justifyContent: self ? "center" : dir === "r" ? "flex-start" : "flex-end",
                    }}
                  >
                    <span>{msg.label}</span>
                    {tainted ? <span className="ui-taint__chip ui-taint__chip--bad">{words.tainted}</span> : null}
                    {answered ? <span className="ui-taint__chip">↩ {answered}</span> : null}
                    {msg.detail ? <span className="ui-taint__detail">{msg.detail}</span> : null}
                  </div>
                  <div className="ui-taint__track" data-taint={taint} aria-hidden="true">
                    {self ? (
                      <span className="ui-taint__self" style={{ left: `${lo}%` }} />
                    ) : (
                      <span className="ui-taint__bar" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
                    )}
                    {msg.blocked ? (
                      <span className="ui-taint__stop" style={{ left: `${(x1 + x2) / 2}%` }}>
                        <X size={10} />
                      </span>
                    ) : self ? null : (
                      <span className="ui-taint__arrow" data-dir={dir} style={{ left: dir === "r" ? `calc(${hi}% - 6px)` : `${lo}%` }} />
                    )}
                  </div>
                  {msg.blocked ? (
                    <div className="ui-taint__blocked">
                      <ShieldAlert aria-hidden="true" />
                      <span>
                        <strong>{guard ?? words.guard}</strong> · {msg.blocked}
                      </span>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
