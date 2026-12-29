"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface LoopSource {
  name: string;
  logo?: ReactNode;
}

export interface LoopField {
  label: string;
  value: string;
  icon?: ReactNode;
}

export interface LoopDecision {
  choice: string;
  scores: Record<string, number>;
}

export interface LoopEvent {
  id: string;
  title: string;
  text?: string;
  source?: LoopSource;
  fields?: LoopField[];
  decision: LoopDecision;
  outcome?: "right" | "wrong";
}

export interface LoopAction {
  id: string;
  label: string;
  via?: string;
  logo?: ReactNode;
  count?: number;
}

export interface LoopRule {
  id: string;
  code: string;
  why?: string;
  test: (e: LoopEvent) => boolean;
}

export interface LoopModelSpec {
  id: string;
  name: string;
  subtitle?: string;
  details?: LoopField[];
}

export interface LoopReviewSpec {
  label: string;
  via?: string;
  count?: number;
}

export interface JudgementPathProps {
  events: LoopEvent[];
  actions: LoopAction[];
  rules: LoopRule[];
  model: LoopModelSpec;
  review?: LoopReviewSpec;
  threshold?: number;
  defaultThreshold?: number;
  onThresholdChange?: (t: number) => void;
  autoPlay?: boolean;
  onRoute?: (event: LoopEvent, to: string) => void;
  labels?: Partial<JudgementPathLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type JudgementPathLabels = {
  previous: string;
  next: string;
  right: string;
  wrong: string;
  details: string;
  threshold: string;
  lower: string;
  raise: string;
  clears: string;
  below: string;
  review: string;
  via: (name: string) => string;
};

const LABELS: JudgementPathLabels = {
  previous: "Previous event",
  next: "Next event",
  right: "right",
  wrong: "wrong",
  details: "Model details",
  threshold: "Threshold",
  lower: "Decrease threshold",
  raise: "Increase threshold",
  clears: "clears",
  below: "below",
  review: "Human review",
  via: (name) => `via ${name}`,
};

function hashId(id: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): number[] {
  const h = hashId(id);
  const cells: number[] = [];
  for (let i = 0; i < 16; i++) cells.push(((h >>> (i * 2)) & 3) > 1 ? 1 : 0);
  return cells;
}

const DLP_CSS = `
.ui-dlp, .ui-dlp * { box-sizing: border-box; }
:where(.ui-dlp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dlp {
  --ui-dlp-surface: var(--jk-surface, #ffffff);
  --ui-dlp-border: var(--jk-line-strong, #e4e4e7);
  --ui-dlp-ink: var(--jk-ink, #18181b);
  --ui-dlp-muted: var(--jk-sub, #71717a);
  --ui-dlp-focus: var(--jk-focus, #2563eb);
  --ui-dlp-green: var(--jk-green-text, #15803d);
  --ui-dlp-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-dlp-amber: var(--jk-warm-text, #b45309);
  --ui-dlp-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-dlp-red: var(--jk-red-text, #c81e1e);
  --ui-dlp-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-dlp-primary: var(--jk-primary, #18181b);
  --ui-dlp-on-primary: var(--jk-on-primary, #ffffff);
  --ui-dlp-tint: var(--jk-primary-tint, #e6f8e8);
  --ui-dlp-blue: var(--jk-blue, #1a6cbd);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dlp {
  --ui-dlp-surface: var(--jk-surface, #18181b);
  --ui-dlp-border: var(--jk-line-strong, #3f3f46);
  --ui-dlp-ink: var(--jk-ink, #fafafa);
  --ui-dlp-muted: var(--jk-sub, #a1a1aa);
  --ui-dlp-focus: var(--jk-focus, #60a5fa);
  --ui-dlp-green: var(--jk-green-text, #4ade80);
  --ui-dlp-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-dlp-amber: var(--jk-warm-text, #fbbf24);
  --ui-dlp-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-dlp-red: var(--jk-red-text, #f87171);
  --ui-dlp-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-dlp-primary: var(--jk-primary, #fafafa);
  --ui-dlp-on-primary: var(--jk-on-primary, #18181b);
  --ui-dlp-tint: var(--jk-primary-tint, #233025);
  --ui-dlp-blue: var(--jk-blue, #5eabff);
}
.ui-dlp { container-type: inline-size; width: 100%; }
.ui-dlp__flow { display: grid; grid-template-columns: minmax(0, 1.1fr) 22px minmax(0, 1.4fr) 22px minmax(0, 1fr); align-items: stretch; }
@container (max-width: 700px) {
  .ui-dlp__flow { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .ui-dlp__arrow { transform: rotate(90deg); }
}
.ui-dlp {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-dlp-ink);
  border: 1px solid var(--ui-dlp-border); border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-dlp-surface); padding: 10px 12px;
}
.ui-dlp__arrow { display: flex; align-items: center; justify-content: center; color: var(--ui-dlp-muted); font-size: var(--jk-text-small, 12.5px); }
.ui-dlp__col { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.ui-dlp__card {
  border: 1px solid var(--ui-dlp-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-dlp-surface); padding: 7px 10px;
}
.ui-dlp__ev-src { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dlp-muted); margin-bottom: 6px; }
.ui-dlp__ev-logo {
  width: 16px; height: 16px; border-radius: 5px; background: var(--ui-dlp-border); flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; overflow: hidden; color: var(--ui-dlp-ink);
}
.ui-dlp__ev-title { font-size: var(--jk-text-small, 12.5px); font-weight: 650; letter-spacing: -0.01em; line-height: 1.35; }
.ui-dlp__ev-text { font-size: var(--jk-text-caption, 11px); color: var(--ui-dlp-muted); margin-top: 4px; line-height: 1.5; }
.ui-dlp__ev-fields { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; font-size: var(--jk-text-caption, 11px); margin-top: 7px; }
.ui-dlp__ev-flabel { color: var(--ui-dlp-muted); }
.ui-dlp__ev-outcome {
  margin-top: 8px; display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px;
}
.ui-dlp__ev-outcome--right { color: var(--ui-dlp-green); background: var(--ui-dlp-green-tint); }
.ui-dlp__ev-outcome--wrong { color: var(--ui-dlp-red); background: var(--ui-dlp-red-tint); }
.ui-dlp__pager { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-dlp-muted); font-variant-numeric: tabular-nums; }
.ui-dlp .ui-dlp__pager-btn {
  border: 1px solid var(--ui-dlp-border); border-radius: var(--jk-radius-xs, 6px); background: none; font: inherit; cursor: pointer;
  width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; color: var(--ui-dlp-ink); font-size: var(--jk-text-ui, 13.5px);
}
.ui-dlp .ui-dlp__pager-btn:hover { background: var(--ui-dlp-border); }
.ui-dlp__model { display: flex; align-items: center; gap: 7px; }
.ui-dlp__mark { display: grid; grid-template-columns: repeat(4, 5px); grid-auto-rows: 5px; gap: 1px; flex: none; }
.ui-dlp__mark span { border-radius: 1px; background: var(--ui-dlp-border); }
.ui-dlp__mark span.on { background: var(--ui-dlp-ink); }
.ui-dlp__model-name { font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-dlp__model-sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-dlp-muted); }
.ui-dlp .ui-dlp__model-info {
  margin-left: auto; border: 1px solid var(--ui-dlp-border); border-radius: var(--jk-radius-pill, 999px); width: 24px; height: 24px;
  background: none; font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer; color: var(--ui-dlp-muted);
  display: inline-flex; align-items: center; justify-content: center;
}
.ui-dlp .ui-dlp__model-info:hover { background: var(--ui-dlp-border); }
.ui-dlp__details { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; font-size: var(--jk-text-caption, 11px); margin: 8px 0; border-top: 1px dashed var(--ui-dlp-border); padding-top: 8px; }
.ui-dlp__scores { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }
.ui-dlp__score { display: grid; grid-template-columns: 74px 1fr 34px; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-dlp__score-name { color: var(--ui-dlp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-dlp__score--sel .ui-dlp__score-name { color: var(--ui-dlp-ink); font-weight: 600; }
.ui-dlp__score-track { height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dlp-border); position: relative; overflow: hidden; }
.ui-dlp__score-fill { position: absolute; inset: 0 auto 0 0; border-radius: var(--jk-radius-pill, 999px); background: color-mix(in srgb, var(--ui-dlp-muted) 55%, transparent); }
.ui-dlp__score--sel .ui-dlp__score-fill { background: var(--ui-dlp-blue); }
.ui-dlp__score-val { font-variant-numeric: tabular-nums; text-align: right; }
.ui-dlp__thr { display: flex; align-items: center; gap: 6px; margin-top: 9px; font-size: var(--jk-text-caption, 11px); }
.ui-dlp__thr-label { color: var(--ui-dlp-muted); }
.ui-dlp__thr-ctl {
  display: inline-flex; align-items: center; gap: 2px; border: 1px solid var(--ui-dlp-border); border-radius: var(--jk-radius-s, 8px); padding: 1px 3px;
}
.ui-dlp__thr-ctl:focus-within { outline: 2px solid var(--ui-dlp-focus); outline-offset: -1px; }
.ui-dlp .ui-dlp__thr-btn {
  border: none; background: none; font: inherit; cursor: pointer; color: var(--ui-dlp-muted);
  width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px);
}
.ui-dlp .ui-dlp__thr-btn:hover { color: var(--ui-dlp-ink); }
.ui-dlp__thr-val { font-variant-numeric: tabular-nums; font-weight: 650; min-width: 30px; text-align: center; outline: none; }
.ui-dlp__thr-ok { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 600; border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px; }
.ui-dlp__thr-ok--pass { color: var(--ui-dlp-green); background: var(--ui-dlp-green-tint); }
.ui-dlp__thr-ok--fail { color: var(--ui-dlp-amber); background: var(--ui-dlp-amber-tint); }
.ui-dlp__rules { display: flex; flex-direction: column; gap: 4px; }
.ui-dlp__rule { display: flex; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); }
.ui-dlp__rule-tick {
  flex: none; width: 15px; height: 15px; border-radius: var(--jk-radius-pill, 999px); display: inline-flex; align-items: center; justify-content: center;
  font-size: var(--jk-text-caption, 11px); font-weight: 700;
}
.ui-dlp__rule-tick--ok { color: var(--ui-dlp-green); background: var(--ui-dlp-green-tint); }
.ui-dlp__rule-tick--bad { color: var(--ui-dlp-red); background: var(--ui-dlp-red-tint); }
.ui-dlp__rule-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); }
.ui-dlp__rule-why { color: var(--ui-dlp-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-dlp__act {
  display: flex; align-items: center; gap: 6px; width: 100%; text-align: left; border: 1px solid var(--ui-dlp-border);
  border-radius: var(--jk-radius, 10px); background: var(--ui-dlp-surface); padding: 6px 8px; font: inherit; color: inherit; cursor: default;
  transition: border-color .2s, box-shadow .2s;
}
.ui-dlp__act--hit { border-color: var(--ui-dlp-primary); box-shadow: none; background: var(--ui-dlp-tint); }
.ui-dlp__act-logo {
  width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-dlp-border); flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; overflow: hidden;
}
.ui-dlp__act-label { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-dlp__act-via { font-size: var(--jk-text-caption, 11px); color: var(--ui-dlp-muted); }
.ui-dlp__act-count { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-dlp-muted); font-variant-numeric: tabular-nums; }
.ui-dlp__act--review { border-style: dashed; }
`;

const DLP_INTERVAL = 3200;

const PERSON = (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="7.5" r="4" />
    <path d="M4 21C4 16 7.5 13.5 12 13.5S20 16 20 21Z" />
  </svg>
);

export function JudgementPath({
  events,
  actions,
  rules,
  model,
  review,
  threshold,
  defaultThreshold = 0.85,
  onThresholdChange,
  autoPlay = true,
  onRoute,
  labels,
  className,
}: JudgementPathProps) {
  const text = { ...LABELS, ...labels };
  const [innerT, setInnerT] = useState(defaultThreshold);
  const t = threshold ?? innerT;
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const effIndex = Math.min(index, Math.max(0, events.length - 1));
  const e = events[effIndex];

  const route = useMemo(() => {
    if (e === undefined) return { to: "review", viaRule: null as LoopRule | null, score: 0 };
    const score = e.decision.scores[e.decision.choice] ?? 0;
    if (score < t) return { to: "review", viaRule: null, score };
    for (const r of rules) {
      if (!r.test(e)) return { to: "review", viaRule: r, score };
    }
    const act = actions.find((a) => a.id === e.decision.choice);
    return { to: act !== undefined ? act.id : "review", viaRule: null, score };
  }, [e, rules, actions, t]);

  // The demo cycles through the events, so each event is routed once per destination change
  const firedRef = useRef(new Map<string, string>());
  useEffect(() => {
    if (e === undefined) return;
    if (firedRef.current.get(e.id) === route.to) return;
    firedRef.current.set(e.id, route.to);
    onRoute?.(e, route.to);
  }, [e, route.to, onRoute]);

  useEffect(() => {
    if (!autoPlay || held || events.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % events.length), DLP_INTERVAL);
    return () => window.clearInterval(id);
  }, [autoPlay, held, events.length]);

