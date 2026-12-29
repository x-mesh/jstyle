"use client";

import { useState, type CSSProperties, type ReactNode, type SVGProps } from "react";
// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowRight = (props: IconProps) => <Icon {...props}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></Icon>;
const CheckCircle2 = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const CircleDot = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="1" /><circle cx="12" cy="12" r="10" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Inbox = (props: IconProps) => <Icon {...props}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11" /></Icon>;
const PenLine = (props: IconProps) => <Icon {...props}><path d="M13 21h8" /><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /></Icon>;
const ShieldCheck = (props: IconProps) => <Icon {...props}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** The small glyph shown before a stage name. */
export type GuardrailIcon =
  | "requests"
  | "input"
  | "pii"
  | "tool"
  | "output"
  | "delivered";

/** Color tone for a stage band. */
export type GuardrailTone = "blue" | "violet" | "green" | "amber" | "pink" | "cyan";

/** One card of what a stage caught. */
export type GuardrailExample = {
  id: string;
  text: string;
  match?: string;
  replace?: string;
  rule?: string;
  at?: string;
  code?: string;
  logo?: ReactNode;
  action?: string;
  resolved?: boolean;
};

/** One row of what a stage is made of. */
export type GuardrailPart = {
  id: string;
  label: string;
  value: string;
  note?: string;
};

/** One stage of the funnel. */
export type GuardrailStage = {
  id: string;
  label: string;
  hint?: string;
  passed: number;
  blocked?: number;
  changed?: number;
  verb?: string;
  changedVerb?: string;
  tone?: GuardrailTone;
  icon?: GuardrailIcon;
  examples?: GuardrailExample[];
  parts?: GuardrailPart[];
};

export type SafetyFunnelProps = {
  stages: GuardrailStage[];
  labels?: Partial<SafetyFunnelLabels>;
  agent?: string;
  ranges?: string[];
  range?: string;
  onRangeChange?: (range: string) => void;
  live?: boolean;
  defaultStage?: string;
  onStageChange?: (id: string) => void;
  onAction?: (stageId: string, exampleId: string) => void;
  className?: string;
};

/** Every text the component writes itself. */
export type SafetyFunnelLabels = {
  title: string;
  live: string;
  range: string;
  changed: (n: string) => string;
  blocked: (n: string) => string;
  resolved: (action: string) => string;
};

const LABELS: SafetyFunnelLabels = {
  title: "Guardrails",
  live: "Live",
  range: "Time range",
  changed: (n) => `${n} changed`,
  blocked: (n) => `${n} blocked`,
  resolved: (action) => `${action} · resolved`,
};

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const GDF_TONES: Record<GuardrailTone, string> = {
  blue: "var(--ui-gdf-blue)",
  violet: "#8b5cf6",
  green: "var(--ui-gdf-green-fill)",
  amber: "var(--ui-gdf-amber-fill)",
  pink: "#ec4899",
  cyan: "#06b6d4",
};

const GDF_TONE_ORDER: GuardrailTone[] = ["blue", "violet", "green", "amber", "pink", "cyan"];

const GDF_ICON_BY_POS: GuardrailIcon[] = [
  "requests",
  "input",
  "pii",
  "tool",
  "output",
  "delivered",
];

function gdfTone(stage: GuardrailStage, index: number): string {
  const t = stage.tone ?? GDF_TONE_ORDER[index % GDF_TONE_ORDER.length];
  return GDF_TONES[t];
}

function gdfIcon(stage: GuardrailStage, index: number): GuardrailIcon {
  return stage.icon ?? GDF_ICON_BY_POS[index % GDF_ICON_BY_POS.length];
}

function gdfColor(stage: GuardrailStage, index: number) {
  return gdfTone(stage, index);
}

const GDF_ICONS: Record<GuardrailIcon, typeof Inbox> = {
  requests: Inbox,
  input: FileText,
  pii: PenLine,
  tool: Wrench,
  output: ShieldCheck,
  delivered: CheckCircle2,
};

function pixelRows(seed: string, n: number): boolean[] {
  let h = hashId(seed);
  const out: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    out.push((h & 3) !== 0);
  }
  return out;
}

