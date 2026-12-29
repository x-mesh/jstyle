"use client";

import { useEffect, useState } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type BlockedAgent = { id: string; name: string; color?: string };

export type BlockedSpan = {
  id: string;
  agent: string;
  kind: "work" | "wait";
  title: string;
  start: Date | number | string;
  end?: Date | number | string;
  ask?: string;
};

export type WaitingForYouProps = {
  agents: BlockedAgent[];
  spans: BlockedSpan[];
  onResolve?: (span: BlockedSpan) => void;
  now?: Date | number;
  from?: Date | number;
  to?: Date | number;
  title?: string;
  labels?: Partial<WaitingForYouLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type WaitingForYouLabels = {
  title: string;
  waiting: (n: number) => string;
  time: (at: number) => string;
  since: (from: string, now: string) => string;
  between: (from: string, to: string) => string;
  resolve: string;
  close: string;
};

const LABELS: WaitingForYouLabels = {
  title: "Blocked on you",
  waiting: (n) => `${n} waiting on you`,
  time: (at) => {
    const d = new Date(at);
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  },
  since: (from, now) => `${from} – waiting · now ${now}`,
  between: (from, to) => `${from} – ${to}`,
  resolve: "Resolve",
  close: "Close",
};

const BOY_PALETTE = ["#2563eb", "#7c3aed", "#0f766e", "#c2410c", "#475569", "#15803d"];

function toMs(v: Date | number | string | undefined): number | undefined {
  if (v === undefined) return undefined;
  return v instanceof Date ? v.getTime() : typeof v === "number" ? v : new Date(v).getTime();
}

const BOY_CSS = `
.ui-boy, .ui-boy * { box-sizing: border-box; }
:where(.ui-boy :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-boy {
  width: 100%;
  --ui-boy-surface: var(--jk-surface, #ffffff);
  --ui-boy-soft: var(--jk-fill, #f4f4f5);
  --ui-boy-border: var(--jk-line-strong, #e4e4e7);
  --ui-boy-ink: var(--jk-ink, #18181b);
  --ui-boy-muted: var(--jk-sub, #71717a);
  --ui-boy-primary: var(--jk-primary, #18181b);
  --ui-boy-on-primary: var(--jk-on-primary, #ffffff);
  --ui-boy-on-wait: var(--jk-base, #111111);
  --ui-boy-wait-ink: var(--jk-warm-text, #8a5a00);
  --ui-boy-wait-soft: var(--jk-warm-tint, #fff3d6);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-boy {
  --ui-boy-surface: var(--jk-surface, #18181b);
  --ui-boy-soft: var(--jk-fill, #27272a);
  --ui-boy-border: var(--jk-line-strong, #3f3f46);
  --ui-boy-ink: var(--jk-ink, #fafafa);
  --ui-boy-muted: var(--jk-sub, #a1a1aa);
  --ui-boy-primary: var(--jk-primary, #fafafa);
  --ui-boy-on-primary: var(--jk-on-primary, #18181b);
  --ui-boy-on-wait: var(--jk-base, #111111);
  --ui-boy-wait-ink: var(--jk-warm-text, #d6a25b);
  --ui-boy-wait-soft: var(--jk-warm-tint, #332a12);
}
.ui-boy {
  --ui-boy-wait: var(--jk-yellow, #f9b000);
  color: var(--ui-boy-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
}
.ui-boy__card { border: 1px solid var(--ui-boy-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-boy-surface); padding: 12px 12px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.ui-boy__head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.ui-boy__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; flex: 1; }
.ui-boy__chip { font-size: var(--jk-text-caption, 11px); font-weight: 700; padding: 2px 7px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-boy-wait-soft); color: var(--ui-boy-wait-ink); border: 0; }
.ui-boy__lanes { display: grid; gap: 5px; }
.ui-boy__lane { display: grid; grid-template-columns: 110px 1fr; gap: 8px; align-items: center; }
.ui-boy__lname { font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-boy-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-boy__track { position: relative; height: 26px; border-radius: var(--jk-radius-s, 8px); background: var(--ui-boy-soft); overflow: hidden; }
.ui-boy .ui-boy__span { position: absolute; top: 3px; bottom: 3px; border-radius: var(--jk-radius-xs, 6px); display: block; container-type: inline-size; padding: 0 0; font-size: var(--jk-text-caption, 11px); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: default; border: 1px solid transparent; line-height: 19px; text-align: left; }
.ui-boy__stext { display: block; padding: 0 6px; overflow: hidden; text-overflow: ellipsis; }
@container (max-width: 40px) { .ui-boy__stext { padding: 0 3px; } }
@container (max-width: 22px) { .ui-boy__stext { opacity: 0; } }
.ui-boy .ui-boy__span--work { color: var(--ui-boy-ink); background: color-mix(in srgb, var(--tone) 18%, var(--ui-boy-surface)); border: 1px solid color-mix(in srgb, var(--tone) 42%, var(--ui-boy-surface)); }
.ui-boy .ui-boy__span--wait { background: var(--ui-boy-wait); color: var(--ui-boy-on-wait); cursor: pointer; }
.ui-boy .ui-boy__span--wait:hover { filter: brightness(1.08); }
.ui-boy .ui-boy__span--live { animation: ui-boy-grow 1.6s ease-in-out infinite; }
.ui-boy .ui-boy__span--open { outline: 2px solid var(--ui-boy-wait); outline-offset: -2px; }
.ui-boy__nowline { position: absolute; top: 0; bottom: 0; width: 1.5px; background: var(--ui-boy-ink); opacity: 0.55; pointer-events: none; z-index: 2; }
@keyframes ui-boy-grow { 0%, 100% { opacity: 1; } 50% { opacity: 0.75; } }
.ui-boy__axis { position: relative; height: 16px; margin-top: 6px; margin-left: 120px; }
.ui-boy__tick { position: absolute; top: 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-boy-muted); transform: translateX(-50%); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-boy__detail { margin-top: 12px; border: 1px solid var(--ui-boy-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-boy-soft); padding: 8px 10px; display: grid; gap: 6px; }
.ui-boy__dhead { display: flex; align-items: center; gap: 6px; }
.ui-boy__dicon { width: 22px; height: 22px; border-radius: var(--jk-radius-xs, 6px); display: grid; place-items: center; flex: none; background: var(--ui-boy-wait); color: var(--ui-boy-on-wait); }
.ui-boy__dicon svg { width: 13px; height: 13px; }
.ui-boy__dtitle { font-size: var(--jk-text-small, 12.5px); font-weight: 700; flex: 1; min-width: 0; }
.ui-boy__dagent { font-size: var(--jk-text-caption, 11px); color: var(--ui-boy-muted); flex: none; }
.ui-boy__dask { font-size: var(--jk-text-caption, 11px); line-height: 1.5; }
.ui-boy__dmeta { font-size: var(--jk-text-caption, 11px); color: var(--ui-boy-muted); font-variant-numeric: tabular-nums; }
.ui-boy__dbtns { display: flex; gap: 5px; }
.ui-boy .ui-boy__dbtn { font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 10px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-boy-border); background: var(--ui-boy-surface); cursor: pointer; }
.ui-boy .ui-boy__dbtn:hover { border-color: var(--ui-boy-muted); }
.ui-boy .ui-boy__dbtn--primary { background: var(--ui-boy-primary); border-color: transparent; color: var(--ui-boy-on-primary); }
.ui-boy .ui-boy__dbtn--primary:hover { filter: brightness(1.08); }
@media (prefers-reduced-motion: reduce) {
  .ui-boy * { animation: none !important; transition: none !important; }
}
`;

export function WaitingForYou({
  agents,
  spans,
  onResolve,
  now,
  from,
  to,
  title,
  labels,
  className,
}: WaitingForYouProps) {
  const words = { ...LABELS, ...labels };
  const [openId, setOpenId] = useState<string | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const live = now === undefined && spans.some((s) => s.end === undefined);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setClock(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [live]);
  const nowMs = toMs(now) ?? Math.max(clock, ...spans.map((s) => toMs(s.start) ?? 0));

  const starts = spans.map((s) => toMs(s.start) ?? 0);
  const minStart = starts.length ? Math.min(...starts) : nowMs;
  const fromMs = toMs(from) ?? minStart;
  const toMs0 = toMs(to) ?? nowMs + Math.max(10 * 60000, (nowMs - fromMs) * 0.08 + 5 * 60000);
  const span0 = Math.max(1, toMs0 - fromMs);

  const fmt = words.time;

  const pct = (t: number) => Math.min(100, Math.max(0, ((t - fromMs) / span0) * 100));

  const stepMin = [5, 10, 15, 30, 60, 120, 240].find((m) => span0 / (m * 60000) <= 4) ?? 480;
  const ticks: number[] = [];
  for (
    let t = Math.ceil(fromMs / (stepMin * 60000)) * stepMin * 60000;
    t <= toMs0;
    t += stepMin * 60000
  ) {
    ticks.push(t);
  }

  const openSpans = spans.filter((s) => s.kind === "wait" && s.end === undefined);
  const opened = spans.find((s) => s.kind === "wait" && s.id === openId) ?? null;

  return (
    <div className={cn("ui-boy", className)}>
      <style href="ui-boy" precedence="default">
        {BOY_CSS}
      </style>
      <div className="ui-boy__card">
        <div className="ui-boy__head">
          <span className="ui-boy__title">{title ?? words.title}</span>
          {openSpans.length > 0 && (
            <span className="ui-boy__chip">
              {words.waiting(openSpans.length)}
            </span>
          )}
        </div>
        <div className="ui-boy__lanes">
          {agents.map((a, i) => {
            const color = a.color ?? BOY_PALETTE[i % BOY_PALETTE.length];
            const laneSpans = spans
              .filter((s) => s.agent === a.id)
              .sort((x, y) => (toMs(x.start) ?? 0) - (toMs(y.start) ?? 0));
            return (
              <div key={a.id} className="ui-boy__lane">
                <span className="ui-boy__lname" title={a.name}>{a.name}</span>
                <div className="ui-boy__track">
                  {laneSpans.map((s) => {
                    const st = toMs(s.start) ?? fromMs;
                    const en = s.end !== undefined ? (toMs(s.end) ?? nowMs) : nowMs;
                    if (en < fromMs || st > toMs0) return null;
                    const left = pct(st);
                    const width = Math.max(0.4, pct(en) - left);
                    if (s.kind === "work") {
                      return (
                        <span
                          key={s.id}
                          className="ui-boy__span ui-boy__span--work"
                          title={s.title}
                          style={{ left: `${left}%`, width: `${width}%`, ["--tone" as string]: color }}
                        >
                          <span className="ui-boy__stext">{s.title}</span>
                        </span>
                      );
                    }
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={cn(
                          "ui-boy__span ui-boy__span--wait",
                          s.end === undefined && "ui-boy__span--live",
                          openId === s.id && "ui-boy__span--open",
                        )}
                        title={s.title}
                        aria-expanded={openId === s.id}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        onClick={() => setOpenId(openId === s.id ? null : s.id)}
                      >
                        <span className="ui-boy__stext">{s.title}</span>
                      </button>
                    );
                  })}
                  <span className="ui-boy__nowline" style={{ left: `${pct(nowMs)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="ui-boy__axis" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="ui-boy__tick" style={{ left: `${pct(t)}%` }}>
              {fmt(t)}
            </span>
          ))}
        </div>
        {opened && (
          <div className="ui-boy__detail">
            <div className="ui-boy__dhead">
              <span className="ui-boy__dicon">◆</span>
              <span className="ui-boy__dtitle">{opened.title}</span>
              <span className="ui-boy__dagent">
                {agents.find((a) => a.id === opened.agent)?.name ?? opened.agent}
              </span>
            </div>
            {opened.ask && <div className="ui-boy__dask">{opened.ask}</div>}
            <div className="ui-boy__dmeta">
              {opened.end !== undefined
                ? words.between(fmt(toMs(opened.start) ?? fromMs), fmt(toMs(opened.end) ?? nowMs))
                : words.since(fmt(toMs(opened.start) ?? fromMs), fmt(nowMs))}
            </div>
            <div className="ui-boy__dbtns">
              {onResolve && opened.end === undefined && (
                <button
                  type="button"
                  className="ui-boy__dbtn ui-boy__dbtn--primary"
                  onClick={() => {
                    onResolve(opened);
                    setOpenId(null);
                  }}
                >
                  {words.resolve}
                </button>
              )}
              <button type="button" className="ui-boy__dbtn" onClick={() => setOpenId(null)}>
                {words.close}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
