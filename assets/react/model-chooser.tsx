"use client";

/**
 * ModelChooser — the model menu of an AI chat. Pointing at a model fills its
 * speed, quality and cost bars; switching on extended thinking unfolds the
 * effort control, and the tray shows first-token time and price. Part of
 * AgentComponent: one file, no dependencies.
 */
import { Fragment, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const ChevronDown = (props: IconProps) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const MENU_ITEMS = '[role^="menuitem"]:not(:disabled), [role="option"]:not([aria-disabled="true"]):not(:disabled)';

/**
 * Arrow keys, Home, End, Enter and Space for a menu or listbox. Put it on the element that wraps the trigger and the list.
 * Focus goes back to the trigger when Escape or a pick closes the list.
 */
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

export type Effort = "low" | "medium" | "high";

export type PickerModel = {
  id: string;
  name: string;
  description?: string;
  icon?: ReactNode;
  /** 1 to 5. Leave all three out for a router like Auto — the row says "Varies". */
  speed?: number;
  quality?: number;
  cost?: number;
  /** First-token time in ms, shown in the tray. */
  latencyMs?: number;
  /** Price per million tokens, shown in the tray. */
  pricePerM?: number;
};

export type ModelChooserProps = {
  models: PickerModel[];
  /** Id of the chosen model (controlled). */
  value?: string;
  /** Chosen model when uncontrolled. Defaults to the first model. */
  defaultValue?: string;
  onChange?: (id: string) => void;
  /** Extended thinking switch (controlled). */
  thinking?: boolean;
  defaultThinking?: boolean;
  onThinkingChange?: (on: boolean) => void;
  /** Web search switch (controlled). */
  webSearch?: boolean;
  defaultWebSearch?: boolean;
  onWebSearchChange?: (on: boolean) => void;
  /** Thinking effort (controlled) — shown only while thinking is on. */
  effort?: Effort;
  defaultEffort?: Effort;
  onEffortChange?: (effort: Effort) => void;
  /** Controlled open state of the menu. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end";
  /** Opens below or above the trigger. */
  side?: "bottom" | "top";
  labels?: Partial<ModelChooserLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type ModelChooserLabels = {
  model: (name: string) => string;
  speed: string;
  quality: string;
  cost: string;
  level: (label: string, level: number) => string;
  varies: string;
  thinking: string;
  effort: string;
  efforts: Record<Effort, string>;
  web: string;
  firstToken: (ms: number) => string;
  price: (perMillion: number) => string;
  router: string;
};

const LABELS: ModelChooserLabels = {
  model: (name) => `Model: ${name}`,
  speed: "Speed",
  quality: "Quality",
  cost: "Cost",
  level: (label, level) => `${label} ${level} of 5`,
  varies: "Varies",
  thinking: "Extended thinking",
  effort: "Effort",
  efforts: { low: "Low", medium: "Medium", high: "High" },
  web: "Web search",
  firstToken: (ms) => `${(ms / 1000).toFixed(1)}s to first token`,
  price: (perMillion) => `$${perMillion}/M tokens`,
  router: "Router picks per query",
};

function useControllable<T>(
  value: T | undefined,
  defaultValue: T,
  onChange: ((next: T) => void) | undefined,
): [T, (next: T) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const current = value === undefined ? internal : value;
  return [
    current,
    (next: T) => {
      if (value === undefined) setInternal(next);
      onChange?.(next);
    },
  ];
}

function Bars({ label, level, text }: { label: string; level?: number; text: ModelChooserLabels["level"] }) {
  if (level === undefined) return null;
  return (
    <span className="ui-mp__bar-row">
      <span className="ui-mp__bar-label">{label}</span>
      <span className="ui-mp__bar-track" role="img" aria-label={text(label, level)}>
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className={cn("ui-mp__bar-cell", step <= level && "ui-mp__bar-cell--on")} />
        ))}
      </span>
    </span>
  );
}

