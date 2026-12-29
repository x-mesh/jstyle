"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type GateDecision = {
  id: string;
  score: number;
  correct?: boolean;
  source?: { name: string; logo?: ReactNode };
  title?: string;
  text?: string;
  output?: { name: string; value: string };
};

export type ThresholdGateProps = {
  decisions: GateDecision[];
  model?: { id?: string; name: string; subtitle?: string };
  auto?: { label: string; via?: string; logo?: ReactNode };
  review?: { label: string; via?: string; logo?: ReactNode };
  threshold?: number;
  defaultThreshold?: number;
  onThresholdChange?: (threshold: number) => void;
  min?: number;
  window?: number;
  labels?: Partial<ThresholdGateLabels>;
  className?: string;
};

function markCells(id: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cells: number[] = [];
  for (let i = 0; i < 16; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    cells.push(((h >>> 16) & 1) as number);
  }
  return cells;
}

/** Every text the component writes itself. */
export type ThresholdGateLabels = {
  threshold: string;
  auto: string;
  review: string;
  caught: string;
  missed: string;
  newest: string;
  wrong: string;
  right: string;
};

const LABELS: ThresholdGateLabels = {
  threshold: "Threshold",
  auto: "On its own",
  review: "Review",
  caught: "Caught wrong",
  missed: "Wrong without review",
  newest: "Newest decision",
  wrong: "wrong",
  right: "right",
};

const STEP = 0.01;

