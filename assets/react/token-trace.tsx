"use client";

import { type ReactNode, useMemo } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type TraceKind =
  | "load"
  | "tokenize"
  | "prefill"
  | "cache"
  | "decode"
  | "stream"
  | "other";

/**
 * One step of the waterfall. `end` is optional — while a step is still
 * running it reaches up to `now` instead.
 */
export type TraceStep = {
  id: string;
  label: string;
  /** Ms since the request started. */
  start: number;
  /** Ms since the request started. Omit while the step is running. */
  end?: number;
  detail?: string;
  kind?: TraceKind;
};

export type TraceModel = {
  name: string;
  detail?: string;
  icon?: ReactNode;
};

export type TokenTraceProps = {
  model: TraceModel;
  steps: TraceStep[];
  /** Ms since the request started. */
  now: number;
  /** Length of the time axis in ms — keeps the scale still while running. */
  span: number;
  /** When the first token came, in ms. */
  firstToken?: number;
  tokens: number;
  /** Tokens per second. */
  speed: number;
  labels?: Partial<TokenTraceLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type TokenTraceLabels = {
  title: string;
  time: (ms: number) => string;
  firstToken: string;
  tokens: string;
  speed: string;
  rate: (perSecond: number) => string;
  between: (from: string, to: string) => string;
  running: string;
};

const LABELS: TokenTraceLabels = {
  title: "Inference trace",
  time: fmtMs,
  firstToken: "First token",
  tokens: "Tokens",
  speed: "Speed",
  rate: (perSecond) => `${perSecond.toFixed(1)} tok/s`,
  between: (from, to) => `${from} – ${to}`,
  running: "running",
};

const KIND_COLOR: Record<TraceKind, string> = {
  load: "#64748b",
  tokenize: "#e08600",
  prefill: "#2563eb",
  cache: "#7c3aed",
  decode: "#0abe3a",
  stream: "#0f766e",
  other: "#6b7280",
};

function fmtMs(ms: number): string {
  if (ms >= 999.5) return `${Number((ms / 1000).toFixed(2))}s`;
  return `${Math.round(ms)}ms`;
}

export function TokenTrace({
  model,
  steps,
  now,
  span,
  firstToken,
  tokens,
  speed,
  labels,
  className,
}: TokenTraceProps) {
  const words = { ...LABELS, ...labels };
  const safeSpan = Math.max(span, 1, ...steps.map((s) => s.end ?? Math.max(now, s.start)));
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / safeSpan) * 100))}%`;

  const ticks = useMemo(
    () => [0, 0.25, 0.5, 0.75, 1].map((f) => f * safeSpan),
    [safeSpan],
  );

  const rows = steps.map((step) => {
    const kind = step.kind ?? "other";
    const end = Math.max(step.start, step.end ?? now);
    const running = step.end === undefined;
    const width = end - step.start;
    return { step, kind, end, running, width };
  });

  return (
    <section
      className={cn("ui-it", className)}
      aria-label={words.title}
      style={{ ["--ui-it-span" as string]: `${safeSpan}` }}
    >
      <style href="ui-it" precedence="default">{TRACE_CSS}</style>
      <header className="ui-it__head">
        <div className="ui-it__model">
          {model.icon ? (
            <span className="ui-it__icon" aria-hidden>
              {model.icon}
            </span>
          ) : null}
          <div className="ui-it__model-text">
            <h3 className="ui-it__model-name">{model.name}</h3>
            {model.detail ? <p className="ui-it__model-detail">{model.detail}</p> : null}
          </div>
        </div>
        <dl className="ui-it__stats">
          {firstToken !== undefined ? (
            <div className="ui-it__stat">
              <dt>{words.firstToken}</dt>
              <dd>{words.time(firstToken)}</dd>
            </div>
          ) : null}
          <div className="ui-it__stat">
            <dt>{words.tokens}</dt>
            <dd>{tokens.toLocaleString("en-US")}</dd>
          </div>
          <div className="ui-it__stat">
            <dt>{words.speed}</dt>
            <dd>{words.rate(speed)}</dd>
          </div>
        </dl>
      </header>

      <div className="ui-it__body">
        <div className="ui-it__labels" aria-hidden>
          {rows.map(({ step }) => (
            <span key={step.id} className="ui-it__row-label">
              {step.label}
            </span>
          ))}
        </div>
        <div className="ui-it__track-wrap">
          <div className="ui-it__grid" aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="ui-it__gridline" style={{ left: pct(t) }} />
            ))}
            {firstToken !== undefined ? (
              <span
                className="ui-it__first-line"
                style={{ left: pct(firstToken) }}
                aria-hidden
              />
            ) : null}
          </div>
          <ol className="ui-it__rows">
            {rows.map(({ step, kind, end, running, width }) => (
              <li key={step.id} className="ui-it__row">
                <div
                  className="ui-it__bar"
                  data-running={running || undefined}
                  data-kind={kind}
                  style={{
                    left: pct(step.start),
                    width: pct(width),
                    ["--tone" as string]: KIND_COLOR[kind],
                  }}
                  title={`${step.label} · ${words.between(words.time(step.start), words.time(end))}`}
                >
                  {width / safeSpan > 0.12 && step.detail ? (
                    <span className="ui-it__bar-detail">{step.detail}</span>
                  ) : null}
                </div>
                <span className="ui-it__sr">{[`${step.label}: ${words.between(words.time(step.start), words.time(end))}`, step.detail, running && words.running].filter(Boolean).join(", ")}</span>
              </li>
            ))}
          </ol>
          <div className="ui-it__axis" aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="ui-it__tick" style={{ left: pct(t) }}>
                {words.time(t)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const TRACE_CSS = `