function Switch({
  on,
  onToggle,
  label,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={on}
      className="ui-mp__switch-row"
      onClick={onToggle}
    >
      <span className="ui-mp__switch-label">{label}</span>
      <span className={cn("ui-mp__switch", on && "ui-mp__switch--on")}>
        <span className="ui-mp__knob" />
      </span>
    </button>
  );
}

export function ModelChooser({
  models,
  value,
  defaultValue,
  onChange,
  thinking,
  defaultThinking = false,
  onThinkingChange,
  webSearch,
  defaultWebSearch = false,
  onWebSearchChange,
  effort,
  defaultEffort = "medium",
  onEffortChange,
  open,
  defaultOpen = false,
  onOpenChange,
  align = "start",
  side = "bottom",
  labels,
  className,
}: ModelChooserProps) {
  const words = { ...LABELS, ...labels };
  const [openState, setOpen] = useControllable(open, defaultOpen, onOpenChange);
  const [thinkingState, setThinking] = useControllable(thinking, defaultThinking, onThinkingChange);
  const [webState, setWeb] = useControllable(webSearch, defaultWebSearch, onWebSearchChange);
  const [effortState, setEffort] = useControllable(effort, defaultEffort, onEffortChange);
  const [modelId, setModel] = useControllable(
    value,
    defaultValue ?? models[0]?.id ?? "",
    onChange,
  );
  const [hoverId, setHoverId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const current = models.find((model) => model.id === modelId) ?? models[0];
  const trayModel = models.find((model) => model.id === (hoverId ?? modelId)) ?? current;

  useEffect(() => {
    if (!openState) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openState, setOpen]);

  const isRouter =
    trayModel !== undefined &&
    trayModel.speed === undefined &&
    trayModel.quality === undefined &&
    trayModel.cost === undefined;
  const facts = [
    trayModel?.latencyMs !== undefined && words.firstToken(trayModel.latencyMs),
    trayModel?.pricePerM !== undefined && words.price(trayModel.pricePerM),
    isRouter && words.router,
  ].filter(Boolean);

  return (
    <>
      <style href="ui-mp" precedence="default">{MP_CSS}</style>
      <div ref={rootRef} className={cn("ui-mp", className)} onKeyDown={onMenuKeys}>
        <button
          type="button"
          className="ui-mp__trigger"
          aria-haspopup="menu"
          aria-expanded={openState}
          aria-label={words.model(current?.name ?? "")}
          onClick={() => {
            setHoverId(null);
            setOpen(!openState);
          }}
        >
          {current?.icon}
          <span className="ui-mp__trigger-name">{current?.name}</span>
          <ChevronDown size={13} className={cn("ui-mp__chevron", openState && "ui-mp__chevron--open")} />
        </button>
        {openState ? (
          <div
            role="menu"
            className={cn(
              "ui-mp__menu",
              align === "end" ? "ui-mp__menu--end" : "ui-mp__menu--start",
              side === "top" ? "ui-mp__menu--top" : "ui-mp__menu--bottom",
            )}
          >
            <div className="ui-mp__list">
              {models.map((model) => {
                const router =
                  model.speed === undefined && model.quality === undefined && model.cost === undefined;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={model.id === modelId}
                    className={cn("ui-mp__row", model.id === modelId && "ui-mp__row--on")}
                    onMouseEnter={() => setHoverId(model.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(model.id)}
                    onBlur={() => setHoverId(null)}
                    onClick={() => {
                      setModel(model.id);
                      setHoverId(null);
                      setOpen(false);
                    }}
                  >
                    <span className="ui-mp__row-icon" aria-hidden="true">
                      {model.icon ?? model.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="ui-mp__row-main">
                      <span className="ui-mp__row-top">
                        <span className="ui-mp__row-name">{model.name}</span>
                        {model.id === modelId ? <Check size={13} className="ui-mp__row-check" /> : null}
                      </span>
                      {model.description ? (
                        <span className="ui-mp__row-desc">{model.description}</span>
                      ) : null}
                      {router ? (
                        <span className="ui-mp__varies">{words.varies}</span>
                      ) : (
                        <span className="ui-mp__bars">
                          <Bars label={words.speed} level={model.speed} text={words.level} />
                          <Bars label={words.quality} level={model.quality} text={words.level} />
                          <Bars label={words.cost} level={model.cost} text={words.level} />
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="ui-mp__settings">
              <Switch
                label={words.thinking}
                on={thinkingState}
                onToggle={() => setThinking(!thinkingState)}
              />
              {thinkingState ? (
                <div className="ui-mp__effort">
                  <span className="ui-mp__bar-label">{words.effort}</span>
                  <div className="ui-mp__effort-track" role="group" aria-label={words.effort}>
                    {(["low", "medium", "high"] as const).map((step) => (
                      <button
                        key={step}
                        type="button"
                        role="menuitemradio"
                        className={cn(
                          "ui-mp__effort-cell",
                          effortState === step && "ui-mp__effort-cell--on",
                        )}
                        aria-checked={effortState === step}
                        onClick={() => setEffort(step)}
                      >
                        {words.efforts[step]}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <Switch
                label={words.web}
                on={webState}
                onToggle={() => setWeb(!webState)}
              />
            </div>
            {facts.length > 0 ? (
              <div className="ui-mp__tray">
                {facts.map((fact, i) => (
                  <Fragment key={i}>
                    {i > 0 ? <span className="ui-mp__tray-dot">·</span> : null}
                    <span>{fact}</span>
                  </Fragment>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}

const MP_CSS = `
.ui-mp, .ui-mp * { box-sizing: border-box; }
:where(.ui-mp :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mp {
  --ui-mp-surface: var(--jk-surface, #ffffff);
  --ui-mp-soft: var(--jk-fill, #f4f4f5);
  --ui-mp-border: var(--jk-line-strong, #e4e4e7);
  --ui-mp-ink: var(--jk-ink, #18181b);
  --ui-mp-muted: var(--jk-sub, #71717a);
  --ui-mp-primary: var(--jk-primary, #18181b);
  --ui-mp-on-primary: var(--jk-on-primary, #ffffff);
  --ui-mp-blue: var(--jk-blue, #2563eb);
  --ui-mp-blue-tint: var(--jk-p-e0effc, #e0effc);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mp {
  --ui-mp-surface: var(--jk-surface, #18181b);
  --ui-mp-soft: var(--jk-fill, #27272a);
  --ui-mp-border: var(--jk-line-strong, #3f3f46);
  --ui-mp-ink: var(--jk-ink, #fafafa);
  --ui-mp-muted: var(--jk-sub, #a1a1aa);
  --ui-mp-primary: var(--jk-primary, #fafafa);
  --ui-mp-on-primary: var(--jk-on-primary, #18181b);
  --ui-mp-blue: var(--jk-blue, #60a5fa);
  --ui-mp-blue-tint: var(--jk-p-e0effc, #28343d);
}
.ui-mp {
  position: relative;
  display: inline-block;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-mp-ink);
}
.ui-mp .ui-mp__trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--ui-mp-border);
  background: var(--ui-mp-surface);
  color: var(--ui-mp-ink);
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  padding: 4px 8px;
  border-radius: var(--jk-radius-pill, 999px);
  cursor: pointer;
}
.ui-mp .ui-mp__trigger:hover { border-color: var(--ui-mp-blue); }
.ui-mp__trigger-name { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-mp__chevron { color: var(--ui-mp-muted); transition: transform 160ms ease; }
.ui-mp__chevron--open { transform: rotate(180deg); }
.ui-mp__menu {
  position: absolute;
  z-index: 50;
  width: min(300px, calc(100vw - 32px));
  border: 1px solid var(--ui-mp-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-mp-surface);
  box-shadow: 0 12px 32px rgb(0 0 0 / 0.14);
  overflow: hidden;
}
.ui-mp__menu--start { left: 0; }
.ui-mp__menu--end { right: 0; }
.ui-mp__menu--bottom { top: calc(100% + 6px); }
.ui-mp__menu--top { bottom: calc(100% + 6px); }
.ui-mp__list { padding: 4px; display: flex; flex-direction: column; max-height: 320px; overflow-y: auto; }
.ui-mp .ui-mp__trigger:focus-visible, .ui-mp .ui-mp__row:focus-visible, .ui-mp .ui-mp__switch-row:focus-visible, .ui-mp .ui-mp__effort-cell:focus-visible { outline: 2px solid var(--ui-mp-blue); outline-offset: -2px; }
.ui-mp .ui-mp__row {
  display: flex;
  gap: 8px;
  width: 100%;
  border: 0;
  background: none;
  font: inherit;
  text-align: left;
  color: inherit;
  padding: 6px 8px;
  border-radius: var(--jk-radius, 10px);
  cursor: pointer;
}
.ui-mp .ui-mp__row:hover { background: var(--ui-mp-soft); }
.ui-mp .ui-mp__row--on { background: var(--ui-mp-blue-tint); }
.ui-mp__row-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-mp-border);
  background: var(--ui-mp-surface);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  color: var(--ui-mp-muted);
}
.ui-mp__row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ui-mp__row-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.ui-mp__row-name { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-mp__row-check { color: var(--ui-mp-blue); flex: none; }
.ui-mp__row-desc { font-size: var(--jk-text-caption, 11px); color: var(--ui-mp-muted); }
.ui-mp__varies { font-size: var(--jk-text-caption, 11px); color: var(--ui-mp-muted); font-style: italic; }
.ui-mp__bars { display: flex; flex-direction: column; gap: 3px; margin-top: 2px; }
.ui-mp__bar-row { display: flex; align-items: center; gap: 6px; }
.ui-mp__bar-label { flex: none; width: 46px; font-size: var(--jk-text-caption, 11px); color: var(--ui-mp-muted); }
.ui-mp__bar-track { display: inline-flex; gap: 3px; flex: 1; }
.ui-mp__bar-cell { flex: 1; height: 4px; border-radius: 2px; background: var(--ui-mp-border); transition: background-color 200ms ease; }
.ui-mp__bar-cell--on { background: var(--ui-mp-blue); }
.ui-mp__settings { border-top: 1px solid var(--ui-mp-border); padding: 4px 8px; }
.ui-mp .ui-mp__switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  padding: 4px 0;
  cursor: pointer;
}
.ui-mp__switch-label { font-size: var(--jk-text-small, 12.5px); }
.ui-mp__switch {
  position: relative;
  flex: none;
  width: 30px;
  height: 17px;
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-mp-border);
  transition: background-color 160ms ease;
}
.ui-mp__switch--on { background: var(--ui-mp-blue); }
.ui-mp__knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 13px;
  height: 13px;
  border-radius: var(--jk-radius-pill, 999px);
  background: white;
  transition: transform 160ms ease;
}
.ui-mp__switch--on .ui-mp__knob { transform: translateX(13px); }
.ui-mp__effort {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 0 6px;
}
.ui-mp__effort-track { flex: 1; display: inline-flex; gap: 3px; }
.ui-mp .ui-mp__effort-cell {
  flex: 1;
  border: 1px solid var(--ui-mp-border);
  background: var(--ui-mp-surface);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-mp-muted);
  padding: 3px 0;
  border-radius: var(--jk-radius-xs, 6px);
  cursor: pointer;
}
.ui-mp .ui-mp__effort-cell:hover { border-color: var(--ui-mp-blue); }
.ui-mp .ui-mp__effort-cell--on { background: var(--ui-mp-primary); border-color: var(--ui-mp-primary); color: var(--ui-mp-on-primary); font-weight: 600; }
.ui-mp__tray {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-top: 1px solid var(--ui-mp-border);
  background: var(--ui-mp-soft);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-mp-muted);
}
.ui-mp__tray-dot { color: var(--ui-mp-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-mp__chevron, .ui-mp__bar-cell, .ui-mp__switch, .ui-mp__knob { transition: none; }
}
`;