const CG_CSS = `
.ui-cg, .ui-cg * { box-sizing: border-box; }
:where(.ui-cg :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cg {
  width: 100%;
  --ui-cg-surface: var(--jk-surface, #ffffff);
  --ui-cg-soft: var(--jk-fill, #f4f4f5);
  --ui-cg-border: var(--jk-line-strong, #e4e4e7);
  --ui-cg-ink: var(--jk-ink, #18181b);
  --ui-cg-muted: var(--jk-sub, #71717a);
  --ui-cg-focus: var(--jk-focus, #2563eb);
  --ui-cg-blue: var(--jk-blue, #2563eb);
  --ui-cg-amber: var(--jk-warm-text, #b45309);
  --ui-cg-red: var(--jk-red-text, #c81e1e);
  --ui-cg-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cg-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cg {
  --ui-cg-surface: var(--jk-surface, #18181b);
  --ui-cg-soft: var(--jk-fill, #27272a);
  --ui-cg-border: var(--jk-line-strong, #3f3f46);
  --ui-cg-ink: var(--jk-ink, #fafafa);
  --ui-cg-muted: var(--jk-sub, #a1a1aa);
  --ui-cg-focus: var(--jk-focus, #60a5fa);
  --ui-cg-blue: var(--jk-blue, #60a5fa);
  --ui-cg-amber: var(--jk-warm-text, #fbbf24);
  --ui-cg-red: var(--jk-red-text, #f87171);
  --ui-cg-amber-fill: var(--jk-yellow, #f9b000);
  --ui-cg-red-fill: var(--jk-red, #f44712);
}
.ui-cg {
  --ui-cg-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  display: block;
  color: var(--ui-cg-ink);
  font-family: ui-sans-serif, system-ui, sans-serif;
  background: var(--ui-cg-surface);
  border: 1px solid var(--ui-cg-border);
  border-radius: var(--jk-radius-l, 12px);
  padding: 10px 12px;
}
.ui-cg__head { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
.ui-cg__pix { display: grid; grid-template-columns: repeat(4, 4px); grid-auto-rows: 4px; gap: 1px; flex: none; }
.ui-cg__pix i { border-radius: 1px; }
.ui-cg__mname { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-cg__msub { font-size: var(--jk-text-caption, 11px); color: var(--ui-cg-muted); }
.ui-cg__legend { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ui-cg__leg { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 550; color: var(--ui-cg-muted); }
.ui-cg__leg svg, .ui-cg__leg img { width: 12px; height: 12px; }
.ui-cg__legdot { width: 9px; height: 9px; border-radius: 2.5px; flex: none; }
.ui-cg__wrap { position: relative; padding-top: 4px; }
.ui-cg__grid { display: flex; gap: 2px; align-items: flex-end; min-height: 72px; }
.ui-cg__col { flex: 1; min-width: 0; display: flex; flex-direction: column-reverse; gap: 2px; }
.ui-cg__sq {
  display: block; height: 8px; border-radius: 2px; border: none; padding: 0 0; width: 100%;
  cursor: default; transition: transform 0.12s;
}
.ui-cg__sq:hover { transform: scaleY(1.35); }
.ui-cg__line {
  position: absolute; top: 0; bottom: 26px; width: 0; border-left: 1.5px dashed var(--ui-cg-ink);
  pointer-events: none; opacity: 0.55;
}
.ui-cg__linelabel {
  position: absolute; top: -14px; transform: translateX(-50%);
  font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cg-mono); font-weight: 600;
  background: var(--ui-cg-ink); color: var(--ui-cg-surface);
  border-radius: 4px; padding: 1px 5px; white-space: nowrap;
}
.ui-cg__rail { position: relative; }
.ui-cg__rail::before {
  content: ""; position: absolute; left: 0; right: 0; bottom: 7px; height: 4px;
  border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cg-border);
}
.ui-cg .ui-cg__slider {
  position: relative; display: block;
  -webkit-appearance: none; appearance: none; width: 100%; height: 18px; margin: 6px 0 0;
  background: transparent; cursor: ew-resize;
}
.ui-cg .ui-cg__slider::-webkit-slider-runnable-track { height: 4px; background: none; }
.ui-cg .ui-cg__slider::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none; width: 14px; height: 14px; margin-top: -5px;
  border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cg-surface); border: 2px solid var(--ui-cg-ink);
}
.ui-cg .ui-cg__slider::-moz-range-track { height: 4px; background: none; }
.ui-cg .ui-cg__slider::-moz-range-thumb { width: 12px; height: 12px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cg-surface); border: 2px solid var(--ui-cg-ink); }
.ui-cg .ui-cg__slider:focus-visible { outline: 2px solid var(--ui-cg-focus); outline-offset: 2px; border-radius: var(--jk-radius-pill, 999px); }
.ui-cg__stats { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
.ui-cg__stat {
  display: flex; align-items: baseline; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-cg-muted);
  border: 1px solid var(--ui-cg-border); border-radius: var(--jk-radius-pill, 999px); padding: 3px 8px; background: var(--ui-cg-soft);
}
.ui-cg__stat b { font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-cg-ink); font-family: var(--ui-cg-mono); }
.ui-cg__card { margin-top: 12px; border: 1px solid var(--ui-cg-border); border-radius: var(--jk-radius, 10px); padding: 7px 10px; background: var(--ui-cg-soft); }
.ui-cg__cardhead { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); font-weight: 650; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ui-cg-muted); margin-bottom: 6px; }
.ui-cg__ctitle { font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-cg__ctext { font-size: var(--jk-text-caption, 11px); color: var(--ui-cg-muted); margin-top: 2px; line-height: 1.45; }
.ui-cg__cmeta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.ui-cg__csrc { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 550; }
.ui-cg__csrc svg, .ui-cg__csrc img { width: 13px; height: 13px; }
.ui-cg__cout {
  font-size: var(--jk-text-caption, 11px); font-family: inherit; border: 1px solid var(--ui-cg-border);
  border-radius: var(--jk-radius-xs, 6px); padding: 2px 6px; background: var(--ui-cg-surface);
}
.ui-cg__cscore { margin-left: auto; font-size: var(--jk-text-caption, 11px); font-family: var(--ui-cg-mono); font-weight: 650; }
.ui-cg__cscore--auto { color: var(--ui-cg-blue); }
.ui-cg__cscore--review { color: var(--ui-cg-amber); }
.ui-cg__cscore--wrong { color: var(--ui-cg-red); }
.ui-cg__bolt { display: inline-flex; align-items: center; }
.ui-cg__bolt svg { width: 12px; height: 12px; }
.ui-cg__person { display: inline-flex; align-items: center; }
.ui-cg__person svg { width: 12px; height: 12px; }
@media (prefers-reduced-motion: reduce) {
  .ui-cg__sq { transition: none; }
  .ui-cg__sq:hover { transform: none; }
}
`;

const BOLT = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M13 2 L4.5 13.5 H11 L10 22 L19.5 9.5 H13 Z" />
  </svg>
);

const PERSON = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <circle cx="12" cy="7.5" r="4" />
    <path d="M4 21 C4 16 7.5 13.5 12 13.5 C16.5 13.5 20 16 20 21 Z" />
  </svg>
);

