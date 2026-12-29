"use client";

import { useMemo, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface CascadeTier {
  id: string;
  name: string;
  subtitle: string;
  /** A model gets a pixel mark from its id; a person gets the full mark. */
  kind?: "model" | "person";
  /** Its color; picked in order when left out. */
  tone?: "blue" | "purple" | "pink" | "teal" | "orange" | "green";
  /** How long one request takes. */
  latencyMs: number;
  /** What 1,000 requests cost, for a person too. */
  costPer1k: number;
  /** Your own logo instead of the mark. */
  logo?: ReactNode;
}

export interface CascadeItem {
  id: string;
  /** The id of the tier that settled it — every tier before it saw it too. */
  tier: string;
  title?: string;
  text?: string;
  source?: { name: string; logo?: ReactNode };
  output?: { name: string; value: string };
}

export interface ModelLadderProps {
  /** The latest requests, oldest first — the last one is the newest. */
  items: CascadeItem[];
  /** The tiers in the order a request goes through them. */
  tiers: CascadeTier[];
  /** The tier the sum compares against, as if it took everything. */
  baseline?: string;
  /** How many of the latest requests are shown and counted. */
  window?: number;
  labels?: Partial<ModelLadderLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type ModelLadderLabels = {
  summary: (requests: number) => string;
  cost: string;
  answerTime: string;
  cascade: string;
  alone: (tier: string) => string;
  tier: (name: string, saw: number, settled: number) => string;
  time: (ms: number) => string;
  money: (amount: number) => string;
};

const LABELS: ModelLadderLabels = {
  summary: (requests) => `The case for a cascade: ${requests} ${requests === 1 ? "request" : "requests"}`,
  cost: "Cost per 1,000",
  answerTime: "Answer time",
  cascade: "Cascade",
  alone: (tier) => `${tier} takes everything`,
  tier: (name, saw, settled) => `${name}: saw ${saw}, settled ${settled}`,
  time: mcMs,
  money: mcMoney,
};

const MC_TONES = ["blue", "purple", "pink", "teal", "orange", "green"] as const;

const MC_TONE_COLOR: Record<string, string> = {
  blue: "#3b82f6",
  purple: "#8b5cf6",
  pink: "#ec4899",
  teal: "#14b8a6",
  orange: "#f97316",
  green: "#22c55e",
};

function mcHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mcPixelRows(seed: string, n: number): boolean[] {
  let h = mcHash(seed);
  const out: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    out.push((h & 3) !== 0);
  }
  return out;
}

function mcColor(tier: CascadeTier, index: number): string {
  const tone = tier.tone ?? MC_TONES[index % MC_TONES.length];
  return MC_TONE_COLOR[tone] ?? MC_TONE_COLOR.blue ?? "#3b82f6";
}

function mcMs(ms: number): string {
  if (ms === 0) return "0 ms";
  if (ms < 1000) return `${Math.round(ms * 10) / 10} ms`;
  if (ms < 60000) return `${Math.round(ms / 100) / 10} s`;
  return `${Math.round(ms / 6000) / 10} min`;
}

function mcMoney(v: number): string {
  if (v >= 1000) return `$${Math.round(v / 100) / 10}k`;
  if (v >= 100) return `$${Math.round(v)}`;
  if (v >= 1) return `$${Math.round(v * 100) / 100}`;
  return `$${Math.round(v * 1000) / 1000}`;
}

const MC_CSS = `
.ui-mcs, .ui-mcs * { box-sizing: border-box; }
:where(.ui-mcs :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mcs {
  width: 100%;
  --ui-mcs-surface: var(--jk-surface, #ffffff);
  --ui-mcs-border: var(--jk-line-strong, #e4e4e7);
  --ui-mcs-ink: var(--jk-ink, #18181b);
  --ui-mcs-muted: var(--jk-sub, #71717a);
  --ui-mcs-focus: var(--jk-focus, #2563eb);
  --ui-mcs-primary: var(--jk-primary, #18181b);
  --ui-mcs-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mcs {
  --ui-mcs-surface: var(--jk-surface, #18181b);
  --ui-mcs-border: var(--jk-line-strong, #3f3f46);
  --ui-mcs-ink: var(--jk-ink, #fafafa);
  --ui-mcs-muted: var(--jk-sub, #a1a1aa);
  --ui-mcs-focus: var(--jk-focus, #60a5fa);
  --ui-mcs-primary: var(--jk-primary, #fafafa);
  --ui-mcs-on-primary: var(--jk-on-primary, #18181b);
}
.ui-mcs {
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-mcs-ink); font-size: var(--jk-text-small, 12.5px);
}
.ui-mcs__root {
  display: flex; flex-direction: column; gap: 10px;
  border: 1px solid var(--ui-mcs-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-mcs-surface); padding: 12px 12px;
}
.ui-mcs__rows { display: flex; flex-direction: column; gap: 6px; }
.ui-mcs__row { display: grid; grid-template-columns: 118px 1fr; align-items: center; gap: 6px; }
.ui-mcs__rlabel { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ui-mcs__rname { font-size: var(--jk-text-small, 12.5px); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-mcs__rdot { width: 7px; height: 7px; border-radius: 2px; flex: none; }
.ui-mcs__squares { display: flex; flex-wrap: wrap; gap: 3px; min-height: 12px; }
.ui-mcs__sq { width: 10px; height: 10px; border-radius: 2px; border: 1px solid transparent; }
.ui-mcs__sq--empty { border-color: var(--ui-mcs-border); background: transparent; }
.ui-mcs__sq--settle { box-shadow: 0 0 0 1.5px color-mix(in srgb, currentColor 45%, transparent); }
.ui-mcs__inputcard {
  display: flex; flex-direction: column; gap: 6px;
  border: 1px solid var(--ui-mcs-border); border-radius: var(--jk-radius, 10px); padding: 7px 10px;
}
.ui-mcs__ichead { display: flex; align-items: center; gap: 6px; }
.ui-mcs__icsource {
  display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 600;
  border: 1px solid var(--ui-mcs-border); border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px;
  color: var(--ui-mcs-muted);
}
.ui-mcs__ictitle { font-size: var(--jk-text-small, 12.5px); font-weight: 650; }
.ui-mcs__icid { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-mcs-muted); font-family: inherit; }
.ui-mcs__icbody { display: flex; align-items: flex-start; gap: 6px; }
.ui-mcs__ictext { flex: 1; line-height: 1.45; color: var(--ui-mcs-ink); margin: 0; }
.ui-mcs__out {
  flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px);
  border: 1px solid var(--ui-mcs-border); border-radius: var(--jk-radius-xs, 6px); padding: 3px 7px;
}
.ui-mcs__outname { color: var(--ui-mcs-muted); font-family: inherit; }
.ui-mcs__outval { font-weight: 650; }
.ui-mcs__case { display: flex; flex-direction: column; gap: 6px; border-top: 1px solid var(--ui-mcs-border); padding-top: 12px; }
.ui-mcs__casetitle { font-size: var(--jk-text-caption, 11px); font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ui-mcs-muted); }
.ui-mcs__casegrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ui-mcs__meter { display: flex; flex-direction: column; gap: 4px; }
.ui-mcs__meterhead { display: flex; align-items: baseline; gap: 5px; }
.ui-mcs__metername { font-size: var(--jk-text-caption, 11px); font-weight: 650; }
.ui-mcs__metersub { font-size: var(--jk-text-caption, 11px); color: var(--ui-mcs-muted); }
.ui-mcs__bar { display: flex; flex-direction: column; gap: 3px; }
.ui-mcs__bartrack { height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--ui-mcs-muted) 15%, transparent); overflow: hidden; display: flex; }
.ui-mcs__barfill { height: 100%; }
.ui-mcs__barlabel { font-size: var(--jk-text-caption, 11px); color: var(--ui-mcs-muted); display: flex; justify-content: space-between; }
.ui-mcs__barnum { font-weight: 700; color: var(--ui-mcs-ink); font-size: var(--jk-text-caption, 11px); }
@media (max-width: 520px) {
  .ui-mcs__casegrid { grid-template-columns: 1fr; }
  .ui-mcs__row { grid-template-columns: 96px 1fr; }
}
`;

function McMark({
  tier,
  color,
  size,
}: {
  tier: CascadeTier;
  color: string;
  size: number;
}) {
  if (tier.logo !== undefined) {
    return (
      <span
        style={{
          width: size,
          height: size,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: size * 0.55,
        }}
      >
        {tier.logo}
      </span>
    );
  }
  const rows = mcPixelRows(tier.id, 25);
  const cell = size / 5;
  return (
    <span
      style={{
        width: size,
        height: size,
        display: "inline-grid",
        gridTemplateColumns: `repeat(5, ${cell}px)`,
        flex: "none",
      }}
      aria-hidden="true"
    >
      {Array.from({ length: 25 }, (_, i) => {
        const on = tier.kind === "person" ? true : (rows[i] ?? false);
        return (
          <span
            key={i}
            style={{
              width: cell,
              height: cell,
              background: on ? color : "transparent",
            }}
          />
        );
      })}
    </span>
  );
}

export function ModelLadder({
  items,
  tiers,
  baseline,
  window: win = 120,
  labels,
  className,
}: ModelLadderProps) {
  const words = { ...LABELS, ...labels };
  const shown = useMemo(() => items.slice(-win), [items, win]);

  const settleIdx = useMemo(() => {
    const m = new Map<string, number>();
    tiers.forEach((t, i) => m.set(t.id, i));
    return m;
  }, [tiers]);

  const baseIdx = useMemo(() => {
    if (baseline !== undefined) {
      const b = settleIdx.get(baseline);
      if (b !== undefined) return b;
    }
    let last = tiers.length - 1;
    while (last > 0 && tiers[last]?.kind === "person") last--;
    return Math.max(0, last);
  }, [baseline, settleIdx, tiers]);

  const counts = useMemo(() => {
    const seen = tiers.map(() => 0);
    const settled = tiers.map(() => 0);
    for (const item of shown) {
      const idx = settleIdx.get(item.tier);
      if (idx === undefined) continue;
      settled[idx] = (settled[idx] ?? 0) + 1;
      for (let i = 0; i <= idx; i++) seen[i] = (seen[i] ?? 0) + 1;
    }
    return { seen, settled };
  }, [settleIdx, shown, tiers]);

  const total = counts.settled.reduce((sum, n) => sum + n, 0);

  const sum = useMemo(() => {
    let cost = 0;
    let ms = 0;
    tiers.forEach((t, i) => {
      const n = (counts.seen[i] ?? 0) / Math.max(total, 1);
      cost += t.costPer1k * n;
      ms += t.latencyMs * n;
    });
    const base = tiers[baseIdx];
    let bCost = 0;
    let bMs = 0;
    if (base !== undefined) {
      bCost = base.costPer1k;
      bMs = base.latencyMs;
    }
    return { cost, ms, bCost, bMs };
  }, [baseIdx, counts.seen, tiers, total]);

  const newest = items[items.length - 1];
  const newestTier =
    newest !== undefined ? settleIdx.get(newest.tier) : undefined;

  function barPct(v: number, max: number): number {
    return max <= 0 || v <= 0 ? 0 : Math.max(2, Math.min(100, (v / max) * 100));
  }

  return (
    <div className={cn("ui-mcs", className)}>
      <style href="ui-mcs" precedence="default">
        {MC_CSS}
      </style>
      <div className="ui-mcs__root">
        <div className="ui-mcs__rows">
          {tiers.map((t, i) => {
            const color = mcColor(t, i);
            return (
              <div key={t.id} className="ui-mcs__row">
                <span className="ui-mcs__rlabel">
                  <McMark tier={t} color={color} size={12} />
                  <span className="ui-mcs__rname" title={t.subtitle}>
                    {t.name}
                  </span>
                </span>
                <span className="ui-mcs__squares" role="img" aria-label={words.tier(t.name, counts.seen[i] ?? 0, counts.settled[i] ?? 0)}>
                  {shown.map((item) => {
                    const idx = settleIdx.get(item.tier);
                    const passed = idx !== undefined && idx >= i;
                    return (
                      <span
                        key={item.id}
                        className={cn(
                          "ui-mcs__sq",
                          !passed && "ui-mcs__sq--empty",
                          passed && idx === i && "ui-mcs__sq--settle",
                        )}
                        style={
                          passed
                            ? { background: color, color }
                            : undefined
                        }
                        title={passed ? item.title ?? item.id : undefined}
                      />
                    );
                  })}
                </span>
              </div>
            );
          })}
        </div>

        {newest !== undefined && (
          <div className="ui-mcs__inputcard">
            <div className="ui-mcs__ichead">
              {newest.source !== undefined && (
                <span className="ui-mcs__icsource">
                  {newest.source.logo !== undefined && newest.source.logo}
                  {newest.source.name}
                </span>
              )}
              {newest.title !== undefined && (
                <span className="ui-mcs__ictitle">{newest.title}</span>
              )}
              <span className="ui-mcs__icid">{newest.id}</span>
            </div>
            <div className="ui-mcs__icbody">
              {newest.text !== undefined && (
                <p className="ui-mcs__ictext">{newest.text}</p>
              )}
              {newest.output !== undefined && newestTier !== undefined && (
                <span
                  className="ui-mcs__out"
                  style={{
                    borderColor: `color-mix(in srgb, ${mcColor(tiers[newestTier] ?? tiers[0] ?? tiers[0], newestTier)} 45%, transparent)`,
                  }}
                >
                  <span className="ui-mcs__outname">{newest.output.name}</span>
                  <span
                    className="ui-mcs__outval"
                    style={{
                      color: mcColor(
                        tiers[newestTier] ?? tiers[0] ?? tiers[0],
                        newestTier,
                      ),
                    }}
                  >
                    {newest.output.value}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}

        <div className="ui-mcs__case">
          <span className="ui-mcs__casetitle">
            {words.summary(total)}
          </span>
          <div className="ui-mcs__casegrid">
            <div className="ui-mcs__meter">
              <div className="ui-mcs__meterhead">
                <span className="ui-mcs__metername">{words.cost}</span>
              </div>
              <div className="ui-mcs__bar">
                <span className="ui-mcs__bartrack">
                  <span
                    className="ui-mcs__barfill"
                    style={{
                      width: `${barPct(sum.cost, Math.max(sum.cost, sum.bCost))}%`,
                      background: "var(--ui-mcs-primary)",
                    }}
                  />
                </span>
                <span className="ui-mcs__barlabel">
                  <span>{words.cascade}</span>
                  <span className="ui-mcs__barnum">{words.money(sum.cost)}</span>
                </span>
              </div>
              <div className="ui-mcs__bar">
                <span className="ui-mcs__bartrack">
                  <span
                    className="ui-mcs__barfill"
                    style={{
                      width: `${barPct(sum.bCost, Math.max(sum.cost, sum.bCost))}%`,
                      background: "var(--ui-mcs-muted)",
                    }}
                  />
                </span>
                <span className="ui-mcs__barlabel">
                  <span>
                    {words.alone(tiers[baseIdx]?.name ?? "")}
                  </span>
                  <span className="ui-mcs__barnum">{words.money(sum.bCost)}</span>
                </span>
              </div>
            </div>
            <div className="ui-mcs__meter">
              <div className="ui-mcs__meterhead">
                <span className="ui-mcs__metername">{words.answerTime}</span>
              </div>
              <div className="ui-mcs__bar">
                <span className="ui-mcs__bartrack">
                  <span
                    className="ui-mcs__barfill"
                    style={{
                      width: `${barPct(sum.ms, Math.max(sum.ms, sum.bMs))}%`,
                      background: "var(--ui-mcs-primary)",
                    }}
                  />
                </span>
                <span className="ui-mcs__barlabel">
                  <span>{words.cascade}</span>
                  <span className="ui-mcs__barnum">{words.time(sum.ms)}</span>
                </span>
              </div>
              <div className="ui-mcs__bar">
                <span className="ui-mcs__bartrack">
                  <span
                    className="ui-mcs__barfill"
                    style={{
                      width: `${barPct(sum.bMs, Math.max(sum.ms, sum.bMs))}%`,
                      background: "var(--ui-mcs-muted)",
                    }}
                  />
                </span>
                <span className="ui-mcs__barlabel">
                  <span>
                    {words.alone(tiers[baseIdx]?.name ?? "")}
                  </span>
                  <span className="ui-mcs__barnum">{words.time(sum.bMs)}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
