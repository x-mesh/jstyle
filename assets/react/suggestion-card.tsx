"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";

/*
 * Smart Recommendation – a suggestion card with a confidence signal, alternatives and one-click accept, in a single
 * self-contained file. Fold it away, pick an alternative instead, accept and undo.
 * The styles are injected below, so no extra files are needed.
 *
 * Adapted from affectUI (https://www.affectui.com). MIT License, Copyright (c) affectUI.
 */

export type Recommendation = {
  id: string;
  /** Short name, used in the accept button, e.g. "Incremental sync" */
  label: string;
  /** One sentence why – shown in the card */
  reason: ReactNode;
  /** 0 = no signal, 1 = weak, 2 = good, 3 = strong */
  signal: 0 | 1 | 2 | 3;
};

export type SuggestionCardProps = {
  title?: string;
  /** First entry is the recommendation, the rest are offered as alternatives */
  options: Recommendation[];
  onAccept?: (option: Recommendation) => void;
  onUndo?: (option: Recommendation) => void;
  defaultOpen?: boolean;
  labels?: Partial<SuggestionCardLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type SuggestionCardLabels = {
  title: string;
  signals: [string, string, string, string];
  alternative: string;
  alternatives: string;
  recommended: string;
  accept: (option: string) => string;
  accepted: (option: string) => string;
  undo: string;
};

const LABELS: SuggestionCardLabels = {
  title: "Smart recommendation",
  signals: ["No signal", "Weak signal", "Good signal", "Strong signal"],
  alternative: "Alternative",
  alternatives: "Alternatives",
  recommended: "Recommended",
  accept: (option) => `Accept ${lowerFirst(option)}`,
  accepted: (option) => `${option} accepted`,
  undo: "Undo",
};

/** Any signal outside 0–3 (NaN, "3", 7, -1) is read as the nearest valid level, NaN as no signal */
const level = (s: unknown): 0 | 1 | 2 | 3 => {
  const n = Math.round(Number(s));
  return (Number.isFinite(n) ? Math.min(3, Math.max(0, n)) : 0) as 0 | 1 | 2 | 3;
};
/** "Incremental sync" → "incremental sync", but "AWS backup" and "S3 sync" keep their capitals */
const lowerFirst = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

const SR_CSS = `
.ui-sr, .ui-sr * { box-sizing: border-box; }
:where(.ui-sr :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-sr {
  --ui-sr-surface: var(--jk-surface, #ffffff);
  --ui-sr-border: var(--jk-line-strong, #e4e4e7);
  --ui-sr-ink: var(--jk-ink, #18181b);
  --ui-sr-muted: var(--jk-sub, #71717a);
  --ui-sr-focus: var(--jk-focus, #2563eb);
  --ui-sr-primary: var(--jk-primary, #18181b);
  --ui-sr-on-primary: var(--jk-on-primary, #ffffff);
  --ui-sr-blue: var(--jk-blue, #2563eb);
  --ui-sr-green: var(--jk-green-text, #15803d);
  --ui-sr-amber: var(--jk-warm-text, #b45309);
  --ui-sr-amber-fill: var(--jk-yellow, #f9b000);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-sr {
  --ui-sr-surface: var(--jk-surface, #18181b);
  --ui-sr-border: var(--jk-line-strong, #3f3f46);
  --ui-sr-ink: var(--jk-ink, #fafafa);
  --ui-sr-muted: var(--jk-sub, #a1a1aa);
  --ui-sr-focus: var(--jk-focus, #60a5fa);
  --ui-sr-primary: var(--jk-primary, #fafafa);
  --ui-sr-on-primary: var(--jk-on-primary, #18181b);
  --ui-sr-blue: var(--jk-blue, #60a5fa);
  --ui-sr-green: var(--jk-green-text, #4ade80);
  --ui-sr-amber: var(--jk-warm-text, #fbbf24);
  --ui-sr-amber-fill: var(--jk-yellow, #f9b000);
}
.ui-sr {
  --ui-sr-tray: color-mix(in srgb, var(--ui-sr-ink) 6%, var(--ui-sr-surface));
  --ui-sr-card: var(--ui-sr-surface);
  --ui-sr-text: var(--ui-sr-ink);
  --ui-sr-accent: var(--ui-sr-blue);
  --ui-sr-ok: var(--ui-sr-green);
  --ui-sr-accent-text: var(--ui-sr-blue);
  --ui-sr-shadow: none;
  --ui-sr-head-hover: color-mix(in srgb, var(--ui-sr-ink) 4%, var(--ui-sr-surface));
  --ui-sr-pill: color-mix(in srgb, var(--ui-sr-blue) 12%, var(--ui-sr-surface));
  --ui-sr-pill-text: var(--ui-sr-blue);
  --ui-sr-bar: color-mix(in srgb, var(--ui-sr-ink) 20%, var(--ui-sr-surface));
  --ui-sr-btn: var(--ui-sr-surface);
  --ui-sr-btn-hover: color-mix(in srgb, var(--ui-sr-ink) 5%, var(--ui-sr-surface));
  --ui-sr-menu: var(--ui-sr-surface);
  --ui-sr-option-hover: color-mix(in srgb, var(--ui-sr-ink) 6%, var(--ui-sr-surface));
  --ui-sr-option-on: color-mix(in srgb, var(--ui-sr-blue) 10%, var(--ui-sr-surface));
  --ui-sr-tag: color-mix(in srgb, var(--ui-sr-blue) 12%, var(--ui-sr-surface));
  --ui-sr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  container-type: inline-size;
  /* Like the Chat Composer: the white card on a gray tray, the actions live in the tray below */
  background: var(--ui-sr-tray);
  /* The gray tray frames the white card on every side */
  padding: 4px;
  border-radius: var(--jk-radius-xl, 16px);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-sr-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-sr *, .ui-sr *::before, .ui-sr *::after { box-sizing: border-box; }
.ui-sr button { margin: 0; font: inherit; color: inherit; cursor: pointer; }
.ui-sr button:focus-visible { outline: 2px solid var(--ui-sr-focus); outline-offset: 2px; }

.ui-sr__card {
  padding: 4px 7px 6px;
  background: var(--ui-sr-card);
  border: 1px solid var(--ui-sr-border);
  border-radius: var(--jk-radius-l, 12px);
  box-shadow: var(--ui-sr-shadow);
}
.ui-sr .ui-sr__head {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--jk-radius-l, 12px);
  background: transparent;
  text-align: left;
  transition: background-color 140ms ease;
}
.ui-sr .ui-sr__head:hover { background: var(--ui-sr-head-hover); }
.ui-sr button.ui-sr__head:focus-visible { outline-offset: -2px; }
.ui-sr__spark { flex: none; color: var(--ui-sr-accent-text); }
.ui-sr__title { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-sr__pill {
  flex: none;
  padding: 1px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-sr-pill);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 500;
  color: var(--ui-sr-pill-text);
}
.ui-sr__chevron { display: grid; margin-left: auto; color: var(--ui-sr-muted); transition: transform 280ms var(--ui-sr-ease); }
.ui-sr .ui-sr__head[aria-expanded="false"] .ui-sr__chevron { transform: rotate(-90deg); }
.ui-sr__body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 340ms var(--ui-sr-ease);
}
.ui-sr__body[data-open] { grid-template-rows: 1fr; }
.ui-sr__reason {
  min-height: 0;
  overflow: hidden;
  margin: 0;
  padding: 0 8px;
  font-size: var(--jk-text-ui, 13.5px);
  line-height: 18px;
  color: var(--ui-sr-text);
  text-align: start;
  white-space: pre-line;
  overflow-wrap: anywhere;
  animation: ui-sr-swap 360ms var(--ui-sr-ease);
}
.ui-sr__body[data-open] .ui-sr__reason { padding-bottom: 8px; }
.ui-sr__reason strong { font-weight: 500; color: var(--ui-sr-ink); }

.ui-sr__foot {
  display: flex;
  align-items: center;
  /* Narrow containers: the actions move below the signal instead of running out of the tray */
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 8px;
  min-height: 42px;
  padding: 6px 7px 6px 12px;
}
.ui-sr__signal {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--jk-text-small, 12.5px);
  white-space: nowrap;
  color: var(--ui-sr-muted);
}
.ui-sr__bars, .ui-sr__mini { display: inline-flex; align-items: flex-end; gap: 2px; }
.ui-sr__bars span, .ui-sr__mini span {
  width: 3px;
  border-radius: 1px;
  background: var(--ui-sr-bar);
  transition: background-color 260ms ease;
}
.ui-sr__bars span:nth-child(1), .ui-sr__mini span:nth-child(1) { height: 6px; }
.ui-sr__bars span:nth-child(2), .ui-sr__mini span:nth-child(2) { height: 9px; }
.ui-sr__bars span:nth-child(3), .ui-sr__mini span:nth-child(3) { height: 12px; }
/* Scoped to the card, so other components with data-level on the page keep their colors */
.ui-sr [data-level="1"] span[data-on] { background: var(--ui-sr-amber-fill); }
.ui-sr [data-level="2"] span[data-on] { background: var(--ui-sr-accent); }
.ui-sr [data-level="3"] span[data-on] { background: var(--ui-sr-ok); }
.ui-sr__signal[data-level="0"] .ui-sr__bars span:first-child { background: var(--ui-sr-muted); }

/* Never wider than the row – a long label shortens in its button instead of running out of the tray */
.ui-sr__actions { display: flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%; margin-left: auto; }
.ui-sr__alt, .ui-sr .ui-sr__actions > .ui-sr__btn:not(.ui-sr__btn--primary) { flex: none; }
.ui-sr .ui-sr__btn {
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-sr-btn);
  box-shadow: 0 0 0 1px var(--ui-sr-border);
  font-size: var(--jk-text-small, 12.5px) !important;
  font-weight: 500;
  min-width: 0;
  max-width: 100%;
  white-space: nowrap;
  transition: background-color 160ms ease, transform 160ms ease;
}
.ui-sr .ui-sr__btn--primary { display: inline-flex; align-items: center; }
.ui-sr__btn-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-sr .ui-sr__btn:hover { background: var(--ui-sr-btn-hover); }
.ui-sr .ui-sr__btn:active { transform: scale(0.98); }
.ui-sr .ui-sr__btn--primary {
  background: var(--ui-sr-primary);
  box-shadow: none;
  color: var(--ui-sr-on-primary) !important;
}
.ui-sr .ui-sr__btn--primary:hover { background: color-mix(in srgb, var(--ui-sr-primary) 88%, black); }
.ui-sr__done {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding-right: 4px;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 500;
  color: var(--ui-sr-ok);
  animation: ui-sr-swap 300ms var(--ui-sr-ease);
}

.ui-sr__alt { position: relative; }
.ui-sr__menu {
  position: absolute;
  bottom: calc(100% + 8px);
  right: 0;
  z-index: 5;
  display: grid;
  gap: 2px;
  /* The column never grows with a long name; a long list scrolls */
  grid-template-columns: minmax(0, 1fr);
  width: 260px;
  max-height: min(320px, 60vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-sr-menu);
  box-shadow: 0 0 0 1px var(--ui-sr-border), 0 12px 30px -8px color-mix(in srgb, black 20%, transparent);
  animation: ui-sr-drop 180ms var(--ui-sr-ease);
}
.ui-sr__menu[data-flip] { right: auto; left: 0; }
/* Narrow: the actions sit on their own row – the menu lines up with its right edge so it stays inside */
@container (max-width: 420px) {
  .ui-sr__actions { position: relative; }
  .ui-sr__alt { position: static; }
  .ui-sr__menu { width: min(260px, 100cqw - 24px); }
}
.ui-sr .ui-sr__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--jk-radius-s, 8px);
  background: transparent;
  font-size: var(--jk-text-small, 12.5px) !important;
  text-align: left;
}
.ui-sr .ui-sr__option:hover { background: var(--ui-sr-option-hover); }
.ui-sr .ui-sr__option[aria-checked="true"] { background: var(--ui-sr-option-on); }
.ui-sr button.ui-sr__option:focus-visible { outline-offset: -2px; }
.ui-sr__option-label { display: inline-flex; flex: 0 1 auto; align-items: center; gap: 5px; min-width: 0; }
.ui-sr__option-name, .ui-sr__done-text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-sr__tag, .ui-sr__mini { flex: none; }
.ui-sr__tag { padding: 0 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-sr-tag); font-size: var(--jk-text-caption, 11px); font-weight: 500; line-height: 16px; color: var(--ui-sr-accent-text); }

@keyframes ui-sr-swap { from { opacity: 0; transform: translateY(2px); } }
@keyframes ui-sr-drop { from { opacity: 0; transform: translateY(4px) scale(0.98); } }
@media (prefers-reduced-motion: reduce) {
  .ui-sr__reason, .ui-sr__done, .ui-sr__menu { animation: none; }
  .ui-sr__body, .ui-sr__chevron { transition: none; }
}
`;

const MENU_ITEMS = '[role^="menuitem"]:not(:disabled), [role="option"]:not([aria-disabled="true"]):not(:disabled)';

function onMenuKeys(event: ReactKeyboardEvent<HTMLElement>) {
  if (event.nativeEvent.isComposing) return;
  const root = event.currentTarget;
  const items = [...root.querySelectorAll<HTMLElement>(MENU_ITEMS)];
  if (items.length === 0) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  const trigger = root.querySelector<HTMLElement>("[aria-haspopup]");
  const { key } = event;
  let to: number;
  if (key === "ArrowDown") to = (at + 1) % items.length;
  else if (key === "ArrowUp") to = at <= 0 ? items.length - 1 : at - 1;
  else if (at < 0) return;
  else if (key === "Home") to = 0;
  else if (key === "End") to = items.length - 1;
  else if (key === "Escape") {
    trigger?.focus();
    return;
  } else if (key === "Enter" || key === " ") {
    event.preventDefault();
    const item = items[at];
    item.click();
    window.setTimeout(() => {
      if (!item.isConnected) trigger?.focus();
    });
    return;
  } else return;
  event.preventDefault();
  items[to].focus();
}

export function SuggestionCard({
  title: given,
  options,
  onAccept,
  onUndo,
  defaultOpen = true,
  labels,
  className,
}: SuggestionCardProps) {
  const words = { ...LABELS, ...labels };
  const title = given ?? words.title;
  // By position, so two options with the same id stay apart
  const [chosen, setChosen] = useState(0);
  const [accepted, setAccepted] = useState<number | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  // A new set of options is a new recommendation: nothing in it has been picked or accepted yet
  const offered = options.map((o) => o.id).join("\n");
  const [wasOffered, setWasOffered] = useState(offered);
  if (offered !== wasOffered) {
    setWasOffered(offered);
    setChosen(0);
    setAccepted(null);
  }
  const mainRef = useRef<HTMLButtonElement>(null);
  const answered = useRef(false);
  // Accept and Undo take each other's place, so focus moves along
  useEffect(() => {
    if (answered.current) mainRef.current?.focus();
    answered.current = false;
  }, [accepted]);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  // When the button sits at the start of its row (long labels push the actions onto their own row), the menu opens
  // to the right instead of past the card's left edge
  const [flip, setFlip] = useState(false);
  useLayoutEffect(() => {
    const alt = menuRef.current;
    const pop = alt?.querySelector<HTMLElement>(".ui-sr__menu");
    const card = alt?.closest<HTMLElement>(".ui-sr");
    if (!menu || !alt || !pop || !card || getComputedStyle(alt).position === "static") return setFlip(false);
    // Some slack: a menu that only grazes the edge (as in the demo) keeps opening to the left
    setFlip(alt.getBoundingClientRect().right - pop.offsetWidth * (pop.currentCSSZoom ?? 1) < card.getBoundingClientRect().left - 24);
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const at = chosen < options.length ? chosen : 0;
  const current = options[at];
  // Nothing to recommend – render nothing rather than crash
  if (!current) return null;
  const isRecommended = at === 0;
  const done = accepted === at;
  const signal = level(current.signal);
  const acceptText = words.accept(current.label);

  return (
    <>
      <style href="ui-sr" precedence="default">{SR_CSS}</style>
      <section className={["ui-sr", className].filter(Boolean).join(" ")} aria-label={title} data-accepted={done || undefined}>
        <div className="ui-sr__card">
          <button type="button" className="ui-sr__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <SparkIcon />
            <span className="ui-sr__title" dir="auto" title={title}>
              {title}
            </span>
            {!isRecommended && <span className="ui-sr__pill">{words.alternative}</span>}
            <span className="ui-sr__chevron">
              <Icon d="m4.5 6.25 3.5 3.5 3.5-3.5" />
            </span>
          </button>
          <div className="ui-sr__body" data-open={open || undefined} inert={!open}>
            <p className="ui-sr__reason" key={at} dir="auto">
              {current.reason}
            </p>
          </div>
        </div>

        <footer className="ui-sr__foot">
          <span className="ui-sr__signal" data-level={signal} title={words.signals[signal]}>
            <span className="ui-sr__bars" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} data-on={signal >= n || undefined} />
              ))}
            </span>
            {words.signals[signal]}
          </span>

          <div className="ui-sr__actions">
            {options.length > 1 && !done && (
              <div className="ui-sr__alt" ref={menuRef} onKeyDown={onMenuKeys}>
                <button
                  type="button"
                  className="ui-sr__btn"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  onClick={() => setMenu((m) => !m)}
                >
                  {words.alternatives}
                </button>
                {menu && (
                  <div className="ui-sr__menu" role="menu" data-flip={flip || undefined}>
                    {options.map((o, i) => (
                      <button
                        key={`${o.id}-${i}`}
                        type="button"
                        role="menuitemradio"
                        aria-checked={i === at}
                        className="ui-sr__option"
                        onClick={() => {
                          setChosen(i);
                          setMenu(false);
                          setOpen(true);
                          menuRef.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();
                        }}
                      >
                        <span className="ui-sr__option-label">
                          <span className="ui-sr__option-name" dir="auto" title={o.label}>
                            {o.label}
                          </span>
                          {i === 0 && <span className="ui-sr__tag">{words.recommended}</span>}
                        </span>
                        <span className="ui-sr__mini" data-level={level(o.signal)} role="img" aria-label={words.signals[level(o.signal)]}>
                          {[1, 2, 3].map((n) => (
                            <span key={n} data-on={level(o.signal) >= n || undefined} />
                          ))}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {done ? (
              <>
                <span className="ui-sr__done" role="status">
                  <Icon d="m3.5 8.5 3 3 6-7" size={14} />
                  <span className="ui-sr__done-text" title={words.accepted(current.label)}>
                    {words.accepted(current.label)}
                  </span>
                </span>
                <button
                  ref={mainRef}
                  type="button"
                  className="ui-sr__btn"
                  onClick={() => {
                    answered.current = true;
                    setAccepted(null);
                    onUndo?.(current);
                  }}
                >
                  {words.undo}
                </button>
              </>
            ) : (
              <button
                ref={mainRef}
                type="button"
                className="ui-sr__btn ui-sr__btn--primary"
                title={acceptText}
                onClick={() => {
                  answered.current = true;
                  setAccepted(at);
                  setMenu(false);
                  onAccept?.(current);
                }}
              >
                <span className="ui-sr__btn-text">{acceptText}</span>
              </button>
            )}
          </div>
        </footer>
      </section>
    </>
  );
}

const SparkIcon = () => (
  <svg className="ui-sr__spark" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 3.5H4A1.5 1.5 0 0 0 2.5 5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V8" />
    <path d="M12.5 1.5v4M10.5 3.5h4" />
  </svg>
);

const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
