"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type LoopStepStatus = "queued" | "running" | "done" | "failed";

export type LoopTool = { name: string; logo?: ReactNode };

export type LoopAgent = { id?: string; name?: string; color?: string };

export type LoopStep = {
  id: string;
  label: string;
  status?: LoopStepStatus;
  agent?: LoopAgent;
  model?: string;
  logo?: ReactNode;
  summary?: string;
  time?: number;
  tokens?: number;
  progress?: number;
  tools?: LoopTool[];
};

export type LoopBack = {
  id?: string;
  from: string;
  to: string;
  count: number;
  label?: string;
  reasons?: string[];
};

export type LoopArtifact = {
  id: string;
  title: string;
  kind: "screenshot" | "log";
  step?: string;
  status?: "pass" | "fail";
  src?: string;
  preview?: string;
  lines?: string[];
  meta?: string;
  logo?: ReactNode;
};

export type LoopSelection =
  | { step: LoopStep }
  | { loop: LoopBack }
  | { artifact: LoopArtifact };

export interface AgentLoopProps {
  steps: LoopStep[];
  loops?: LoopBack[];
  artifacts?: LoopArtifact[];
  logo?: ReactNode;
  title?: string;
  subtitle?: string;
  iteration?: number;
  onSelect?: (sel: LoopSelection | null) => void;
  children?: ReactNode;
  labels?: Partial<AgentLoopLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type AgentLoopLabels = {
  title: string;
  iteration: (n: number) => string;
  status: Record<LoopStepStatus, string>;
  time: (ms: number) => string;
  tokens: (tokens: string) => string;
  times: (n: number) => string;
  result: Record<"pass" | "fail", string>;
};

const LABELS: AgentLoopLabels = {
  title: "Agent loop",
  iteration: (n) => `Iteration ${n}`,
  status: { queued: "Queued", running: "Running", done: "Done", failed: "Failed" },
  time: defaultFormatTime,
  tokens: (tokens) => `${tokens} tokens`,
  times: (n) => `${n}×`,
  result: { pass: "Pass", fail: "Fail" },
};

function defaultFormatTime(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}

function formatTokens(n: number) {
  if (n < 1000) return String(n);
  const v = n / 1000;
  return `${v >= 100 ? Math.round(v) : Math.round(v * 10) / 10}K`;
}

const ALP_CSS = `
.ui-alp, .ui-alp * { box-sizing: border-box; }
:where(.ui-alp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-alp {
  width: 100%;
  --ui-alp-surface: var(--jk-surface, #ffffff);
  --ui-alp-border: var(--jk-line-strong, #e4e4e7);
  --ui-alp-ink: var(--jk-ink, #18181b);
  --ui-alp-muted: var(--jk-sub, #71717a);
  --ui-alp-focus: var(--jk-focus, #2563eb);
  --ui-alp-blue: var(--jk-blue, #2563eb);
  --ui-alp-green: var(--jk-green-text, #15803d);
  --ui-alp-red: var(--jk-red-text, #c81e1e);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-alp {
  --ui-alp-surface: var(--jk-surface, #18181b);
  --ui-alp-border: var(--jk-line-strong, #3f3f46);
  --ui-alp-ink: var(--jk-ink, #fafafa);
  --ui-alp-muted: var(--jk-sub, #a1a1aa);
  --ui-alp-focus: var(--jk-focus, #60a5fa);
  --ui-alp-blue: var(--jk-blue, #60a5fa);
  --ui-alp-green: var(--jk-green-text, #4ade80);
  --ui-alp-red: var(--jk-red-text, #f87171);
}
.ui-alp {
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: var(--ui-alp-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-alp__head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.ui-alp__title { font-size: 15px; font-weight: 650; }
.ui-alp__logo { display: inline-flex; align-items: center; color: var(--ui-alp-muted); }
.ui-alp__sub { font-size: 12.5px; color: var(--ui-alp-muted); }
.ui-alp__iter {
  margin-left: auto;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 9px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-alp-border);
  color: var(--ui-alp-muted);
}
.ui-alp__row { display: flex; gap: 6px; align-items: stretch; }
.ui-alp .ui-alp__step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1 1 0;
  min-width: 130px;
  padding: 10px 12px;
  text-align: left;
  border: 1px solid var(--ui-alp-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-alp-surface);
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.ui-alp .ui-alp__step:hover { border-color: color-mix(in srgb, var(--ui-alp-ink) 30%, var(--ui-alp-border)); }
.ui-alp .ui-alp__step:focus-visible { outline: 2px solid var(--ui-alp-focus); outline-offset: 2px; }
.ui-alp .ui-alp__step--running {
  background: color-mix(in srgb, var(--ui-alp-blue) 6%, var(--ui-alp-surface));
  border-color: color-mix(in srgb, var(--ui-alp-blue) 45%, var(--ui-alp-border));
}
.ui-alp .ui-alp__step--failed { border-color: color-mix(in srgb, var(--ui-alp-red) 60%, var(--ui-alp-border)); }
.ui-alp .ui-alp__step--queued { opacity: 0.72; }
.ui-alp__stephead { display: flex; align-items: center; gap: 6px; }
.ui-alp__label { font-size: 13px; font-weight: 650; }
.ui-alp__mark { display: grid; grid-template-columns: repeat(4, 3px); gap: 1px; margin-left: auto; }
.ui-alp__mcell { width: 3px; height: 3px; border-radius: 0.5px; background: color-mix(in srgb, currentColor 22%, transparent); }
.ui-alp__mcell--on { background: currentColor; }
.ui-alp__status { font-size: 10px; font-weight: 600; color: var(--ui-alp-muted); }
.ui-alp__status--running { color: var(--ui-alp-blue); }
.ui-alp__status--failed { color: var(--ui-alp-red); }
.ui-alp__model { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--ui-alp-muted); min-width: 0; }
.ui-alp__model span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-alp__summary { font-size: 11.5px; color: var(--ui-alp-muted); line-height: 1.4; }
.ui-alp__nums { display: flex; gap: 8px; font-size: 10.5px; color: var(--ui-alp-muted); font-variant-numeric: tabular-nums; }
.ui-alp__prog { height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-alp-ink) 9%, transparent); overflow: hidden; }
.ui-alp__progfill { display: block; height: 100%; border-radius: 2px; background: var(--ui-alp-blue); }
.ui-alp__progfill--sweep { width: 35%; animation: ui-alp-sweep 1.6s ease-in-out infinite; }
@keyframes ui-alp-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(320%); } }
.ui-alp__tools { display: flex; align-items: center; }
.ui-alp__tool {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-alp-border);
  background: var(--ui-alp-surface);
  font-size: 9px;
  color: var(--ui-alp-muted);
  margin-left: -5px;
}
.ui-alp__tool:first-child { margin-left: 0; }
.ui-alp__toolsnames { display: flex; flex-direction: column; gap: 2px; font-size: 11px; color: var(--ui-alp-muted); margin-top: 2px; }
.ui-alp__arrow { align-self: center; color: var(--ui-alp-muted); font-size: 12px; flex: none; }
.ui-alp__looprow { display: grid; grid-auto-flow: row dense; gap: 4px 0; }
.ui-alp .ui-alp__loop {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 3px;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  padding: 4px;
  border-radius: var(--jk-radius-s, 8px);
}
.ui-alp .ui-alp__loop:hover { background: color-mix(in srgb, var(--ui-alp-ink) 5%, transparent); }
.ui-alp .ui-alp__loop:focus-visible { outline: 2px solid var(--ui-alp-focus); outline-offset: 1px; }
.ui-alp__looparc { position: relative; align-self: stretch; height: 24px; }
.ui-alp__looparc svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.ui-alp__looparc path { fill: none; stroke: color-mix(in srgb, var(--ui-alp-ink) 35%, transparent); stroke-width: 1.4; }
.ui-alp__looparc path::marker { content: none; }
.ui-alp__loophd {
  position: absolute;
  left: 0;
  top: -4px;
  transform: translateX(-50%);
  color: color-mix(in srgb, var(--ui-alp-ink) 50%, transparent);
  font-size: 10px;
  line-height: 1;
}
.ui-alp__loopcount {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 8px;
  border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-alp-border);
  background: var(--ui-alp-surface);
  color: var(--ui-alp-muted);
  white-space: nowrap;
}
.ui-alp__looplabel { font-size: 10.5px; color: var(--ui-alp-muted); }
.ui-alp .ui-alp__loop[aria-pressed="true"] { background: color-mix(in srgb, var(--ui-alp-focus) 10%, transparent); }
.ui-alp .ui-alp__step[aria-pressed="true"], .ui-alp .ui-alp__art[aria-pressed="true"] { border-color: var(--ui-alp-focus); }
.ui-alp__scroll { overflow-x: auto; padding: 3px; }
.ui-alp__flow { display: flex; flex-direction: column; gap: 6px; }
@media (prefers-reduced-motion: reduce) { .ui-alp__progfill--sweep { animation: none; } }
.ui-alp__arts { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; }
.ui-alp .ui-alp__art {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: none;
  width: 148px;
  padding: 8px;
  text-align: left;
  border: 1px solid var(--ui-alp-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-alp-surface);
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.ui-alp .ui-alp__art:hover { border-color: color-mix(in srgb, var(--ui-alp-ink) 30%, var(--ui-alp-border)); }
.ui-alp .ui-alp__art:focus-visible { outline: 2px solid var(--ui-alp-focus); outline-offset: 2px; }
.ui-alp__arthd { display: flex; align-items: center; gap: 5px; }
.ui-alp__arttitle { font-size: 11.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-alp__artstatus { margin-left: auto; font-size: 9.5px; font-weight: 650; }
.ui-alp__artstatus--pass { color: var(--ui-alp-green); }
.ui-alp__artstatus--fail { color: var(--ui-alp-red); }
.ui-alp__artimg {
  aspect-ratio: 16 / 9;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-alp-border);
  background: color-mix(in srgb, var(--ui-alp-ink) 6%, transparent);
  overflow: hidden;
}
.ui-alp__artimg img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ui-alp__artlog {
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-alp-border);
  background: color-mix(in srgb, var(--ui-alp-ink) 5%, transparent);
  padding: 6px 7px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  line-height: 1.5;
  color: var(--ui-alp-muted);
  white-space: pre;
  overflow: hidden;
  max-height: 52px;
}
.ui-alp .ui-alp__art[aria-pressed="true"] { width: min(320px, 100%); }
.ui-alp .ui-alp__art[aria-pressed="true"] .ui-alp__artlog { max-height: none; white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-alp__artmeta { display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--ui-alp-muted); }
.ui-alp__artstep { margin-left: auto; }
`;

export function AgentLoop({
  steps,
  loops = [],
  artifacts = [],
  logo,
  title,
  subtitle,
  iteration,
  onSelect,
  children,
  labels,
  className,
}: AgentLoopProps) {
  const words = { ...LABELS, ...labels };
  const [selKey, setSelKey] = useState<string | null>(null);

  const byId = new Map(steps.map((s) => [s.id, s]));
  const select = (sel: LoopSelection | null, key: string | null) => {
    setSelKey(key);
    onSelect?.(sel);
  };

  const stepIndex = new Map(steps.map((s, i) => [s.id, i]));

  return (
    <section className={cn("ui-alp", className)} aria-label={title ?? words.title}>
      <style href="ui-alp" precedence="default">
        {ALP_CSS}
      </style>
      {(title || logo || subtitle || iteration !== undefined) && (
        <div className="ui-alp__head">
          {logo && <span className="ui-alp__logo">{logo}</span>}
          {title && <span className="ui-alp__title">{title}</span>}
          {subtitle && <span className="ui-alp__sub">{subtitle}</span>}
          {iteration !== undefined && (
            <span className="ui-alp__iter">
              {words.iteration(iteration)}
            </span>
          )}
        </div>
      )}
      <div className="ui-alp__scroll">
      <div className="ui-alp__flow" style={{ minWidth: steps.length * 154 }}>
      <div className="ui-alp__row">
        {steps.map((step, i) => (
          <div key={step.id} style={{ display: "contents" }}>
            {i > 0 && (
              <span className="ui-alp__arrow" aria-hidden>
                →
              </span>
            )}
            <button
              type="button"
              className={cn(
                "ui-alp__step",
                step.status === "running" && "ui-alp__step--running",
                step.status === "failed" && "ui-alp__step--failed",
                step.status === "queued" && "ui-alp__step--queued",
              )}
              aria-pressed={selKey === `step:${step.id}`}
              onClick={() =>
                select(
                  selKey === `step:${step.id}` ? null : { step },
                  selKey === `step:${step.id}` ? null : `step:${step.id}`,
                )
              }
            >
              <span className="ui-alp__stephead">
                {step.logo && <span className="ui-alp__tool">{step.logo}</span>}
                <span className="ui-alp__label">{step.label}</span>
                <span
                  className={cn("ui-alp__status", `ui-alp__status--${step.status ?? "done"}`)}
                >
                  {words.status[step.status ?? "done"]}
                </span>
              </span>
              {step.model && (
                <span className="ui-alp__model">
                  <span>{step.model}</span>
                </span>
              )}
              {step.summary && <span className="ui-alp__summary">{step.summary}</span>}
              {(step.time !== undefined || step.tokens !== undefined) && (
                <span className="ui-alp__nums">
                  {step.time !== undefined && <span>{words.time(step.time)}</span>}
                  {step.tokens !== undefined && (
                    <span>{words.tokens(formatTokens(step.tokens))}</span>
                  )}
                </span>
              )}
              {step.status === "running" &&
                (step.progress !== undefined ? (
                  <span className="ui-alp__prog" aria-hidden>
                    <span
                      className="ui-alp__progfill"
                      style={{ width: `${Math.round(Math.min(1, Math.max(0, step.progress)) * 100)}%` }}
                    />
                  </span>
                ) : (
                  <span className="ui-alp__prog" aria-hidden>
                    <span className="ui-alp__progfill ui-alp__progfill--sweep" />
                  </span>
                ))}
              {step.tools && step.tools.length > 0 && (
                <span className="ui-alp__toolsnames">
                  <span className="ui-alp__tools">
                    {step.tools.map((tool) => (
                      <span key={tool.name} className="ui-alp__tool">
                        {tool.logo ?? tool.name.slice(0, 1).toUpperCase()}
                      </span>
                    ))}
                  </span>
                  <span>{step.tools.map((t) => t.name).join(" · ")}</span>
                </span>
              )}
            </button>
          </div>
        ))}
      </div>
      {loops.length > 0 && (
        <div className="ui-alp__looprow" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {loops.map((loop, li) => {
            const fi = stepIndex.get(loop.from);
            const ti = stepIndex.get(loop.to);
            if (fi === undefined || ti === undefined) return null;
            const key = `loop:${loop.id ?? li}`;
            const sel = selKey === key;
            const inset = `calc((100% - 8px) / ${2 * (Math.abs(fi - ti) + 1)})`;
            return (
              <button
                key={key}
                type="button"
                className="ui-alp__loop"
                style={{ gridColumn: `${Math.min(fi, ti) + 1} / ${Math.max(fi, ti) + 2}` }}
                aria-pressed={sel}
                onClick={() =>
                  select(
                    sel ? null : { loop },
                    sel ? null : key,
                  )
                }
              >
                <span className="ui-alp__looparc" style={{ marginInline: inset }} aria-hidden>
                  <svg viewBox="0 0 100 24" preserveAspectRatio="none">
                    <path d="M 100 0 C 100 20, 0 20, 0 0" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span className="ui-alp__loophd" style={{ left: ti > fi ? "100%" : 0 }}>▲</span>
                </span>
                <span className="ui-alp__loopcount">↩ {words.times(loop.count)}</span>
                {(loop.label || loop.reasons) && (
                  <span className="ui-alp__looplabel">
                    {loop.label ?? loop.reasons?.join(", ")}
                  </span>
                )}
                {sel && loop.label && loop.reasons?.map((reason, i) => (
                  <span key={i} className="ui-alp__looplabel">{reason}</span>
                ))}
              </button>
            );
          })}
        </div>
      )}
      </div>
      </div>
      {artifacts.length > 0 && (
        <div className="ui-alp__arts">
          {artifacts.map((art) => {
            const sel = selKey === `art:${art.id}`;
            return (
              <button
                key={art.id}
                type="button"
                className="ui-alp__art"
                aria-pressed={sel}
                onClick={() =>
                  select(
                    sel ? null : { artifact: art },
                    sel ? null : `art:${art.id}`,
                  )
                }
              >
                <span className="ui-alp__arthd">
                  {art.logo && <span className="ui-alp__tool">{art.logo}</span>}
                  <span className="ui-alp__arttitle">{art.title}</span>
                  {art.status && (
                    <span className={`ui-alp__artstatus ui-alp__artstatus--${art.status}`}>
                      {words.result[art.status]}
                    </span>
                  )}
                </span>
                {art.kind === "screenshot" && (
                  <span className="ui-alp__artimg">
                    {art.src && <img src={art.src} alt="" loading="lazy" />}
                  </span>
                )}
                {art.kind === "log" && art.lines && (
                  <span className="ui-alp__artlog">{art.lines.join("\n")}</span>
                )}
                {(art.meta || art.step) && (
                  <span className="ui-alp__artmeta">
                    {art.meta && <span>{art.meta}</span>}
                    {art.step && (
                      <span className="ui-alp__artstep">
                        {byId.get(art.step)?.label ?? art.step}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {children}
    </section>
  );
}
