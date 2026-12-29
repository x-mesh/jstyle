"use client";

import { useState } from "react";

/*
 * Decision Inbox – open decisions with two quick actions each, in a gray tray with a white card, in a single self-contained file.
 * Answering a decision confirms it briefly, then folds it away and the count goes down.
 * The styles are injected below, so no extra files are needed.
 *
 * Adapted from affectUI (https://www.affectui.com). MIT License, Copyright (c) affectUI.
 */

export type Decision = {
  id: string;
  title: string;
  /** Short context under the title */
  detail?: string;
  /** Main answer, shown as the dark button */
  primary: string;
  /** Other answer, shown as the light button */
  secondary: string;
  /** Starts folded to one muted line – click to open */
  collapsed?: boolean;
};

export type QuickDecisionsProps = {
  decisions: Decision[];
  /** Called with the decision and the chosen answer */
  onDecide?: (decision: Decision, answer: "primary" | "secondary") => void;
  labels?: Partial<QuickDecisionsLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type QuickDecisionsLabels = {
  needYou: (n: number) => string;
  clear: string;
  empty: string;
};

const LABELS: QuickDecisionsLabels = {
  needYou: (n) => `${n.toLocaleString("en")} ${n === 1 ? "needs" : "need"} your input`,
  clear: "All caught up",
  empty: "Nothing is waiting for you. New decisions show up here.",
};

type State = { open: boolean; answered?: string; gone?: boolean };

export function QuickDecisions({ decisions, onDecide, labels, className }: QuickDecisionsProps) {
  const text = { ...LABELS, ...labels };
  const [state, setState] = useState<Record<string, State>>(() =>
    Object.fromEntries(decisions.map((d) => [d.id, { open: !d.collapsed }])),
  );
  // Decisions can arrive after the first render, so their state starts here
  const start = (id: string): State => ({ open: !decisions.find((d) => d.id === id)?.collapsed });
  const patch = (id: string, next: Partial<State>) => setState((s) => ({ ...s, [id]: { ...(s[id] ?? start(id)), ...next } }));

  const open = decisions.filter((d) => !state[d.id]?.answered).length;

  const decide = (d: Decision, answer: "primary" | "secondary") => {
    patch(d.id, { answered: answer === "primary" ? d.primary : d.secondary });
    onDecide?.(d, answer);
    // Show the confirmation for a moment, then fold the row away and open the next folded one
    window.setTimeout(() => {
      setState((s) => {
        const next = { ...s, [d.id]: { ...(s[d.id] ?? start(d.id)), gone: true } };
        const folded = decisions.find((x) => x.id !== d.id && !(next[x.id] ?? start(x.id)).open && !next[x.id]?.answered);
        if (folded) next[folded.id] = { ...next[folded.id], open: true };
        return next;
      });
    }, 1100);
  };

  return (
    <>
      <style href="ui-di" precedence="default">
        {CSS}
      </style>
      <section className={["ui-di", className].filter(Boolean).join(" ")} data-clear={open === 0 || undefined}>
        <header className="ui-di__head" aria-live="polite">
          {open > 0 ? (
            <>
              <AlertIcon />
              <span>{text.needYou(open)}</span>
            </>
          ) : (
            <>
              <DoneIcon />
              <span>{text.clear}</span>
            </>
          )}
        </header>

        <div className="ui-di__card">
          {decisions.map((d) => {
            const s = state[d.id] ?? start(d.id);
            return (
              <div key={d.id} className="ui-di__row" data-gone={s.gone || undefined} inert={s.gone}>
                <div className="ui-di__row-inner">
                  <div className="ui-di__item" data-open={s.open || undefined} data-answered={s.answered ? true : undefined}>
                    {s.open ? (
                      <p className="ui-di__title" dir="auto">
                        {d.title}
                      </p>
                    ) : (
                      <button type="button" className="ui-di__title ui-di__title--folded" dir="auto" title={d.title} onClick={() => patch(d.id, { open: true })}>
                        {d.title}
                      </button>
                    )}
                    <div className="ui-di__body" data-open={s.open || undefined}>
                      <div className="ui-di__body-inner">
                        {d.detail && (
                          <p className="ui-di__detail" dir="auto">
                            {d.detail}
                          </p>
                        )}
                        <div className="ui-di__actions">
                          {s.answered ? (
                            <span className="ui-di__done" role="status">
                              <DoneIcon />
                              <span dir="auto">{s.answered}</span>
                            </span>
                          ) : (
                            <>
                              <button type="button" className="ui-di__btn ui-di__btn--primary" dir="auto" onClick={() => decide(d, "primary")}>
                                {d.primary}
                              </button>
                              <button type="button" className="ui-di__btn" dir="auto" onClick={() => decide(d, "secondary")}>
                                {d.secondary}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <p className="ui-di__empty">{text.empty}</p>
        </div>
      </section>
    </>
  );
}

/* ---------- Icons ---------- */

const AlertIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M6.7 2.3a1.5 1.5 0 0 1 2.6 0l5.4 9.4A1.5 1.5 0 0 1 13.4 14H2.6a1.5 1.5 0 0 1-1.3-2.3Z" fill="currentColor" />
    <path d="M8 5.6v3.6" stroke="var(--ui-di-surface)" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="11.4" r="0.85" fill="var(--ui-di-surface)" />
  </svg>
);

const DoneIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <circle cx="8" cy="8" r="7" fill="currentColor" />
    <path d="m5 8.2 2 2 4-4.2" fill="none" stroke="var(--ui-di-surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Styles ---------- */

const CSS = `
.ui-di, .ui-di * { box-sizing: border-box; }
:where(.ui-di :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-di {
  --ui-di-surface: var(--jk-surface, #ffffff);
  --ui-di-soft: var(--jk-fill, #f4f4f5);
  --ui-di-border: var(--jk-line-strong, #e4e4e7);
  --ui-di-ink: var(--jk-ink, #18181b);
  --ui-di-muted: var(--jk-sub, #71717a);
  --ui-di-focus: var(--jk-focus, #2563eb);
  --ui-di-primary: var(--jk-primary, #18181b);
  --ui-di-on-primary: var(--jk-on-primary, #ffffff);
  --ui-di-green: var(--jk-green-text, #15803d);
  --ui-di-amber: var(--jk-warm-text, #b45309);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-di {
  --ui-di-surface: var(--jk-surface, #18181b);
  --ui-di-soft: var(--jk-fill, #27272a);
  --ui-di-border: var(--jk-line-strong, #3f3f46);
  --ui-di-ink: var(--jk-ink, #fafafa);
  --ui-di-muted: var(--jk-sub, #a1a1aa);
  --ui-di-focus: var(--jk-focus, #60a5fa);
  --ui-di-primary: var(--jk-primary, #fafafa);
  --ui-di-on-primary: var(--jk-on-primary, #18181b);
  --ui-di-green: var(--jk-green-text, #4ade80);
  --ui-di-amber: var(--jk-warm-text, #fbbf24);
}
.ui-di {
  --ui-di-ease: cubic-bezier(0.22, 1, 0.36, 1);
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  background: var(--ui-di-soft);
  /* The gray tray frames the white card on every side */
  padding: 4px;
  border-radius: var(--jk-radius-xl, 16px);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-di-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-di *, .ui-di *::before, .ui-di *::after { box-sizing: border-box; }
.ui-di button { margin: 0; font: inherit; cursor: pointer; }
.ui-di button:focus-visible { outline: 2px solid var(--ui-di-focus); outline-offset: 2px; }

.ui-di__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px 7px;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 500;
  line-height: 18px;
  color: var(--ui-di-amber);
  transition: color 300ms ease;
}
.ui-di[data-clear] .ui-di__head { color: var(--ui-di-green); }

.ui-di__card {
  overflow: hidden;
  background: var(--ui-di-surface);
  border: 1px solid var(--ui-di-border);
  border-radius: var(--jk-radius, 10px);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

/* Rows fold away with a height transition once answered */
.ui-di__row {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 460ms var(--ui-di-ease), opacity 300ms ease;
}
.ui-di__row[data-gone] { grid-template-rows: 0fr; opacity: 0; }
.ui-di__row-inner { min-height: 0; overflow: hidden; }
.ui-di__row + .ui-di__row .ui-di__item { border-top: 1px solid var(--ui-di-border); }
.ui-di__row[data-gone] + .ui-di__row .ui-di__item { border-top-color: transparent; }

.ui-di__item { padding: 12px 14px 10px; }
.ui-di__item:not([data-open]) { padding-bottom: 16px; }
.ui-di .ui-di__title {
  display: block;
  width: 100%;
  margin: 0;
  padding: 0 0;
  border: 0;
  background: none;
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 500;
  line-height: 18px;
  text-align: start;
  color: var(--ui-di-ink);
  overflow-wrap: anywhere;
}
.ui-di .ui-di__title--folded {
  /* Still one line however long the title – it opens in full on click */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--ui-di-muted);
  transition: color 160ms ease;
}
.ui-di .ui-di__title--folded:hover { color: var(--ui-di-muted); }

.ui-di__body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 420ms var(--ui-di-ease);
}
.ui-di__body[data-open] { grid-template-rows: 1fr; }
/* Room around the buttons so the clipping for the fold never cuts their ring and shadow */
.ui-di__body-inner {
  min-height: 0;
  overflow: hidden;
  margin: 0 -4px -4px;
  padding: 0 4px 4px;
}
.ui-di__detail {
  margin: 4px 0 0;
  font-size: var(--jk-text-small, 12.5px);
  line-height: 18px;
  color: var(--ui-di-muted);
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.ui-di__actions {
  display: flex;
  align-items: center;
  /* Long or translated answers go on a second line instead of out of the card */
  flex-wrap: wrap;
  gap: 6px;
  min-height: 26px;
  margin-top: 12px;
}

.ui-di .ui-di__btn {
  max-width: 100%;
  min-height: 26px;
  padding: 4px 10px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-di-surface);
  box-shadow: inset 0 0 0 1px var(--ui-di-border);
  font-size: var(--jk-text-small, 12.5px) !important;
  font-weight: 500;
  line-height: 18px;
  color: var(--ui-di-ink);
  overflow-wrap: anywhere;
  transition: background-color 160ms ease, transform 160ms ease;
}
.ui-di .ui-di__btn:hover { background: var(--ui-di-soft); }
.ui-di .ui-di__btn:active { transform: scale(0.98); }
.ui-di .ui-di__btn--primary {
  background: var(--ui-di-primary);
  box-shadow: none;
  color: var(--ui-di-on-primary);
}
.ui-di .ui-di__btn--primary:hover { background: var(--ui-di-primary); opacity: 0.88; }

.ui-di__done {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 500;
  line-height: 18px;
  max-width: 100%;
  color: var(--ui-di-green);
  overflow-wrap: anywhere;
  animation: ui-di-in 360ms var(--ui-di-ease);
}
.ui-di__done > span { min-width: 0; }

.ui-di__empty {
  display: none;
  margin: 0;
  padding: 12px 14px;
  font-size: var(--jk-text-small, 12.5px);
  line-height: 18px;
  color: var(--ui-di-muted);
}
.ui-di[data-clear] .ui-di__empty { display: block; animation: ui-di-in 420ms var(--ui-di-ease) 300ms both; }

@keyframes ui-di-in {
  from { opacity: 0; transform: translateY(3px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-di__row, .ui-di__body { transition: none; }
  .ui-di__done, .ui-di__empty { animation: none !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
/* The dark primary button inverts, like on the site */
`;
