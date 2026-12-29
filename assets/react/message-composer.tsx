"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const Icon = ({ d, size, className }: { d: string; size?: number; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ArrowUp = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 19V5m-7 7 7-7 7 7" />;
const Check = (p: { size?: number; className?: string }) => <Icon {...p} d="M20 6 9 17l-5-5" />;
const ChevronDown = (p: { size?: number; className?: string }) => <Icon {...p} d="m6 9 6 6 6-6" />;
const Mic = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />;
const ShieldCheck = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" />;
const Square = (p: { size?: number; className?: string }) => <Icon {...p} d="M6 6h12v12H6z" />;
const Plus = (p: { size?: number; className?: string }) => <Icon {...p} d="M5 12h14M12 5v14" />;
const Hand = (p: { size?: number; className?: string }) => <Icon {...p} d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />;
const CircleCheck = (p: { size?: number; className?: string }) => <Icon {...p} d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M16 9l-5.5 5.5L8 12" />;
const ShieldAlert = (p: { size?: number; className?: string }) => <Icon {...p} d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM12 8v4M12 16h.01" />;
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

export type ChatModel = {
  /** Stable identifier passed back through `details.model`. */
  id: string;
  name: string;
  description?: string;
};

export type ChatApp = {
  id: string;
  name: string;
  logo?: ReactNode;
};

export type ChatApprovalMode = {
  /** "ask", "auto" and "full" bring their own icon. */
  id: string;
  name: string;
  description?: string;
  icon?: ReactNode;
  /** Shows the mode in red, for modes that skip every question. */
  danger?: boolean;
};

const DEFAULT_APPROVAL_MODES: ChatApprovalMode[] = [
  { id: "ask", name: "Request approval", description: "Always ask before editing outside files or using the internet" },
  { id: "auto", name: "Approve for me", description: "Only ask for potentially unsafe actions" },
  { id: "full", name: "Full access", description: "Unrestricted access to the internet and all files on your computer", danger: true },
];

const NONE: never[] = [];

/** Every text the component writes itself. */
export type ChatLabels = {
  folder: string;
  apps: string;
  connected: (count: number) => string;
  model: string;
  modes: string;
  learnMore: string;
  attach: string;
  voice: string;
  stopVoice: string;
  listening: string;
  send: string;
  approvalNeeded: string;
  requestApproval: string;
  requesting: string;
  granted: string;
};

const LABELS: ChatLabels = {
  folder: "Work in a folder",
  apps: "Connect apps",
  connected: (count) => `${count} ${count === 1 ? "app" : "apps"} connected`,
  model: "Model",
  modes: "How should actions be approved?",
  learnMore: "Learn more",
  attach: "Attach",
  voice: "Voice input",
  stopVoice: "Stop recording",
  listening: "Listening…",
  send: "Send",
  approvalNeeded: "This assistant can act on connected apps.",
  requestApproval: "Request approval",
  requesting: "Requesting…",
  granted: "Approval granted",
};

export type MessageComposerProps = {
  /** Placeholder of the message field. */
  placeholder?: string;
  /** Entries of the model picker; the first is selected. Without entries the picker is left out. */
  models?: ChatModel[];
  /** Entries of the approval menu. */
  approvalModes?: ChatApprovalMode[];
  /** Id of the mode in force. With it the composer shows only what you pass, so a refused change never looks applied. */
  approvalMode?: string;
  /** Called when a mode is picked. Without this and `approvalMode` the menu is left out. */
  onApprovalModeChange?: (mode: ChatApprovalMode) => void;
  /** Adds "Learn more" to the approval menu. */
  onLearnMore?: () => void;
  /** Where a single approval stands, shown above the field. The composer shows it and never grants it on its own. */
  approval?: "needed" | "pending" | "granted";
  /** True while your speech recognizer is listening. */
  recording?: boolean;
  /** What the recognizer has heard so far; it joins the message when recording stops. */
  transcript?: string;
  /** Start or stop your recognizer here. Without it the voice button is left out. */
  onRecordingChange?: (recording: boolean) => void;
  /** Called on send or Enter. */
  onSend?: (message: string, details: { model?: string }) => void;
  /** Called when a model is picked. */
  onModelChange?: (model: ChatModel) => void;
  /** Open your own picker here. Without it the plus button is left out. */
  onAttach?: () => void;
  /** Called when "Request approval" is clicked. */
  onRequestApproval?: () => void;
  /** Folders in the "Work in a folder" picker; an empty list leaves it out. */
  folders?: string[];
  /** The folder to start in — the row shows its name instead. */
  folder?: string;
  /** Called when a folder is picked; null when the picked folder is picked again. */
  onFolderChange?: (folder: string | null) => void;
  /** Apps in the "Connect apps" menu; up to three show their marks in the row. */
  apps?: ChatApp[];
  /** Ids of the apps that are connected to start with. */
  connectedApps?: string[];
  /** Called when an app is connected or disconnected. */
  onAppsChange?: (connected: string[]) => void;
  /** Replaces the built-in English text. */
  labels?: Partial<ChatLabels>;
  className?: string;
};

