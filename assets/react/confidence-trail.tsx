"use client";

import type { CSSProperties, ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const LoaderCircle = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type BeliefSource = {
  id: string;
  title: string;
  domain?: string;
  icon?: ReactNode;
  href?: string;
  /** 0–100, how much it believed the answer is yes after this source. */
  belief?: number;
  note?: string;
};

export type BeliefAgent = { id: string; name: string; color?: string };

export type ConfidenceTrailProps = {
  sources: BeliefSource[];
  /** How many sources it will read in all. */
  expected?: number;
  prior?: number;
  labels?: Partial<ConfidenceTrailLabels>;
  agent?: BeliefAgent;
  question?: string;
  className?: string;
};

/** Every text the component writes itself. */
export type ConfidenceTrailLabels = {
  title: string;
  yes: string;
  no: string;
  even: string;
  reading: string;
  none: string;
};

const LABELS: ConfidenceTrailLabels = {
  title: "Belief trail",
  yes: "Yes",
  no: "No",
  even: "Undecided",
  reading: "Reading sources",
  none: "No verdict",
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

const BT_CSS = `
.ui-bt, .ui-bt * { box-sizing: border-box; }
:where(.ui-bt :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-bt {
  width: 100%;
  --ui-bt-surface: var(--jk-surface, #ffffff);
  --ui-bt-soft: var(--jk-fill, #f4f4f5);
  --ui-bt-border: var(--jk-line-strong, #e4e4e7);
  --ui-bt-ink: var(--jk-ink, #18181b);
  --ui-bt-muted: var(--jk-sub, #71717a);
  --ui-bt-green: var(--jk-green-text, #15803d);
  --ui-bt-red: var(--jk-red-text, #c81e1e);
  --ui-bt-green-fill: var(--jk-green, #0abe3a);
  --ui-bt-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-bt {
  --ui-bt-surface: var(--jk-surface, #18181b);
  --ui-bt-soft: var(--jk-fill, #27272a);
  --ui-bt-border: var(--jk-line-strong, #3f3f46);
  --ui-bt-ink: var(--jk-ink, #fafafa);
  --ui-bt-muted: var(--jk-sub, #a1a1aa);
  --ui-bt-green: var(--jk-green-text, #4ade80);
  --ui-bt-red: var(--jk-red-text, #f87171);
  --ui-bt-green-fill: var(--jk-green, #0abe3a);
  --ui-bt-red-fill: var(--jk-red, #f44712);
}
.ui-bt {
  color: var(--ui-bt-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-bt__card { border: 1px solid var(--ui-bt-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-bt-surface); padding: 12px 12px 8px; }
.ui-bt__head { display: flex; align-items: center; gap: 8px; }
.ui-bt__mark { display: grid; grid-template-columns: repeat(4, 5px); grid-auto-rows: 5px; gap: 1.5px; flex: none; }
.ui-bt__mark i { border-radius: 1px; background: var(--ui-bt-border); }
.ui-bt__mark .i--on { background: var(--ui-bt-agent, var(--ui-bt-green-fill)); }
.ui-bt__htext { min-width: 0; flex: 1; }
.ui-bt__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-bt__question { font-size: var(--jk-text-caption, 11px); color: var(--ui-bt-muted); margin-top: 1px; line-height: 1.4; }
.ui-bt__chart { margin-top: 12px; border: 1px solid var(--ui-bt-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-bt-soft); padding: 6px 8px; display: flex; gap: 6px; }
.ui-bt__ends { flex: none; max-width: 35%; display: flex; flex-direction: column; justify-content: space-between; font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-bt-muted); }
.ui-bt__line { flex: 1; min-width: 0; }
.ui-bt__rows { margin-top: 10px; display: grid; gap: 2px; }
.ui-bt__row { display: flex; align-items: center; gap: 7px; padding: 5px 8px; border-radius: var(--jk-radius, 10px); }
.ui-bt__row:hover { background: var(--ui-bt-soft); }
.ui-bt__sicon { width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-bt-border); background: var(--ui-bt-surface); display: grid; place-items: center; font-size: var(--jk-text-caption, 11px); flex: none; overflow: hidden; }
.ui-bt__sicon svg { width: 14px; height: 14px; }
.ui-bt__sinfo { min-width: 0; flex: 1; }
.ui-bt__stitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-bt__snote { font-size: var(--jk-text-caption, 11px); color: var(--ui-bt-muted); line-height: 1.4; }
.ui-bt .ui-bt__stitle-link { color: inherit; text-decoration: none; }
.ui-bt .ui-bt__stitle-link:hover { text-decoration: underline; }
.ui-bt__sval { font-size: var(--jk-text-caption, 11px); font-weight: 700; font-variant-numeric: tabular-nums; flex: none; }
.ui-bt__delta { font-size: var(--jk-text-caption, 11px); font-weight: 700; flex: none; font-variant-numeric: tabular-nums; }
.ui-bt__delta--up { color: var(--ui-bt-green); }
.ui-bt__delta--down { color: var(--ui-bt-red); }
.ui-bt__bar { height: 8px; border-radius: var(--jk-radius-pill, 999px); background: linear-gradient(90deg, var(--ui-bt-soft) 25%, var(--ui-bt-border) 50%, var(--ui-bt-soft) 75%); background-size: 200% 100%; animation: ui-bt-shimmer 1.4s linear infinite; width: 62%; }
.ui-bt__row--loading .ui-bt__sinfo { display: grid; gap: 4px; }
.ui-bt__row--loading .ui-bt__sicon { color: var(--ui-bt-muted); }
.ui-bt__row--loading .ui-bt__sicon svg { animation: ui-bt-pulse 1.4s ease-in-out infinite; }
@keyframes ui-bt-shimmer { to { background-position: -200% 0; } }
@keyframes ui-bt-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-bt__verdict { margin-top: 10px; border-top: 1px solid var(--ui-bt-border); padding-top: 10px; display: flex; align-items: center; gap: 8px; min-height: 34px; }
.ui-bt__vlabel { font-size: var(--jk-text-small, 12.5px); font-weight: 800; flex: none; }
.ui-bt__vtrack { flex: 1; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-bt-soft); border: 1px solid var(--ui-bt-border); overflow: hidden; }
.ui-bt__vfill { display: block; height: 100%; border-radius: var(--jk-radius-pill, 999px); transition: width 0.4s ease; }
.ui-bt__vpct { font-size: var(--jk-text-caption, 11px); font-weight: 800; font-variant-numeric: tabular-nums; flex: none; }
.ui-bt__vsub { font-size: var(--jk-text-caption, 11px); color: var(--ui-bt-muted); flex: none; }
.ui-bt__vpending { display: flex; align-items: center; gap: 8px; width: 100%; }
.ui-bt__vpending .ui-bt__vtrack { border-style: dashed; }
@media (prefers-reduced-motion: reduce) {
  .ui-bt * { animation: none !important; transition: none !important; }
}
`;

export function ConfidenceTrail({
  sources,
  expected,
  prior = 50,
  labels,
  agent,
  question,
  className,
}: ConfidenceTrailProps) {
  const words = { ...LABELS, ...labels };
  const a: BeliefAgent = agent ?? { id: "researcher", name: "" };
  const cells = markCells(a.id);

  const pending = Math.max(0, (expected ?? sources.length) - sources.length);
  const clamp = (b: number) => Math.min(100, Math.max(0, b));
  const read = sources.filter((s) => s.belief !== undefined);
  const done = sources.length > 0 && pending === 0;
  const verdict = done && read.length > 0 ? clamp(read[read.length - 1].belief ?? 50) : null;
  const sure = verdict === null ? 0 : Math.round(Math.max(verdict, 100 - verdict));
  const tone = verdict === null || verdict === 50 ? "var(--ui-bt-muted)" : verdict > 50 ? "var(--ui-bt-green-fill)" : "var(--ui-bt-red-fill)";

  let lastB = prior;
  const rowsData = sources.map((s) => {
    const prev = lastB;
    if (s.belief !== undefined) lastB = s.belief;
    return { s, prev };
  });

  const H = 76;
  const PADY = 10;
  const pts: { b: number; last: boolean }[] = [
    { b: prior, last: false },
    ...read.map((s, i) => ({ b: s.belief as number, last: i === read.length - 1 })),
  ];
  const px = (i: number) => (pts.length === 1 ? "50%" : `${(2 + (i * 96) / (pts.length - 1)).toFixed(2)}%`);
  const py = (b: number) => PADY + (1 - clamp(b) / 100) * (H - PADY * 2);

  return (
    <div className={cn("ui-bt", className)}>
      <style href="ui-bt" precedence="default">{BT_CSS}</style>
      <div className="ui-bt__card">
        <div className="ui-bt__head">
          <span
            className="ui-bt__mark"
            style={{ "--ui-bt-agent": a.color } as CSSProperties}
            title={a.name}
            aria-hidden
          >
            {cells.map((c, i) => (
              <i key={i} className={cn("i", c === 1 && "i--on")} />
            ))}
          </span>
          <div className="ui-bt__htext">
            <div className="ui-bt__title">{words.title}</div>
            {question && <div className="ui-bt__question">{question}</div>}
          </div>
        </div>
        <div className="ui-bt__chart">
          <div className="ui-bt__ends">
            <span>{words.yes}</span>
            <span>{words.no}</span>
          </div>
          <svg className="ui-bt__line" width="100%" height={H} role="img" aria-label={[words.title, question ?? a.name].filter(Boolean).join(": ")}>
            <line x1="2%" x2="98%" y1={py(50)} y2={py(50)} stroke="var(--ui-bt-border)" strokeDasharray="3 3" />
            {pts.slice(1).map((p, i) => (
              <line key={i} x1={px(i)} y1={py(pts[i].b)} x2={px(i + 1)} y2={py(p.b)} stroke="var(--ui-bt-muted)" strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />
            ))}
            {pts.map((p, i) => (
              <circle
                key={i}
                cx={px(i)}
                cy={py(p.b)}
                r={p.last ? 3.5 : 2.5}
                fill={p.last ? (p.b >= 50 ? "var(--ui-bt-green)" : "var(--ui-bt-red)") : "var(--ui-bt-surface)"}
                stroke="var(--ui-bt-muted)"
                strokeWidth={1}
              />
            ))}
          </svg>
        </div>
        <div className="ui-bt__rows">
          {rowsData.map(({ s, prev }) => {
            const delta = s.belief !== undefined ? Math.round(s.belief - prev) : null;
            const tip = [s.domain, s.note].filter(Boolean).join(" · ");
            return (
              <div key={s.id} className="ui-bt__row">
                <span className="ui-bt__sicon">
                  {s.icon ?? (s.domain ? s.domain[0].toUpperCase() : "◆")}
                </span>
                <div className="ui-bt__sinfo">
                  <div className="ui-bt__stitle">
                    {s.href ? (
                      <a className="ui-bt__stitle-link" href={s.href}>{s.title}</a>
                    ) : (
                      s.title
                    )}
                  </div>
                  {tip && <div className="ui-bt__snote">{tip}</div>}
                </div>
                {delta !== null && delta !== 0 && (
                  <span className={cn("ui-bt__delta", delta > 0 ? "ui-bt__delta--up" : "ui-bt__delta--down")}>
                    {delta > 0 ? "+" : ""}{delta}
                  </span>
                )}
                {s.belief !== undefined && <span className="ui-bt__sval">{Math.round(s.belief)}</span>}
              </div>
            );
          })}
          {Array.from({ length: pending }, (_, i) => (
            <div key={`p-${i}`} className="ui-bt__row ui-bt__row--loading" aria-hidden>
              <span className="ui-bt__sicon">
                <LoaderCircle />
              </span>
              <div className="ui-bt__sinfo">
                <span className="ui-bt__bar" />
              </div>
            </div>
          ))}
        </div>
        <div className="ui-bt__verdict">
          {verdict !== null ? (
            <>
              <span className="ui-bt__vlabel">{verdict === 50 ? words.even : verdict > 50 ? words.yes : words.no}</span>
              <span className="ui-bt__vtrack">
                <span
                  className="ui-bt__vfill"
                  style={{
                    width: `${sure}%`,
                    background: tone,
                  }}
                />
              </span>
              <span className="ui-bt__vpct">{sure}%</span>
              {a.name && <span className="ui-bt__vsub">{a.name}</span>}
            </>
          ) : (
            <span className="ui-bt__vpending">
              <span className="ui-bt__vlabel" style={{ color: "var(--ui-bt-muted)" }}>…</span>
              <span className="ui-bt__vtrack" />
              <span className="ui-bt__vsub">{done ? words.none : words.reading}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
