"use client";

import { useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type CacheSource = {
  id: string;
  name: string;
  logo?: ReactNode;
  rate: number;
  hitRate: number;
};

export type CacheModel = { id: string; name: string; share: number; errorRate: number };

export type CacheRange = { id: string; label: string; long?: string };

export type CacheSavingsProps = {
  sources: CacheSource[];
  models: CacheModel[];
  /** Name that picks the pattern of the mark; it is not shown. */
  agent?: string;
  previousHitRate?: number;
  ranges?: CacheRange[];
  range?: string;
  onRangeChange?: (id: string) => void;
  labels?: Partial<CacheSavingsLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type CacheSavingsLabels = {
  title: string;
  subtitle: string;
  range: string;
  answered: string;
  points: (n: number) => string;
  perHour: (n: number) => string;
  cache: string;
  hits: (n: number) => string;
  errors: (n: number) => string;
};

const LABELS: CacheSavingsLabels = {
  title: "Cache flow",
  subtitle: "Requests, semantic cache, models",
  range: "Range",
  answered: "answered by cache",
  points: (n) => `${n.toFixed(1)} pts`,
  perHour: (n) => `${n}/h`,
  cache: "Semantic cache",
  hits: (n) => `${n}/h answered`,
  errors: (n) => `${n.toFixed(1)} err/h reaching models`,
};

const DEFAULT_RANGES: CacheRange[] = [
  { id: "24h", label: "24h" },
  { id: "7d", label: "7d" },
  { id: "30d", label: "30d" },
];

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

const pctStr = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;

const CF_CSS = `
.ui-cf, .ui-cf * { box-sizing: border-box; }
:where(.ui-cf :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cf {
  width: 100%;
  --ui-cf-surface: var(--jk-surface, #ffffff);
  --ui-cf-soft: var(--jk-fill, #f4f4f5);
  --ui-cf-border: var(--jk-line-strong, #e4e4e7);
  --ui-cf-ink: var(--jk-ink, #18181b);
  --ui-cf-muted: var(--jk-sub, #71717a);
  --ui-cf-blue: var(--jk-blue, #2563eb);
  --ui-cf-green: var(--jk-green-text, #15803d);
  --ui-cf-green-soft: var(--jk-p-f3fbf4, #f3fbf4);
  --ui-cf-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-cf-green-fill: var(--jk-green, #0abe3a);
  --ui-cf-red: var(--jk-red-text, #c81e1e);
  --ui-cf-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-cf-track: var(--jk-p-f2f3f4, #f2f3f4);
  --ui-cf-chip: var(--jk-surface, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cf {
  --ui-cf-surface: var(--jk-surface, #18181b);
  --ui-cf-soft: var(--jk-fill, #27272a);
  --ui-cf-border: var(--jk-line-strong, #3f3f46);
  --ui-cf-ink: var(--jk-ink, #fafafa);
  --ui-cf-muted: var(--jk-sub, #a1a1aa);
  --ui-cf-blue: var(--jk-blue, #60a5fa);
  --ui-cf-green: var(--jk-green-text, #4ade80);
  --ui-cf-green-soft: var(--jk-p-f3fbf4, #212722);
  --ui-cf-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-cf-green-fill: var(--jk-green, #0abe3a);
  --ui-cf-red: var(--jk-red-text, #f87171);
  --ui-cf-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-cf-track: var(--jk-p-f2f3f4, #2b2b2c);
  --ui-cf-chip: var(--jk-surface, #3f3f46);
}
.ui-cf {
  color: var(--ui-cf-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-cf__card { border: 1px solid var(--ui-cf-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-cf-surface); padding: 12px 12px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); display: grid; gap: 8px; }
.ui-cf__head { display: flex; align-items: center; gap: 8px; }
.ui-cf__mark { display: grid; grid-template-columns: repeat(4, 5px); grid-auto-rows: 5px; gap: 1.5px; flex: none; }
.ui-cf__mark i { border-radius: 1px; background: var(--ui-cf-border); }
.ui-cf__mark .ui-cf__px--on { background: var(--ui-cf-green-fill); }
.ui-cf__htext { flex: 1; min-width: 0; }
.ui-cf__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-cf__subtitle { font-size: var(--jk-text-caption, 11px); color: var(--ui-cf-muted); margin-top: 1px; }
.ui-cf__switch { display: inline-flex; gap: 2px; padding: 2px; border: 0; border-radius: var(--jk-radius-s, 8px); background: var(--ui-cf-track); flex: none; }
.ui-cf .ui-cf__switchbtn { font-size: var(--jk-text-small, 12.5px); font-weight: 600; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); border: 0; background: transparent; color: var(--ui-cf-muted); cursor: pointer; min-height: 24px; }
.ui-cf .ui-cf__switchbtn--on { background: var(--ui-cf-chip); color: var(--ui-cf-ink); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.08); border-color: transparent; }
.ui-cf__stats { display: flex; align-items: baseline; gap: 8px; }
.ui-cf__bignum { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.ui-cf__biglabel { font-size: var(--jk-text-caption, 11px); color: var(--ui-cf-muted); }
.ui-cf__delta { font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 2px 6px; border-radius: var(--jk-radius-pill, 999px); font-variant-numeric: tabular-nums; }
.ui-cf__delta--up { color: var(--ui-cf-green); background: var(--ui-cf-green-tint); }
.ui-cf__delta--down { color: var(--ui-cf-red); background: var(--ui-cf-red-tint); }
.ui-cf__flow { display: grid; grid-template-columns: 1fr 18px auto 18px 1fr; gap: 5px; align-items: stretch; }
.ui-cf__col { display: grid; gap: 5px; align-content: center; }
.ui-cf__src { display: flex; align-items: center; gap: 6px; }
.ui-cf__schip { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600; width: 96px; flex: none; min-width: 0; }
.ui-cf__schip span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cf__slogo { width: 16px; height: 16px; border-radius: 4px; border: 1px solid var(--ui-cf-border); background: var(--ui-cf-soft); display: grid; place-items: center; font-size: var(--jk-text-caption, 11px); flex: none; overflow: hidden; }
.ui-cf__slogo svg { width: 11px; height: 11px; }
.ui-cf__sband { flex: 1; display: grid; gap: 3px; min-width: 0; }
.ui-cf__sbar { height: 10px; border-radius: 5px; background: var(--ui-cf-soft); border: 1px solid var(--ui-cf-border); overflow: hidden; display: flex; }
.ui-cf__shits { background: var(--ui-cf-green-fill); height: 100%; }
.ui-cf__smeta { display: flex; justify-content: space-between; font-size: var(--jk-text-caption, 11px); color: var(--ui-cf-muted); font-variant-numeric: tabular-nums; }
.ui-cf__wire { position: relative; align-self: stretch; }
.ui-cf__wire::before { content: ""; position: absolute; top: 50%; left: 2px; right: 2px; height: 1.5px; background: var(--ui-cf-border); }
.ui-cf__cache { align-self: center; display: grid; place-items: center; gap: 3px; border: 0; border-radius: var(--jk-radius-l, 12px); background: var(--ui-cf-green-soft); padding: 8px 12px; text-align: center; }
.ui-cf__cacheicon { width: 20px; height: 20px; color: var(--ui-cf-green); }
.ui-cf__cachelabel { font-size: var(--jk-text-caption, 11px); font-weight: 800; }
.ui-cf__cachehit { font-size: var(--jk-text-caption, 11px); color: var(--ui-cf-muted); font-variant-numeric: tabular-nums; }
.ui-cf__model { display: grid; gap: 3px; padding: 4px 7px; border: 1px solid var(--ui-cf-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-cf-soft); }
.ui-cf__mrow { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-cf__mrow span:first-child { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-cf__mshare { color: var(--ui-cf-muted); font-variant-numeric: tabular-nums; flex: none; }
.ui-cf__mbar { height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cf-border); overflow: hidden; }
.ui-cf__mfill { display: block; height: 100%; background: var(--ui-cf-blue); border-radius: var(--jk-radius-pill, 999px); }
.ui-cf__errs { align-self: center; display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-cf-red); padding: 4px 8px; border-radius: var(--jk-radius-pill, 999px); border: 0; background: var(--ui-cf-red-tint); font-variant-numeric: tabular-nums; }
@media (max-width: 520px) {
  .ui-cf__flow { grid-template-columns: minmax(0, 1fr); }
  .ui-cf__wire { height: 14px; }
  .ui-cf__wire::before { top: 0; bottom: 0; left: 50%; right: auto; width: 1.5px; height: auto; }
}
`;

export function CacheSavings({
  sources,
  models,
  agent,
  previousHitRate,
  ranges,
  range,
  onRangeChange,
  labels,
  className,
}: CacheSavingsProps) {
  const words = { ...LABELS, ...labels };
  const rl = onRangeChange ? (ranges ?? DEFAULT_RANGES) : [];
  const [sel, setSel] = useState<string | undefined>(range ?? rl[0]?.id);
  const cur = range ?? sel;
  const pick = (id: string) => {
    setSel(id);
    onRangeChange?.(id);
  };

  const cells = markCells(agent ?? "cache-savings");
  const totalRate = sources.reduce((s, x) => s + x.rate, 0);
  const hit = sources.reduce((s, x) => s + x.rate * x.hitRate, 0);
  const miss = Math.max(0, totalRate - hit);
  const overall = totalRate > 0 ? hit / totalRate : 0;
  const delta = previousHitRate !== undefined ? Math.round((overall - previousHitRate) * 1000) / 10 : null;

  const modelRates = models.map((m) => miss * m.share);
  const totalErr = modelRates.reduce((s, r, i) => s + r * (models[i].errorRate ?? 0), 0);

  return (
    <div className={cn("ui-cf", className)}>
      <style href="ui-cf" precedence="default">
        {CF_CSS}
      </style>
      <div className="ui-cf__card">
        <div className="ui-cf__head">
          <span className="ui-cf__mark" aria-hidden>
            {cells.map((c, i) => (
              <i key={i} className={c ? "ui-cf__px--on" : undefined} />
            ))}
          </span>
          <div className="ui-cf__htext">
            <div className="ui-cf__title">{words.title}</div>
            <div className="ui-cf__subtitle">
              {words.subtitle}
            </div>
          </div>
          {rl.length > 1 && (
            <div className="ui-cf__switch" role="group" aria-label={words.range}>
              {rl.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={cn("ui-cf__switchbtn", cur === r.id && "ui-cf__switchbtn--on")}
                  aria-pressed={cur === r.id}
                  title={r.long}
                  onClick={() => pick(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ui-cf__stats">
          <span className="ui-cf__bignum">{pctStr(overall, 1)}</span>
          <span className="ui-cf__biglabel">{words.answered}</span>
          {delta !== null && (
            <span className={cn("ui-cf__delta", delta >= 0 ? "ui-cf__delta--up" : "ui-cf__delta--down")}>
              {delta >= 0 ? "+" : "−"}
              {words.points(Math.abs(delta))}
            </span>
          )}
        </div>

        <div className="ui-cf__flow">
          <div className="ui-cf__col">
            {sources.map((s) => (
              <div key={s.id} className="ui-cf__src">
                <span className="ui-cf__schip" title={s.name}>
                  <span className="ui-cf__slogo">
                    {s.logo ?? s.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span>{s.name}</span>
                </span>
                <span className="ui-cf__sband">
                  <span className="ui-cf__sbar">
                    <span className="ui-cf__shits" style={{ width: `${Math.min(100, s.hitRate * 100)}%` }} />
                  </span>
                  <span className="ui-cf__smeta">
                    <span>{words.perHour(Math.round(s.rate))}</span>
                    <span>{pctStr(s.hitRate, 0)}</span>
                  </span>
                </span>
              </div>
            ))}
          </div>
          <span className="ui-cf__wire" aria-hidden />
          <div className="ui-cf__cache">
            <svg className="ui-cf__cacheicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 8l-9-5-9 5 9 5 9-5v8" />
              <path d="M3 8v8l9 5 9-5V8" />
            </svg>
            <span className="ui-cf__cachelabel">{words.cache}</span>
            <span className="ui-cf__cachehit">{words.hits(Math.round(hit))}</span>
          </div>
          <span className="ui-cf__wire" aria-hidden />
          <div className="ui-cf__col">
            {models.map((m, i) => (
              <div key={m.id} className="ui-cf__model">
                <span className="ui-cf__mrow">
                  <span title={m.name}>{m.name}</span>
                  <span className="ui-cf__mshare">
                    {words.perHour(Math.round(modelRates[i]))} · {pctStr(m.share, 0)}
                  </span>
                </span>
                <span className="ui-cf__mbar">
                  <span className="ui-cf__mfill" style={{ width: `${Math.min(100, m.share * 100)}%` }} />
                </span>
              </div>
            ))}
            {totalErr > 0.05 && (
              <span className="ui-cf__errs">{words.errors(totalErr)}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