type Menu = null | "mode" | "model" | "apps" | "folder";

const MODE_ICONS: Record<string, ReactNode> = {
  ask: <Hand />,
  auto: <CircleCheck />,
  full: <ShieldAlert />,
};
const modeIcon = (mode: ChatApprovalMode) => mode.icon ?? MODE_ICONS[mode.id] ?? <ShieldCheck />;

const FolderMark = () => (
  <svg className="ui-cc__folder" viewBox="0 0 18 16" aria-hidden="true">
    <path d="M1 3.2C1 1.9 1.9 1 3.2 1h3.3c.7 0 1.3.3 1.7.8L9.3 3h5.2C15.9 3 17 4.1 17 5.5V8H1z" />
    <path d="M.6 7.3C.4 6 1.3 5 2.6 5h12.8c1.3 0 2.2 1 2 2.3l-.9 5.8c-.2 1.1-1.1 1.9-2.2 1.9H3.7c-1.1 0-2-.8-2.2-1.9z" />
  </svg>
);

export function MessageComposer({
  placeholder = "Start by typing...",
  models = NONE,
  approvalModes = DEFAULT_APPROVAL_MODES,
  approvalMode,
  onApprovalModeChange,
  onLearnMore,
  approval,
  recording = false,
  transcript = "",
  onRecordingChange,
  onSend,
  onModelChange,
  onAttach,
  onRequestApproval,
  folders = NONE,
  folder,
  onFolderChange,
  apps = NONE,
  connectedApps = NONE,
  onAppsChange,
  labels,
  className,
}: MessageComposerProps) {
  const [text, setText] = useState("");
  const [modelIdx, setModelIdx] = useState(0);
  const [menu, setMenu] = useState<Menu>(null);
  const [connected, setConnected] = useState<string[]>(connectedApps);
  const [folderSel, setFolderSel] = useState<string | null>(folder ?? null);
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const [picked, setPicked] = useState(approvalModes[0]?.id);

  const words = { ...LABELS, ...labels };
  const model = models[modelIdx] ?? models[0];
  const mode = approvalMode !== undefined || onApprovalModeChange ? approvalModes.find((item) => item.id === (approvalMode ?? picked)) : undefined;

  // Grow the textarea with its content.
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text]);

  // Close popups on a click outside the composer or on Escape.
  useEffect(() => {
    if (menu === null) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const stopRecording = () => {
    if (transcript) setText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    onRecordingChange?.(false);
  };

  const toggleRecording = () => {
    if (recording) stopRecording();
    else onRecordingChange?.(true);
  };

  const send = () => {
    const message = text.trim();
    if (!message || !onSend) return;
    onSend(message, { model: model?.id });
    setText("");
    if (recording) onRecordingChange?.(false);
  };

  const pickMode = (next: ChatApprovalMode) => {
    setPicked(next.id);
    if (next.id !== mode?.id) onApprovalModeChange?.(next);
    setMenu(null);
  };

  const pickModel = (index: number) => {
    setModelIdx(index);
    onModelChange?.(models[index]);
    setMenu(null);
  };

  const toggleApp = (id: string) => {
    const next = connected.includes(id) ? connected.filter((item) => item !== id) : [...connected, id];
    setConnected(next);
    onAppsChange?.(next);
  };

  const pickFolder = (name: string) => {
    const next = name === folderSel ? null : name;
    setFolderSel(next);
    onFolderChange?.(next);
    setMenu(null);
  };

  const approving = approval === "pending";

  const linked = apps.filter((app) => connected.includes(app.id));
  const marks = (linked.length > 0 ? linked : apps).slice(0, 3);
  const mark = (app: ChatApp) => app.logo ?? <span className="ui-cc__letter">{app.name.slice(0, 1)}</span>;
  const trigger = (name: Exclude<Menu, null>) => ({
    type: "button" as const,
    "aria-haspopup": "menu" as const,
    "aria-expanded": menu === name,
    onClick: () => setMenu(menu === name ? null : name),
  });

  return (
    <div ref={rootRef} className={cn("ui-cc", className)}>
      <style href="ui-chat-composer" precedence="default">{css}</style>
      {approval === "needed" || approving ? (
        <div className="ui-cc__approve">
          <ShieldCheck />
          <p>{words.approvalNeeded}</p>
          <button type="button" className="ui-cc__approve-btn" disabled={approving} onClick={onRequestApproval}>
            {approving ? <span className="ui-cc__spin" aria-hidden="true" /> : null}
            {approving ? words.requesting : words.requestApproval}
          </button>
        </div>
      ) : approval === "granted" ? (
        <div className="ui-cc__approved"><Check />{words.granted}</div>
      ) : null}
      <div className="ui-cc__shell">
        <div className="ui-cc__box">
          <textarea
            ref={areaRef}
            className="ui-cc__area"
            rows={2}
            placeholder={placeholder}
            aria-label={placeholder}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send();
              }
            }}
          />
          {recording ? (
            <p className="ui-cc__dictation" aria-live="polite">
              <span className="ui-cc__wave" aria-hidden="true"><i /><i /><i /><i /></span>
              {transcript || words.listening}
            </p>
          ) : null}
          <div className="ui-cc__tools">
            {onAttach ? (
              <button type="button" className="ui-cc__icon-btn" aria-label={words.attach} onClick={onAttach}><Plus /></button>
            ) : null}
            {mode ? (
              <div className="ui-cc__modes" onKeyDown={onMenuKeys}>
                <button {...trigger("mode")} className="ui-cc__chip" data-danger={mode.danger || undefined} title={mode.name}>
                  <span key={mode.id} className="ui-cc__mode" aria-hidden="true">{modeIcon(mode)}</span>
                  <span className="ui-cc__chip-text">{mode.name}</span>
                </button>
                {menu === "mode" ? (
                  <div className="ui-cc__pop ui-cc__pop--modes">
                    <div className="ui-cc__pop-head">
                      <span>{words.modes}</span>
                      {onLearnMore ? <button type="button" className="ui-cc__more" onClick={onLearnMore}>{words.learnMore}</button> : null}
                    </div>
                    <div role="menu" aria-label={words.modes}>
                      {approvalModes.map((item) => (
                        <button key={item.id} type="button" role="menuitemradio" aria-checked={item.id === mode.id} className="ui-cc__item" data-danger={item.danger || undefined} onClick={() => pickMode(item)}>
                          <span className="ui-cc__mode" aria-hidden="true">{modeIcon(item)}</span>
                          <span className="ui-cc__item-col">
                            <span>{item.name}</span>
                            {item.description ? <span className="ui-cc__desc">{item.description}</span> : null}
                          </span>
                          {item.id === mode.id ? <Check className="ui-cc__tick" /> : null}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
            <span className="ui-cc__gap" />
            {model ? (
              <div className="ui-cc__wrap" onKeyDown={onMenuKeys}>
                <button {...trigger("model")} className="ui-cc__chip ui-cc__chip--model" aria-label={`${words.model}: ${model.name}`}>
                  <span className="ui-cc__chip-text">{model.name}</span>
                  <ChevronDown className="ui-cc__caret" />
                </button>
                {menu === "model" ? (
                  <div className="ui-cc__pop ui-cc__pop--end" role="menu" aria-label={words.model}>
                    {models.map((item, index) => (
                      <button key={item.id} type="button" role="menuitemradio" aria-checked={index === modelIdx} className="ui-cc__item" onClick={() => pickModel(index)}>
                        <span className="ui-cc__item-col">
                          <span>{item.name}</span>
                          {item.description ? <span className="ui-cc__desc">{item.description}</span> : null}
                        </span>
                        {index === modelIdx ? <Check className="ui-cc__tick" /> : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            {onRecordingChange ? (
              <button type="button" className="ui-cc__icon-btn" aria-label={recording ? words.stopVoice : words.voice} aria-pressed={recording} onClick={toggleRecording}>
                {recording ? <Square className="ui-cc__stop" /> : <Mic />}
              </button>
            ) : null}
            <button type="button" className="ui-cc__send" aria-label={words.send} disabled={!text.trim() || !onSend} onClick={send}><ArrowUp /></button>
          </div>
        </div>
        {folders.length > 0 || folderSel || apps.length > 0 ? (
          <div className="ui-cc__foot">
            {folders.length > 0 || folderSel ? (
              <div className="ui-cc__wrap" onKeyDown={onMenuKeys}>
                <button {...trigger("folder")} className="ui-cc__link" data-on={folderSel !== null || undefined}>
                  <FolderMark />
                  <span className="ui-cc__chip-text">{folderSel ?? words.folder}</span>
                </button>
                {menu === "folder" ? (
                  <div className="ui-cc__pop" role="menu" aria-label={words.folder}>
                    {folders.map((name) => (
                      <button key={name} type="button" role="menuitemradio" aria-checked={name === folderSel} className="ui-cc__item" onClick={() => pickFolder(name)}>
                        <FolderMark />
                        <span className="ui-cc__item-col">{name}</span>
                        {name === folderSel ? <Check className="ui-cc__tick" /> : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <span className="ui-cc__gap" />
            {apps.length > 0 ? (
              <div className="ui-cc__wrap" onKeyDown={onMenuKeys}>
                <button {...trigger("apps")} className="ui-cc__link">
                  <span className="ui-cc__chip-text">{linked.length > 0 ? words.connected(linked.length) : words.apps}</span>
                  <span className="ui-cc__marks" aria-hidden="true">{marks.map((app) => <span key={app.id} className="ui-cc__mark">{mark(app)}</span>)}</span>
                </button>
                {menu === "apps" ? (
                  <div className="ui-cc__pop ui-cc__pop--end" role="menu" aria-label={words.apps}>
                    {apps.map((app) => {
                      const on = connected.includes(app.id);
                      return (
                        <button key={app.id} type="button" role="menuitemcheckbox" aria-checked={on} className="ui-cc__item" onClick={() => toggleApp(app.id)}>
                          <span className="ui-cc__mark" aria-hidden="true">{mark(app)}</span>
                          <span className="ui-cc__item-col">{app.name}</span>
                          {on ? <Check className="ui-cc__tick" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const css = `
.ui-cc {
  --ui-cc-surface: var(--jk-surface, #fff);
  --ui-cc-border: var(--jk-line-strong, #dfe1e3);
  --ui-cc-line: var(--jk-line, #ececed);
  --ui-cc-ink: var(--jk-ink, #18181b);
  --ui-cc-muted: var(--jk-sub, #61666a);
  --ui-cc-primary: var(--jk-primary, #0abe3a);
  --ui-cc-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-cc-on-primary: var(--jk-on-primary, #fff);
  --ui-cc-focus: var(--jk-focus, #0a7d17);
  --ui-cc-danger: var(--jk-red-text, #c8360a);
  --ui-cc-danger-tint: var(--jk-pink-tint, #fde8ee);
  --ui-cc-green: var(--jk-green-text, #0a7d17);
  --ui-cc-folder: var(--jk-slate, #5e6b7d);
  --ui-cc-folder-back: var(--jk-sub, #61666a);
  --ui-cc-shadow: rgb(0 0 0 / 0.13);
  --ui-cc-foot: var(--jk-fill, #f6f6f7);
  --ui-cc-hover: var(--jk-fill, #f6f6f7);
  width: 100%; max-width: 600px; color: var(--ui-cc-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 18px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cc {
  --ui-cc-surface: var(--jk-surface, #1b1c1f);
  --ui-cc-border: var(--jk-line-strong, #393c40);
  --ui-cc-line: var(--jk-line, #2e2f33);
  --ui-cc-ink: var(--jk-ink, #fafafa);
  --ui-cc-muted: var(--jk-sub, #a1a1aa);
  --ui-cc-focus: var(--jk-focus, #64c563);
  --ui-cc-danger: var(--jk-red-text, #ff6c47);
  --ui-cc-danger-tint: var(--jk-pink-tint, #3b2c30);
  --ui-cc-green: var(--jk-green-text, #64c563);
  --ui-cc-folder: var(--jk-slate, #9caabe);
  --ui-cc-folder-back: var(--jk-sub, #a1a1aa);
  --ui-cc-foot: var(--jk-fill, #242528);
  --ui-cc-hover: var(--jk-fill, #242528);
  --ui-cc-shadow: rgb(0 0 0 / 0.5);
}
.ui-cc *, .ui-cc *::before, .ui-cc *::after { box-sizing: border-box; }
.ui-cc svg { flex: none; stroke-width: 1.7; }
.ui-cc__shell { border: 1px solid var(--ui-cc-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-cc-foot); }
.ui-cc__box { margin: -1px; padding: 10px 8px 6px; border: 1px solid var(--ui-cc-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-cc-surface); transition: border-color 160ms; }
.ui-cc__box:focus-within { border-color: var(--ui-cc-focus); }
.ui-cc .ui-cc__area { display: block; width: 100%; min-height: 40px; margin: 0; padding: 0 4px; border: 0; background: none; box-shadow: none; color: var(--ui-cc-ink); font: inherit; font-size: var(--jk-text-ui, 13.5px); line-height: 20px; resize: none; outline: none; }
.ui-cc .ui-cc__area:focus-visible { outline: none; }
.ui-cc .ui-cc__area::placeholder { color: var(--ui-cc-muted); opacity: 1; }
.ui-cc p.ui-cc__dictation { display: flex; align-items: center; gap: 8px; margin: 2px 4px 8px; color: var(--ui-cc-muted); }
.ui-cc__wave { flex: none; display: flex; align-items: center; gap: 2px; height: 14px; }
.ui-cc__wave i { width: 2px; height: 100%; border-radius: var(--jk-radius-xs, 2px); background: var(--ui-cc-danger); transform: scaleY(0.3); animation: ui-cc-wave 900ms ease-in-out infinite; }
.ui-cc__wave i:nth-child(2) { animation-delay: -650ms; }
.ui-cc__wave i:nth-child(3) { animation-delay: -300ms; }
.ui-cc__wave i:nth-child(4) { animation-delay: -480ms; }
.ui-cc__tools { position: relative; display: flex; align-items: center; gap: 6px; margin-top: 4px; }
.ui-cc__gap { flex: 1; }
.ui-cc__wrap { position: relative; min-width: 0; }
.ui-cc__modes { min-width: 0; }
.ui-cc .ui-cc__chip, .ui-cc .ui-cc__icon-btn, .ui-cc .ui-cc__send, .ui-cc .ui-cc__link, .ui-cc .ui-cc__item, .ui-cc .ui-cc__more, .ui-cc .ui-cc__approve-btn { margin: 0; border: 0; background: none; color: var(--ui-cc-muted); font: inherit; cursor: pointer; }
.ui-cc .ui-cc__chip { display: flex; align-items: center; gap: 6px; max-width: 100%; height: 24px; padding: 0 6px; border-radius: var(--jk-radius-xs, 6px); font-size: var(--jk-text-small, 12.5px); transition: background-color 140ms, color 140ms; }
.ui-cc .ui-cc__chip:hover, .ui-cc .ui-cc__chip[aria-expanded="true"], .ui-cc .ui-cc__icon-btn:hover { background: var(--ui-cc-hover); color: var(--ui-cc-ink); }
.ui-cc .ui-cc__chip--model { gap: 6px; color: var(--ui-cc-ink); font-weight: 500; }
.ui-cc .ui-cc__chip[data-danger] { color: var(--ui-cc-danger); }
.ui-cc__chip-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cc .ui-cc__caret { width: 13px; height: 13px; color: var(--ui-cc-muted); transition: transform 160ms; }
.ui-cc [aria-expanded="true"] > .ui-cc__caret { transform: rotate(180deg); }
.ui-cc__mode { flex: none; display: grid; animation: ui-cc-swap 240ms cubic-bezier(0.3, 1.4, 0.5, 1); }
.ui-cc__mode svg { width: 14px; height: 14px; }
.ui-cc .ui-cc__icon-btn { flex: none; display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 1px solid transparent; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cc-surface); }
.ui-cc .ui-cc__icon-btn svg { width: 14px; height: 14px; }
.ui-cc .ui-cc__icon-btn[aria-pressed="true"] { background: var(--ui-cc-danger-tint); border-color: transparent; color: var(--ui-cc-danger); }
.ui-cc .ui-cc__icon-btn .ui-cc__stop { width: 12px; height: 12px; fill: currentColor; }
.ui-cc .ui-cc__send { flex: none; display: grid; place-items: center; width: 24px; height: 24px; margin-left: 2px; padding: 0; border: 1px solid transparent; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cc-primary); color: var(--ui-cc-on-primary); transition: background-color 180ms, color 180ms, transform 120ms; }
.ui-cc .ui-cc__send:hover:not(:disabled) { background: var(--ui-cc-primary-hover); }
.ui-cc .ui-cc__send svg { width: 14px; height: 14px; }
.ui-cc .ui-cc__send:active { transform: scale(0.93); }
.ui-cc .ui-cc__send:disabled { background: var(--ui-cc-foot); border-color: var(--ui-cc-line); color: var(--ui-cc-muted); cursor: default; transform: none; }
.ui-cc__foot { display: flex; align-items: center; gap: 8px; padding: 3px 8px; }
.ui-cc .ui-cc__link { display: flex; align-items: center; gap: 7px; max-width: 100%; height: 24px; padding: 0 6px; border-radius: var(--jk-radius-xs, 6px); font-size: var(--jk-text-caption, 11px); font-weight: 500; transition: color 140ms, background-color 140ms; }
.ui-cc .ui-cc__link:hover, .ui-cc .ui-cc__link[aria-expanded="true"], .ui-cc .ui-cc__link[data-on] { color: var(--ui-cc-ink); background: var(--ui-cc-surface); }
.ui-cc__folder { width: 15px; height: 13px; }
.ui-cc__folder path { fill: var(--ui-cc-folder-back); opacity: .65; }
.ui-cc__folder path + path { fill: var(--ui-cc-folder); opacity: .9; }
.ui-cc__marks { flex: none; display: flex; gap: 4px; }
.ui-cc__mark { flex: none; display: grid; place-items: center; width: 18px; height: 18px; border-radius: var(--jk-radius-xs, 5px); border: 1px solid var(--ui-cc-line); background: var(--ui-cc-surface); color: var(--ui-cc-muted); }
.ui-cc .ui-cc__link:hover .ui-cc__mark { color: var(--ui-cc-ink); }
.ui-cc__mark svg { width: 12px; height: 12px; }
.ui-cc__letter { display: grid; place-items: center; width: 16px; height: 16px; border-radius: var(--jk-radius-xs, 5px); background: var(--ui-cc-foot); color: var(--ui-cc-ink); font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 1; }
.ui-cc__pop { position: absolute; z-index: 30; bottom: calc(100% + 6px); left: 0; width: max-content; min-width: 190px; max-width: 280px; padding: 5px; border: 1px solid var(--ui-cc-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-cc-surface); box-shadow: var(--jk-shadow-popover, 0 10px 30px -6px var(--ui-cc-shadow), 0 2px 6px -2px var(--ui-cc-shadow)); transform-origin: 20% 100%; animation: ui-cc-pop 170ms cubic-bezier(0.2, 0.9, 0.3, 1); }
.ui-cc__pop--end { right: 0; left: auto; transform-origin: 80% 100%; }
.ui-cc__pop--modes { left: clamp(0px, 100% - 480px, 34px); width: min(480px, 100%); max-width: none; }
.ui-cc__pop-head { display: flex; justify-content: space-between; gap: 12px; padding: 6px 9px 5px; color: var(--ui-cc-muted); font-size: var(--jk-text-caption, 11px); }
.ui-cc .ui-cc__more { flex: none; padding: 0; border-radius: var(--jk-radius-xs, 6px); font-size: var(--jk-text-caption, 11px); }
.ui-cc .ui-cc__more:hover { color: var(--ui-cc-ink); text-decoration: underline; text-underline-offset: 2px; }
.ui-cc .ui-cc__item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 5px 8px; border-radius: var(--jk-radius-s, 8px); color: var(--ui-cc-ink); text-align: left; }
.ui-cc__pop--modes .ui-cc__mode { align-self: flex-start; margin-top: 2px; color: var(--ui-cc-muted); animation: none; }
.ui-cc .ui-cc__item:hover, .ui-cc .ui-cc__item:focus-visible { background: var(--ui-cc-hover); }
.ui-cc .ui-cc__item[data-danger], .ui-cc .ui-cc__item[data-danger] .ui-cc__mode { color: var(--ui-cc-danger); }
.ui-cc__item-col { flex: 1; display: grid; min-width: 0; }
.ui-cc__desc { color: var(--ui-cc-muted); font-size: var(--jk-text-caption, 11px); line-height: 16px; }
.ui-cc .ui-cc__tick { width: 16px; height: 16px; color: var(--ui-cc-ink); }
.ui-cc__approve { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 5px 6px 5px 10px; border: 1px solid var(--ui-cc-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-cc-surface); }
.ui-cc__approve > svg { width: 16px; height: 16px; color: var(--ui-cc-muted); }
.ui-cc__approve p { flex: 1; margin: 0; color: var(--ui-cc-muted); font-size: var(--jk-text-small, 12.5px); }
.ui-cc .ui-cc__approve-btn { flex: none; display: flex; align-items: center; gap: 6px; height: 24px; padding: 0 10px; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-cc-primary); color: var(--ui-cc-on-primary); font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-cc .ui-cc__approve-btn:hover { background: var(--ui-cc-primary-hover); }
.ui-cc .ui-cc__approve-btn:disabled { opacity: 0.6; cursor: default; }
.ui-cc__spin { width: 11px; height: 11px; border: 1.5px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: ui-cc-spin 800ms linear infinite; }
.ui-cc__approved { display: flex; align-items: center; gap: 6px; margin: 0 0 8px 12px; color: var(--ui-cc-green); font-size: var(--jk-text-small, 12.5px); }
.ui-cc__approved svg { width: 15px; height: 15px; }
.ui-cc .ui-cc__chip:focus-visible, .ui-cc .ui-cc__icon-btn:focus-visible, .ui-cc .ui-cc__send:focus-visible, .ui-cc .ui-cc__link:focus-visible, .ui-cc .ui-cc__more:focus-visible, .ui-cc .ui-cc__approve-btn:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: 1px; }
.ui-cc .ui-cc__item:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: -2px; }
@keyframes ui-cc-pop { from { opacity: 0; transform: translateY(5px) scale(0.98); } }
@keyframes ui-cc-swap { from { opacity: 0; transform: scale(0.6) rotate(-14deg); } }
@keyframes ui-cc-wave { 50% { transform: scaleY(1); } }
@keyframes ui-cc-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .ui-cc *, .ui-cc *::before, .ui-cc *::after { animation: none !important; transition: none !important; }
}
`;