.ui-it, .ui-it * { box-sizing: border-box; }
:where(.ui-it :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-it {
  width: 100%;
  --ui-it-surface: var(--jk-surface, #ffffff);
  --ui-it-soft: var(--jk-fill, #f4f4f5);
  --ui-it-border: var(--jk-line-strong, #e4e4e7);
  --ui-it-ink: var(--jk-ink, #18181b);
  --ui-it-muted: var(--jk-sub, #71717a);
  --ui-it-focus: var(--jk-focus, #2563eb);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-it {
  --ui-it-surface: var(--jk-surface, #18181b);
  --ui-it-soft: var(--jk-fill, #27272a);
  --ui-it-border: var(--jk-line-strong, #3f3f46);
  --ui-it-ink: var(--jk-ink, #fafafa);
  --ui-it-muted: var(--jk-sub, #a1a1aa);
  --ui-it-focus: var(--jk-focus, #60a5fa);
}
.ui-it {
  background: var(--ui-it-surface);
  color: var(--ui-it-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  border: 1px solid var(--ui-it-border);
  border-radius: var(--jk-radius-l, 12px);
  padding: 12px 12px;
}
.ui-it__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}
.ui-it__model { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ui-it__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: var(--jk-text-body, 15px);
  background: var(--ui-it-soft);
  border: 1px solid var(--ui-it-border);
  border-radius: var(--jk-radius-s, 8px);
  flex: none;
}
.ui-it__model-text { min-width: 0; }
.ui-it__model-name {
  margin: 0;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-it__model-detail { margin: 2px 0 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-it-muted); }
.ui-it__stats { display: flex; gap: 12px; margin: 0; flex: none; }
.ui-it__stat { text-align: right; }
.ui-it__stat dt {
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ui-it-muted);
}
.ui-it__stat dd {
  margin: 2px 0 0;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ui-it__body {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 8px;
}
.ui-it__labels { display: flex; flex-direction: column; }
.ui-it__row-label {
  height: 24px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-it-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-it__track-wrap { position: relative; padding-right: 2px; }
.ui-it__grid { position: absolute; inset: 0; pointer-events: none; }
.ui-it__gridline {
  position: absolute;
  top: 0;
  bottom: 22px;
  width: 1px;
  background: var(--ui-it-border);
  opacity: 0.7;
}
.ui-it__first-line {
  position: absolute;
  top: 0;
  bottom: 22px;
  width: 0;
  border-left: 1px dashed var(--ui-it-focus);
  opacity: 0.8;
}
.ui-it__rows { list-style: none; margin: 0; padding: 0 0; }
.ui-it__row { position: relative; height: 24px; margin-bottom: 6px; }
.ui-it__bar {
  position: absolute;
  top: 3px;
  height: 20px;
  border-radius: 5px;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  padding: 0 0;
  min-width: 3px;
  box-sizing: border-box;
  overflow: hidden;
  transition: width 0.2s ease; background: color-mix(in srgb, var(--tone) 18%, var(--ui-it-surface)); border: 1px solid color-mix(in srgb, var(--tone) 42%, var(--ui-it-surface));
}
.ui-it__bar[data-running] { animation: ui-it-pulse 1.4s ease-in-out infinite; }
@keyframes ui-it-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.65; }
}
/* A detail that does not fit wraps to a second line that the bar clips, so "18 GB" never turns into "1…". */
.ui-it__bar::before { content: ""; width: 0; height: 18px; }
.ui-it__bar-detail {
  flex: none;
  padding: 0 6px;
  line-height: 16px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  color: var(--ui-it-ink);
  white-space: nowrap;
}
.ui-it__axis { position: relative; height: 16px; margin-top: 2px; }
.ui-it__tick {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-it-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ui-it__tick:first-child { transform: none; }
.ui-it__tick:last-child { transform: translateX(-100%); }
.ui-it__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 520px) { .ui-it__tick:nth-child(even) { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .ui-it__bar { transition: none; }
  .ui-it__bar[data-running] { animation: none; }
}
`;