function gdfCount(n: number): string {
  return n.toLocaleString("en-US");
}

const GDF_CSS = `
.ui-gdf, .ui-gdf * { box-sizing: border-box; }
:where(.ui-gdf :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-gdf {
  width: 100%;
  --ui-gdf-surface: var(--jk-surface, #ffffff);
  --ui-gdf-border: var(--jk-line-strong, #e4e4e7);
  --ui-gdf-ink: var(--jk-ink, #18181b);
  --ui-gdf-muted: var(--jk-sub, #71717a);
  --ui-gdf-blue: var(--jk-blue, #2563eb);
  --ui-gdf-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-gdf-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-gdf-green: var(--jk-green-text, #15803d);
  --ui-gdf-amber: var(--jk-warm-text, #b45309);
  --ui-gdf-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-gdf-chip: var(--jk-surface, #ffffff);
  --ui-gdf-green-fill: var(--jk-green, #0abe3a);
  --ui-gdf-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-gdf {
  --ui-gdf-surface: var(--jk-surface, #18181b);
  --ui-gdf-border: var(--jk-line-strong, #3f3f46);
  --ui-gdf-ink: var(--jk-ink, #fafafa);
  --ui-gdf-muted: var(--jk-sub, #a1a1aa);
  --ui-gdf-blue: var(--jk-blue, #60a5fa);
  --ui-gdf-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-gdf-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-gdf-green: var(--jk-green-text, #4ade80);
  --ui-gdf-amber: var(--jk-warm-text, #fbbf24);
  --ui-gdf-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-gdf-chip: var(--jk-surface, #3f3f46);
  --ui-gdf-green-fill: var(--jk-green, #0abe3a);
  --ui-gdf-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-gdf {
  display: flex; flex-direction: column;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-gdf-ink);
  border: 1px solid var(--ui-gdf-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-gdf-surface); overflow: hidden;
}

.ui-gdf__bar {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 12px; border-bottom: 1px solid var(--ui-gdf-border);
}
.ui-gdf__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-gdf__tag {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 7px; border: 1px solid var(--ui-gdf-border); border-radius: var(--jk-radius-pill, 999px);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-gdf-muted);
}
.ui-gdf__dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--ui-gdf-blue);
}
.ui-gdf__dot--live { animation: gdf-pulse 1.6s ease-in-out infinite; }
.ui-gdf__ranges { display: inline-flex; gap: 2px; margin-left: auto; padding: 2px; border: 0; border-radius: var(--jk-radius-s, 8px); background: var(--ui-gdf-track); }
.ui-gdf .ui-gdf__range {
  border: 0; background: transparent; border-radius: var(--jk-radius-xs, 6px); cursor: pointer;
  padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-gdf-muted); min-height: 24px; font-weight: 600;
}
.ui-gdf .ui-gdf__range--on {
  background: var(--ui-gdf-chip);
  color: var(--ui-gdf-ink); font-weight: 600; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent;
}
.ui-gdf .ui-gdf__range:focus-visible { outline: 2px solid var(--ui-gdf-blue); outline-offset: 1px; }

.ui-gdf__mark {
  display: inline-grid; grid-template-columns: repeat(5, 3px); gap: 1px;
}
.ui-gdf__mark--twinkle { animation: gdf-twinkle 2.4s ease-in-out infinite; }
.ui-gdf__px { width: 3px; height: 3px; border-radius: 0.5px; }

.ui-gdf__funnel { display: flex; flex-direction: column; gap: 5px; padding: 10px 12px; }
.ui-gdf__stage {
  display: flex; flex-direction: column; gap: 4px;
  border: 1px solid transparent; border-radius: var(--jk-radius-s, 8px); padding: 6px 8px;
  cursor: pointer; text-align: left; font: inherit; color: inherit;
  background: transparent;
}
.ui-gdf__stage:hover { background: color-mix(in srgb, var(--ui-gdf-ink) 4%, transparent); }
.ui-gdf__stage:focus-visible { outline: 2px solid var(--ui-gdf-blue); outline-offset: 1px; }
.ui-gdf__stage--sel {
  border-color: color-mix(in srgb, var(--ui-gdf-blue) 45%, var(--ui-gdf-border));
  background: var(--ui-gdf-blue-soft);
}
.ui-gdf__row { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; }
.ui-gdf__icon { display: inline-flex; color: var(--ui-gdf-muted); }
.ui-gdf__label { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-gdf__hint { font-size: var(--jk-text-caption, 11px); color: var(--ui-gdf-muted); }
.ui-gdf__counts { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-gdf-muted); display: inline-flex; gap: 6px; }
.ui-gdf__count--blocked { color: var(--ui-gdf-ink); font-weight: 600; }

.ui-gdf__band {
  position: relative; height: 14px; border-radius: 4px; overflow: hidden;
  background: color-mix(in srgb, var(--ui-gdf-ink) 7%, transparent);
  margin: 2px 0 4px;
}
.ui-gdf__fill { position: absolute; top: 0; bottom: 0; opacity: 0.85; }
.ui-gdf__blockl, .ui-gdf__blockr {
  position: absolute; top: 0; bottom: 0;
  background: color-mix(in srgb, var(--ui-gdf-accent, var(--ui-gdf-blue)) 32%, var(--ui-gdf-surface));
}
.ui-gdf__blockl { left: 0; }
.ui-gdf__blockr { right: 0; }
.ui-gdf__changed {
  position: absolute; top: 0; bottom: 0;
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--ui-gdf-accent, var(--ui-gdf-blue)) 40%, transparent) 0 4px,
    color-mix(in srgb, var(--ui-gdf-accent, var(--ui-gdf-blue)) 15%, transparent) 4px 8px
  );
}

.ui-gdf__panel { padding: 0 12px 10px; }
.ui-gdf__cards { display: grid; gap: 6px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); }
.ui-gdf__card {
  display: flex; flex-direction: column; gap: 5px;
  border: 1px solid var(--ui-gdf-border); border-radius: var(--jk-radius-s, 8px);
  padding: 7px 8px; font-size: var(--jk-text-caption, 11px); background: var(--ui-gdf-surface);
}
.ui-gdf__card--resolved { opacity: 0.65; }
.ui-gdf__cardhead { display: flex; align-items: center; gap: 5px; color: var(--ui-gdf-muted); font-size: var(--jk-text-caption, 11px); }
.ui-gdf__cardtext { font-size: var(--jk-text-caption, 11px); line-height: 1.45; word-break: break-word; }
.ui-gdf__cardtext mark {
  background: color-mix(in srgb, var(--ui-gdf-accent, var(--ui-gdf-blue)) 25%, transparent);
  color: inherit; border-radius: 2px; padding: 0 2px;
}
.ui-gdf__sub { display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-gdf-muted); }
.ui-gdf__sub s { text-decoration-thickness: 1px; }
.ui-gdf__sub .ui-gdf__arrow { color: var(--ui-gdf-accent, var(--ui-gdf-blue)); }
.ui-gdf__code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px); padding: 4px 7px; border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--ui-gdf-ink) 6%, transparent);
  white-space: pre-wrap; word-break: break-all;
}
.ui-gdf .ui-gdf__btn {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 4px;
  border: 1px solid var(--ui-gdf-border); border-radius: var(--jk-radius-xs, 6px); cursor: pointer;
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 500;
  color: var(--ui-gdf-ink); background: var(--ui-gdf-surface);
}
.ui-gdf .ui-gdf__btn:hover { border-color: var(--ui-gdf-blue); color: var(--ui-gdf-blue); }
.ui-gdf .ui-gdf__btn:disabled { cursor: default; opacity: 0.6; }
.ui-gdf .ui-gdf__btn:disabled:hover { border-color: var(--ui-gdf-border); color: var(--ui-gdf-ink); }
.ui-gdf__resolved { color: var(--ui-gdf-muted); font-size: var(--jk-text-caption, 11px); }

.ui-gdf__parts { display: flex; flex-direction: column; gap: 4px; }
.ui-gdf__part { display: flex; align-items: baseline; gap: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-gdf__partlabel { color: var(--ui-gdf-muted); min-width: 90px; }
.ui-gdf__partvalue { font-weight: 600; margin-left: auto; }
.ui-gdf__partnote { font-size: var(--jk-text-caption, 11px); color: var(--ui-gdf-muted); }

@keyframes gdf-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes gdf-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
@media (prefers-reduced-motion: reduce) {
  .ui-gdf__dot--live { animation: none; }
  .ui-gdf__mark--twinkle { animation: none; }
}
`;