  const setT = (next: number) => {
    const v = Math.min(0.95, Math.max(0.5, Math.round(next * 100) / 100));
    setHeld(true);
    setInnerT(v);
    onThresholdChange?.(v);
  };

  if (e === undefined) return null;

  const scoreEntries = Object.entries(e.decision.scores).sort((a, b) => b[1] - a[1]);
  const reviewSpec: LoopReviewSpec = review ?? { label: text.review };
  const marks = markCells(model.id);

  return (
    <div className={cn("ui-dlp", className)}>
      <style href="ui-dlp" precedence="default">{DLP_CSS}</style>
      <div className="ui-dlp__flow">

      <div className="ui-dlp__col">
        <div className="ui-dlp__card">
          {e.source !== undefined && (
            <div className="ui-dlp__ev-src">
              <span className="ui-dlp__ev-logo">
                {e.source.logo ?? e.source.name.slice(0, 1).toUpperCase()}
              </span>
              {e.source.name}
            </div>
          )}
          <div className="ui-dlp__ev-title">{e.title}</div>
          {e.text !== undefined && <div className="ui-dlp__ev-text">{e.text}</div>}
          {e.fields !== undefined && e.fields.length > 0 && (
            <div className="ui-dlp__ev-fields">
              {e.fields.map((f, i) => (
                <span key={i} style={{ display: "contents" }}>
                  <span className="ui-dlp__ev-flabel">{f.label}</span>
                  <span>{f.value}</span>
                </span>
              ))}
            </div>
          )}
          {e.outcome !== undefined && (
            <span className={cn("ui-dlp__ev-outcome", e.outcome === "right" ? "ui-dlp__ev-outcome--right" : "ui-dlp__ev-outcome--wrong")}>
              {e.outcome === "right" ? "✓" : "✕"} {text[e.outcome]}
            </span>
          )}
        </div>
        <div className="ui-dlp__pager">
          <button type="button" className="ui-dlp__pager-btn" aria-label={text.previous}
            onClick={() => { setHeld(true); setIndex((effIndex - 1 + events.length) % events.length); }}>‹</button>
          {`${effIndex + 1} / ${events.length}`}
          <button type="button" className="ui-dlp__pager-btn" aria-label={text.next}
            onClick={() => { setHeld(true); setIndex((effIndex + 1) % events.length); }}>›</button>
        </div>
      </div>

      <div className="ui-dlp__arrow">→</div>

      <div className="ui-dlp__col">
        <div className="ui-dlp__card">
          <div className="ui-dlp__model">
            <span className="ui-dlp__mark" aria-hidden>
              {marks.map((c, i) => <span key={i} className={c === 1 ? "on" : ""} />)}
            </span>
            <span style={{ minWidth: 0 }}>
              <span className="ui-dlp__model-name" style={{ display: "block" }}>{model.name}</span>
              {model.subtitle !== undefined && <span className="ui-dlp__model-sub">{model.subtitle}</span>}
            </span>
            {model.details !== undefined && model.details.length > 0 && (
              <button type="button" className="ui-dlp__model-info" aria-label={text.details} aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}>i</button>
            )}
          </div>
          {showDetails && model.details !== undefined && (
            <div className="ui-dlp__details">
              {model.details.map((f, i) => (
                <span key={i} style={{ display: "contents" }}>
                  <span className="ui-dlp__ev-flabel">{f.icon ?? f.label}</span>
                  <span>{f.value}</span>
                </span>
              ))}
            </div>
          )}
          <div className="ui-dlp__scores">
            {scoreEntries.map(([name, score]) => (
              <div key={name} className={cn("ui-dlp__score", e.decision.choice === name && "ui-dlp__score--sel")}>
                <span className="ui-dlp__score-name">{actions.find((a) => a.id === name)?.label ?? name}</span>
                <span className="ui-dlp__score-track">
                  <span className="ui-dlp__score-fill" style={{ width: `${Math.round(score * 100)}%` }} />
                </span>
                <span className="ui-dlp__score-val">{score.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="ui-dlp__thr">
            <span className="ui-dlp__thr-label">{text.threshold}</span>
            <span className="ui-dlp__thr-ctl"
              onKeyDown={(ev) => {
                if (ev.key === "ArrowUp" || ev.key === "ArrowRight") { ev.preventDefault(); setT(t + 0.01); }
                if (ev.key === "ArrowDown" || ev.key === "ArrowLeft") { ev.preventDefault(); setT(t - 0.01); }
              }}>
              <button type="button" className="ui-dlp__thr-btn" aria-label={text.lower} onClick={() => setT(t - 0.01)}>−</button>
              <span className="ui-dlp__thr-val" tabIndex={0} role="spinbutton" aria-label={text.threshold} aria-valuemin={0.5} aria-valuemax={0.95} aria-valuenow={t}>{t.toFixed(2)}</span>
              <button type="button" className="ui-dlp__thr-btn" aria-label={text.raise} onClick={() => setT(t + 0.01)}>+</button>
            </span>
            <span className={cn("ui-dlp__thr-ok", route.score >= t ? "ui-dlp__thr-ok--pass" : "ui-dlp__thr-ok--fail")}>
              {route.score >= t ? text.clears : text.below}
            </span>
          </div>
        </div>
        {rules.length > 0 && (
          <div className="ui-dlp__card">
            <div className="ui-dlp__rules">
              {rules.map((r) => {
                const ok = r.test(e);
                return (
                  <div key={r.id} className="ui-dlp__rule" title={r.why}>
                    <span className={cn("ui-dlp__rule-tick", ok ? "ui-dlp__rule-tick--ok" : "ui-dlp__rule-tick--bad")}>
                      {ok ? "✓" : "✕"}
                    </span>
                    <span className="ui-dlp__rule-code">{r.code}</span>
                    {r.why !== undefined && <span className="ui-dlp__rule-why">{r.why}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="ui-dlp__arrow">→</div>

      <div className="ui-dlp__col">
        {actions.map((a) => (
          <div key={a.id} className={cn("ui-dlp__act", route.to === a.id && "ui-dlp__act--hit")}>
            <span className="ui-dlp__act-logo">{a.logo ?? a.label.slice(0, 1).toUpperCase()}</span>
            <span style={{ minWidth: 0 }}>
              <span className="ui-dlp__act-label" style={{ display: "block" }}>{a.label}</span>
              {a.via !== undefined && <span className="ui-dlp__act-via">{text.via(a.via)}</span>}
            </span>
            {a.count !== undefined && <span className="ui-dlp__act-count">{a.count}</span>}
          </div>
        ))}
        <div className={cn("ui-dlp__act", "ui-dlp__act--review", route.to === "review" && "ui-dlp__act--hit")}>
          <span className="ui-dlp__act-logo" style={{ borderRadius: 99 }}>{PERSON}</span>
          <span style={{ minWidth: 0 }}>
            <span className="ui-dlp__act-label" style={{ display: "block" }}>{reviewSpec.label}</span>
            {reviewSpec.via !== undefined && <span className="ui-dlp__act-via">{text.via(reviewSpec.via)}</span>}
          </span>
          {reviewSpec.count !== undefined && <span className="ui-dlp__act-count">{reviewSpec.count}</span>}
        </div>
      </div>
      </div>
    </div>
  );
}
