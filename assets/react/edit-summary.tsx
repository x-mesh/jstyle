"use client";

import { type ReactNode } from "react";

/*
 * Change Summary – what moved since last time, one metric per row, in a gray tray with a white card, in a single self-contained file.
 * The styles are injected below, so no extra files are needed.
 *
 * Adapted from affectUI (https://www.affectui.com). MIT License, Copyright (c) affectUI.
 */

export type MetricChange = {
  label: string;
  /** What happened, in words, e.g. "Up 6.1% to 18.2K" */
  change: string;
  /** Whether the change is good or bad; sets the colour only */
  tone?: "good" | "bad" | "neutral";
  /** Which way the number went. Without it a dash is shown. */
  direction?: "up" | "down";
};

export type EditSummaryProps = {
  title?: string;
  /** Small text on the right of the heading, e.g. "This week" */
  period?: string;
  icon?: ReactNode;
  changes: MetricChange[];
  labels?: Partial<EditSummaryLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type EditSummaryLabels = {
  good: string;
  bad: string;
  empty: string;
};

const LABELS: EditSummaryLabels = {
  good: "Better",
  bad: "Worse",
  empty: "Nothing changed",
};

export function EditSummary({
  title = "What's changed",
  period,
  icon,
  changes,
  labels,
  className,
}: EditSummaryProps) {
  const words = { ...LABELS, ...labels };
  return (
    <>
      <style href="ui-cs" precedence="default">
        {CS_CSS}
      </style>
      <section className={["ui-cs", className].filter(Boolean).join(" ")} aria-label={title}>
        <header className="ui-cs__head">
          <span className="ui-cs__title">
            <span className="ui-cs__icon">{icon ?? <ChangesIcon />}</span>
            <span className="ui-cs__title-text" dir="auto" title={title}>
              {title}
            </span>
          </span>
          {period && (
            <span className="ui-cs__period" dir="auto" title={period}>
              {period}
            </span>
          )}
        </header>
        {changes.length === 0 ? (
          <p className="ui-cs__empty">{words.empty}</p>
        ) : (
        <dl className="ui-cs__card">
          {changes.map((c, i) => {
            // Anything but good or bad reads as neutral, so the mark always has its tint
            const tone = c.tone === "good" || c.tone === "bad" ? c.tone : "neutral";
            return (
              // The stagger stops after twelve rows, so a long list is all there at once
              <div key={`${i}-${c.label}`} className="ui-cs__row" style={{ animationDelay: `${120 + Math.min(i, 12) * 70}ms` }}>
                <dt className="ui-cs__label" dir="auto" title={c.label}>
                  {c.label}
                </dt>
                <dd className="ui-cs__change">
                  <span className="ui-cs__trend" data-tone={tone} aria-hidden="true">
                    {c.direction === undefined ? <DashIcon /> : <ArrowIcon down={c.direction === "down"} />}
                  </span>
                  {tone !== "neutral" && <span className="ui-cs__sr">{words[tone]}: </span>}
                  <span className="ui-cs__text" dir="auto" title={c.change}>
                    {c.change}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
        )}
      </section>
    </>
  );
}

/* ---------- Icons ---------- */

const ChangesIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M2.5 4h4M2.5 8h8M6.5 12h7M9.5 4h1" />
  </svg>
);

const ArrowIcon = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {down ? <path d="M6 2.5v7M3 6.5l3 3 3-3" /> : <path d="M6 9.5v-7M3 5.5l3-3 3 3" />}
  </svg>
);

const DashIcon = () => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M3 6h6" />
  </svg>
);

/* ---------- Styles ---------- */

const CS_CSS = `
.ui-cs, .ui-cs * { box-sizing: border-box; }
:where(.ui-cs :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cs {
  --ui-cs-surface: var(--jk-surface, #ffffff);
  --ui-cs-soft: var(--jk-fill, #f4f4f5);
  --ui-cs-border: var(--jk-line-strong, #e4e4e7);
  --ui-cs-ink: var(--jk-ink, #18181b);
  --ui-cs-muted: var(--jk-sub, #71717a);
  --ui-cs-blue: var(--jk-blue, #2563eb);
  --ui-cs-green: var(--jk-green-text, #15803d);
  --ui-cs-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-cs-red: var(--jk-red-text, #c81e1e);
  --ui-cs-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cs {
  --ui-cs-surface: var(--jk-surface, #18181b);
  --ui-cs-soft: var(--jk-fill, #27272a);
  --ui-cs-border: var(--jk-line-strong, #3f3f46);
  --ui-cs-ink: var(--jk-ink, #fafafa);
  --ui-cs-muted: var(--jk-sub, #a1a1aa);
  --ui-cs-blue: var(--jk-blue, #60a5fa);
  --ui-cs-green: var(--jk-green-text, #4ade80);
  --ui-cs-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-cs-red: var(--jk-red-text, #f87171);
  --ui-cs-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-cs {
  box-sizing: border-box;
  width: 100%;
  max-width: 480px;
  container-type: inline-size;
  /* Like the Chat Composer: a gray tray with the heading, the white card sits on top of it */
  background: var(--ui-cs-soft);
  /* The gray tray frames the white card on every side */
  padding: 4px;
  border-radius: var(--jk-radius-xl, 16px);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-cs-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-cs *, .ui-cs *::before, .ui-cs *::after { box-sizing: border-box; }

.ui-cs__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 14px 7px;
  font-size: var(--jk-text-ui, 13.5px);
  line-height: 18px;
}
.ui-cs__title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-weight: 700;
  color: var(--ui-cs-blue); font-size: var(--jk-text-ui, 13.5px); }
.ui-cs__icon { display: grid; place-items: center; flex: none; width: 16px; height: 16px; overflow: hidden; }
/* A custom icon – an image too – fits the 16px tile */
.ui-cs__icon > :is(img, svg) { display: block; width: 16px; height: 16px; object-fit: contain; }
.ui-cs__title-text { min-width: 0; overflow-wrap: anywhere; }
/* The period shortens before it squeezes the title */
.ui-cs__period { flex: 0 1 auto; min-width: 0; max-width: 50%; overflow: hidden; font-size: var(--jk-text-small, 12.5px); white-space: nowrap; text-overflow: ellipsis; color: var(--ui-cs-muted); }

.ui-cs__card {
  margin: 0;
  overflow: hidden;
  background: var(--ui-cs-surface);
  border: 1px solid var(--ui-cs-border);
  border-radius: var(--jk-radius-l, 12px);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.06);
}
.ui-cs__row {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  align-items: center;
  gap: 12px;
  min-height: 42px;
  padding: 0 14px;
  animation: ui-cs-in 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: background-color 140ms ease;
}
.ui-cs__row + .ui-cs__row { border-top: 1px solid var(--ui-cs-border); }
.ui-cs__row:hover { background: color-mix(in srgb, var(--ui-cs-soft) 60%, transparent); }
.ui-cs__label {
  overflow: hidden;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow-wrap: anywhere;
  text-align: start;
}
.ui-cs__change {
  display: flex;
  position: relative;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin: 0;
  font-size: var(--jk-text-ui, 13.5px);
  line-height: 18px;
  color: var(--ui-cs-muted);
}
/* The change keeps its numbers: it wraps up to three lines instead of being cut off */
.ui-cs__text { display: -webkit-box; overflow: hidden; white-space: pre-line; overflow-wrap: anywhere; text-align: start; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
/* Narrow: each metric stacks above its change, so the text wraps instead of being cut off */
@container (max-width: 400px) {
  .ui-cs__row { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 7px 12px; }
  .ui-cs__label { white-space: normal; }
  .ui-cs__change { align-items: flex-start; }
}
.ui-cs__empty { margin: 0; padding: 10px 14px; font-size: var(--jk-text-small, 12.5px); color: var(--ui-cs-muted); }
.ui-cs__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-cs__trend {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: var(--jk-radius-xs, 6px);
}
.ui-cs__trend[data-tone="good"] { background: var(--ui-cs-green-tint); color: var(--ui-cs-green); }
.ui-cs__trend[data-tone="bad"] { background: var(--ui-cs-red-tint); color: var(--ui-cs-red); }
.ui-cs__trend[data-tone="neutral"] { background: var(--ui-cs-soft); color: var(--ui-cs-muted); }

@keyframes ui-cs-in {
  from { opacity: 0; transform: translateY(4px); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-cs__row { animation: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
`;