function stageCaught(stage: GuardrailStage): boolean {
  return (stage.blocked ?? 0) > 0 || (stage.changed ?? 0) > 0;
}

function gdfText(text: string, match?: string): ReactNode {
  if (!match) return text;
  const i = text.indexOf(match);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{match}</mark>
      {text.slice(i + match.length)}
    </>
  );
}

function AgentMark({ seed, twinkle }: { seed: string; twinkle?: boolean }) {
  const px = pixelRows(seed, 5);
  const color = "var(--ui-gdf-blue)";
  return (
    <span
      className={cn("ui-gdf__mark", twinkle && "ui-gdf__mark--twinkle")}
      aria-hidden="true"
    >
      {px.map((on, i) => (
        <span
          key={i}
          className="ui-gdf__px"
          style={{ background: on ? color : "transparent" }}
        />
      ))}
    </span>
  );
}

export function SafetyFunnel({
  stages,
  labels,
  agent,
  ranges,
  range,
  onRangeChange,
  live,
  defaultStage,
  onStageChange,
  onAction,
  className,
}: SafetyFunnelProps) {
  const text = { ...LABELS, ...labels };
  const firstCaught = stages.find(stageCaught);
  const [innerRange, setInnerRange] = useState<string | undefined>(ranges?.[0]);
  const picked = range !== undefined ? range : innerRange;
  const [innerStage, setInnerStage] = useState<string | undefined>(defaultStage);
  const [innerResolved, setInnerResolved] = useState<Set<string>>(new Set());
  const activeId = (stages.find((s) => s.id === innerStage) ?? firstCaught ?? stages[0])?.id;

  const pickRange = (r: string) => {
    setInnerRange(r);
    onRangeChange?.(r);
  };

  const pickStage = (id: string) => {
    setInnerStage(id);
    onStageChange?.(id);
  };

  const resolve = (stageId: string, exampleId: string) => {
    setInnerResolved((prev) => {
      const next = new Set(prev);
      next.add(exampleId);
      return next;
    });
    onAction?.(stageId, exampleId);
  };

  const active = stages.find((s) => s.id === activeId);
  const showRanges = ranges !== undefined && ranges.length >= 2;

  return (
    <div className={cn("ui-gdf", className)}>
      <style href="ui-gdf" precedence="default">{GDF_CSS}</style>
      <header className="ui-gdf__bar">
        <span className="ui-gdf__title" role="heading" aria-level={2}>{text.title}</span>
        {agent !== undefined && (
          <span className="ui-gdf__tag">
            <AgentMark seed={agent} twinkle={live} />
            {agent}
          </span>
        )}
        {live && <span className="ui-gdf__dot ui-gdf__dot--live" role="img" aria-label={text.live} />}
        {showRanges && (
          <span className="ui-gdf__ranges" role="group" aria-label={text.range}>
            {ranges.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={picked === r}
                className={cn(
                  "ui-gdf__range",
                  picked === r && "ui-gdf__range--on",
                )}
                onClick={() => pickRange(r)}
              >
                {r}
              </button>
            ))}
          </span>
        )}
      </header>
      <div className="ui-gdf__funnel">
        {stages.map((s, i) => {
          const Icon = GDF_ICONS[gdfIcon(s, i)];
          const color = gdfColor(s, i);
          const total = s.passed + (s.blocked ?? 0);
          const blockedPct = total > 0 ? ((s.blocked ?? 0) / total) * 50 : 0;
          const changedPct = total > 0 ? ((s.changed ?? 0) / total) * 100 : 0;
          const isSel = activeId === s.id;
          return (
            <div
              key={s.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSel}
              className={cn("ui-gdf__stage", isSel && "ui-gdf__stage--sel")}
              style={{ "--ui-gdf-accent": color } as CSSProperties}
              onClick={() => pickStage(s.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pickStage(s.id);
                }
              }}
            >
              <div className="ui-gdf__row">
                <span className="ui-gdf__icon">
                  <Icon size={14} />
                </span>
                <span className="ui-gdf__label">{s.label}</span>
                {s.hint !== undefined && (
                  <span className="ui-gdf__hint">{s.hint}</span>
                )}
                <span className="ui-gdf__counts">
                  {s.changed !== undefined && s.changed > 0 && (
                    <span>
                      {s.changedVerb ? `${gdfCount(s.changed)} ${s.changedVerb}` : text.changed(gdfCount(s.changed))}
                    </span>
                  )}
                  {(s.blocked ?? 0) > 0 && (
                    <span className="ui-gdf__count--blocked">
                      {s.verb ? `${gdfCount(s.blocked ?? 0)} ${s.verb}` : text.blocked(gdfCount(s.blocked ?? 0))}
                    </span>
                  )}
                </span>
              </div>
              <div className="ui-gdf__band" aria-hidden="true">
                <span
                  className="ui-gdf__fill"
                  style={{
                    left: `${blockedPct}%`,
                    width: `${total > 0 ? (s.passed / total) * 100 : 100}%`,
                    background: color,
                  }}
                />
                {blockedPct > 0 && (
                  <span className="ui-gdf__blockl" style={{ width: `${blockedPct}%` }} />
                )}
                {blockedPct > 0 && (
                  <span className="ui-gdf__blockr" style={{ width: `${blockedPct}%` }} />
                )}
                {changedPct > 0 && (
                  <span
                    className="ui-gdf__changed"
                    style={{
                      left: `${blockedPct}%`,
                      width: `${changedPct}%`,
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      {active !== undefined && ((active.examples?.length ?? 0) > 0 || (active.parts?.length ?? 0) > 0) && (
        <div className="ui-gdf__panel">
          {active.examples !== undefined && active.examples.length > 0 ? (
            <div className="ui-gdf__cards">
              {active.examples.map((ex) => {
                const resolved = ex.resolved || innerResolved.has(ex.id);
                return (
                  <div
                    key={ex.id}
                    className={cn(
                      "ui-gdf__card",
                      resolved && "ui-gdf__card--resolved",
                    )}
                  >
                    {(ex.at !== undefined || ex.logo !== undefined) && (
                      <span className="ui-gdf__cardhead">
                        {ex.logo}
                        {ex.at !== undefined && <span>{ex.at}</span>}
                      </span>
                    )}
                    <span className="ui-gdf__cardtext">{gdfText(ex.text, ex.match)}</span>
                    {ex.match !== undefined && ex.replace !== undefined && (
                      <span className="ui-gdf__sub">
                        <s>{ex.match}</s>
                        <ArrowRight size={11} className="ui-gdf__arrow" />
                        {ex.replace}
                      </span>
                    )}
                    {ex.rule !== undefined && (
                      <span className="ui-gdf__sub">
                        <CircleDot size={11} /> {ex.rule}
                      </span>
                    )}
                    {ex.code !== undefined && (
                      <code className="ui-gdf__code">{ex.code}</code>
                    )}
                    {ex.action !== undefined &&
                      (resolved ? (
                        <span className="ui-gdf__resolved">{text.resolved(ex.action)}</span>
                      ) : (
                        <button
                          type="button"
                          className="ui-gdf__btn"
                          onClick={() => resolve(active.id, ex.id)}
                        >
                          {ex.action}
                        </button>
                      ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="ui-gdf__parts">
              {(active.parts ?? []).map((p) => (
                <div key={p.id} className="ui-gdf__part">
                  <span className="ui-gdf__partlabel">{p.label}</span>
                  {p.note !== undefined && (
                    <span className="ui-gdf__partnote">{p.note}</span>
                  )}
                  <span className="ui-gdf__partvalue">{p.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