export function ThresholdGate({
  decisions,
  model,
  auto,
  review,
  threshold: thresholdProp,
  defaultThreshold = 0.85,
  onThresholdChange,
  min: minProp = 0.5,
  window: winProp = 80,
  labels,
  className,
}: ThresholdGateProps) {
  const text = { ...LABELS, ...labels };
  const [thresholdInner, setThresholdInner] = useState(defaultThreshold);
  const threshold = thresholdProp ?? thresholdInner;
  const min = Math.min(minProp, 0.99);
  const span = 1 - min;

  const shown = useMemo(() => decisions.slice(Math.max(0, decisions.length - winProp)), [decisions, winProp]);
  const count = Math.max(1, Math.round(span / STEP) + 1);

  const colOf = (score: number) => {
    const v = Math.min(1, Math.max(min, score));
    return Math.min(count - 1, Math.max(0, Math.floor((v - min) / STEP + 1e-6)));
  };

  const cols: GateDecision[][] = Array.from({ length: count }, () => []);
  for (const d of shown) cols[colOf(d.score)].push(d);

  const runs = (d: GateDecision) => d.score >= threshold - 1e-9;
  const autoCount = shown.filter(runs).length;
  const caughtCount = shown.filter((d) => d.correct === false && !runs(d)).length;
  const missedCount = shown.filter((d) => d.correct === false && runs(d)).length;
  const newest = shown.length > 0 ? shown[shown.length - 1] : undefined;
  const newestAuto = newest !== undefined && runs(newest);

  const setThreshold = (t: number) => {
    setThresholdInner(t);
    onThresholdChange?.(t);
  };

  const linePct = Math.min(100, Math.max(0, ((threshold - min) / STEP / count) * 100));
  const mId = model?.id ?? model?.name ?? "";
  const pixCells = markCells(mId);

  const sqColor = (d: GateDecision) => {
    if (d.correct === false) return "var(--ui-cg-red-fill)";
    return runs(d) ? "var(--ui-cg-blue)" : "var(--ui-cg-amber-fill)";
  };

  return (
    <div className={cn("ui-cg", className)}>
      <style href="ui-cg" precedence="default">{CG_CSS}</style>
      <div className="ui-cg__head">
        {model !== undefined && (
          <>
            <span className="ui-cg__pix" aria-hidden>
              {pixCells.map((v, i) => (
                <i key={i} style={{ background: v === 1 ? "var(--ui-cg-blue)" : "transparent" }} />
              ))}
            </span>
            <span>
              <span className="ui-cg__mname">{model.name}</span>
              {model.subtitle !== undefined && <span className="ui-cg__msub"> · {model.subtitle}</span>}
            </span>
          </>
        )}
        <span className="ui-cg__legend">
          {(auto ?? review) !== undefined && (
            <>
              <span className="ui-cg__leg">
                <span className="ui-cg__bolt" style={{ color: "var(--ui-cg-blue)" }}>{auto?.logo ?? BOLT}</span>
                {auto?.label ?? text.auto}
              </span>
              <span className="ui-cg__leg">
                <span className="ui-cg__person" style={{ color: "var(--ui-cg-amber)" }}>{review?.logo ?? PERSON}</span>
                {review?.label ?? text.review}
              </span>
            </>
          )}
        </span>
      </div>
      <div className="ui-cg__wrap">
        <div className="ui-cg__grid">
          {cols.map((col, i) => (
            <div key={i} className="ui-cg__col">
              {col.map((d) => (
                <span
                  key={d.id}
                  role="img"
                  className="ui-cg__sq"
                  style={{ background: sqColor(d) }}
                  title={`${d.title ?? d.id} · ${(d.score * 100).toFixed(0)}%${d.correct === undefined ? "" : ` · ${d.correct ? text.right : text.wrong}`}`}
                  aria-label={`${d.title ?? d.id} ${(d.score * 100).toFixed(0)}%${d.correct === undefined ? "" : ` ${d.correct ? text.right : text.wrong}`}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="ui-cg__line" style={{ left: `${linePct}%` }}>
          <span className="ui-cg__linelabel">{threshold.toFixed(2)}</span>
        </div>
      </div>
      <div className="ui-cg__rail">
        <input
          type="range"
          className="ui-cg__slider"
          style={{ marginLeft: -7, width: `calc(${(100 * (count - 1)) / count}% + 14px)` }}
          min={min}
          max={1}
          step={STEP}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          aria-label={text.threshold}
        />
      </div>
      <div className="ui-cg__stats">
        <span className="ui-cg__stat"><b>{autoCount}</b> {auto?.label ?? text.auto}</span>
        <span className="ui-cg__stat"><b>{shown.length - autoCount}</b> {review?.label ?? text.review}</span>
        <span className="ui-cg__stat"><b>{caughtCount}</b> {text.caught}</span>
        {missedCount > 0 && <span className="ui-cg__stat"><b>{missedCount}</b> {text.missed}</span>}
      </div>
      {newest !== undefined && (
        <div className="ui-cg__card">
          <div className="ui-cg__cardhead">{text.newest}</div>
          {newest.title !== undefined && <div className="ui-cg__ctitle">{newest.title}</div>}
          {newest.text !== undefined && <div className="ui-cg__ctext">{newest.text}</div>}
          <div className="ui-cg__cmeta">
            {newest.source !== undefined && (
              <span className="ui-cg__csrc">
                {newest.source.logo}
                {newest.source.name}
              </span>
            )}
            {newest.output !== undefined && (
              <span className="ui-cg__cout">{newest.output.name}: {newest.output.value}</span>
            )}
            <span className={cn("ui-cg__cscore", newest.correct === false ? "ui-cg__cscore--wrong" : newestAuto ? "ui-cg__cscore--auto" : "ui-cg__cscore--review")}>
              {(newest.score * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
