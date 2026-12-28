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
const Folder = (p: { size?: number; className?: string }) => <Icon {...p} d="M3 6h6l2 2h10v11H3z" />;
const FolderOpen = (p: { size?: number; className?: string }) => <Icon {...p} d="M3 19V6h6l2 2h8v3M3 19l3-8h16l-3 8z" />;
const Mic = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />;
const Paperclip = (p: { size?: number; className?: string }) => <Icon {...p} d="m21 11-9 9a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8" />;
const ShieldCheck = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" />;
const Square = (p: { size?: number; className?: string }) => <Icon {...p} d="M6 6h12v12H6z" />;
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

export type ChatLabels = {
  folder: string;
  apps: string;
  model: string;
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
  model: "Model",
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

const NONE: never[] = [];

export type ChatComposerProps = {
  /** Placeholder of the message field. */
  placeholder?: string;
  /** Entries of the model picker; the first is selected. Without entries the picker is left out. */
  models?: ChatModel[];
  /** Where the approval stands. The composer shows it and never grants it on its own. */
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
  /** Open your own picker here. Without it the attach button is left out. */
  onAttach?: () => void;
  /** Called when "Request approval" is clicked. */
  onRequestApproval?: () => void;
  /** Folders in the "Work in a folder" picker; an empty list leaves it out. */
  folders?: string[];
  /** The folder to start in — the row shows its name instead. */
  folder?: string;
  /** Called when a folder is picked; null when the picked folder is picked again. */
  onFolderChange?: (folder: string | null) => void;
  /** Apps in the "Connect apps" menu; the first three show their marks in the row. */
  apps?: ChatApp[];
  /** Ids of the apps that are connected to start with. */
  connectedApps?: string[];
  /** Called when an app is connected or disconnected. */
  onAppsChange?: (connected: string[]) => void;
  /** Replaces the built-in English text. */
  labels?: Partial<ChatLabels>;
  className?: string;
};

type Menu = null | "model" | "apps" | "folder";

export function ChatComposer({
  placeholder = "Start by typing...",
  models = NONE,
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
}: ChatComposerProps) {
  const label = { ...LABELS, ...labels };
  const [text, setText] = useState("");
  const [modelIdx, setModelIdx] = useState(0);
  const [menu, setMenu] = useState<Menu>(null);
  const [connected, setConnected] = useState<string[]>(connectedApps);
  const [folderSel, setFolderSel] = useState<string | null>(folder ?? null);
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const model = models[modelIdx] ?? models[0];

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
  const marks = apps.filter((app) => connected.includes(app.id)).slice(0, 3);

  return (
    <>
      <style href="ui-chat-composer" precedence="default">{CC_CSS}</style>
      <div ref={rootRef} className={cn("ui-cc", className)}>
      {approval === "needed" || approving ? (
        <div className="ui-cc__approve">
          <ShieldCheck className="ui-cc__approve-icon" />
          <p className="ui-cc__approve-text">
            {label.approvalNeeded}
          </p>
          <button
            type="button"
            className={cn("ui-cc__approve-btn", approving && "ui-cc__approve-btn--loading")}
            disabled={approving}
            onClick={onRequestApproval}
          >
            {approving ? <Square className="ui-cc__approve-spin" /> : null}
            {approving ? label.requesting : label.requestApproval}
          </button>
        </div>
      ) : approval === "granted" ? (
        <div className="ui-cc__approved">
          <Check className="ui-cc__approved-icon" />
          {label.granted}
        </div>
      ) : null}
      <div className={cn("ui-cc__box", menu !== null && "ui-cc__box--open")}>
        <textarea
          ref={areaRef}
          className="ui-cc__area"
          rows={3}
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
            <span className="ui-cc__rec-dot" aria-hidden="true" />
            {transcript || label.listening}
          </p>
        ) : null}
      </div>
      <div className="ui-cc__bar">
        <div className="ui-cc__bar-left">
          {folders.length > 0 || folder ? (
            <div className="ui-cc__menu-wrap" onKeyDown={onMenuKeys}>
              <button
                type="button"
                className={cn("ui-cc__chip", menu === "folder" && "ui-cc__chip--on")}
                aria-haspopup="menu"
                aria-expanded={menu === "folder"}
                onClick={() => setMenu(menu === "folder" ? null : "folder")}
              >
                {folderSel ? <FolderOpen className="ui-cc__chip-icon" /> : <Folder className="ui-cc__chip-icon" />}
                {folderSel ?? label.folder}
                <ChevronDown className="ui-cc__chip-caret" />
              </button>
              {menu === "folder" ? (
                <div className="ui-cc__pop ui-cc__pop--up" role="menu">
                  {folders.map((name) => (
                    <button key={name} type="button" role="menuitem" className="ui-cc__pop-item" onClick={() => pickFolder(name)}>
                      <Folder className="ui-cc__pop-icon" />
                      {name}
                      {name === folderSel ? <Check className="ui-cc__pop-check" /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="ui-cc__bar-right">
          {apps.length > 0 ? (
          <div className="ui-cc__menu-wrap" onKeyDown={onMenuKeys}>
            <button
              type="button"
              aria-label={[label.apps, ...marks.map((app) => app.name)].join(", ")}
              className={cn("ui-cc__chip", menu === "apps" && "ui-cc__chip--on")}
              aria-haspopup="menu"
              aria-expanded={menu === "apps"}
              onClick={() => setMenu(menu === "apps" ? null : "apps")}
            >
              {marks.map((app) => (
                <span key={app.id} className="ui-cc__mark" title={app.name}>
                  {app.logo}
                </span>
              ))}
              {marks.length === 0 ? label.apps : null}
              <ChevronDown className="ui-cc__chip-caret" />
            </button>
            {menu === "apps" ? (
              <div className="ui-cc__pop ui-cc__pop--up" role="menu">
                <p className="ui-cc__pop-title">{label.apps}</p>
                {apps.map((app) => {
                  const on = connected.includes(app.id);
                  return (
                    <button key={app.id} type="button" role="menuitemcheckbox" aria-checked={on} className="ui-cc__pop-item" onClick={() => toggleApp(app.id)}>
                      <span className={cn("ui-cc__app-mark", on && "ui-cc__app-mark--on")}>{app.logo}</span>
                      {app.name}
                      {on ? <Check className="ui-cc__pop-check" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          ) : null}
          {models.length > 0 ? (
          <div className="ui-cc__menu-wrap" onKeyDown={onMenuKeys}>
            <button
              type="button"
              aria-label={`${label.model}: ${model?.name}`}
              className={cn("ui-cc__chip", menu === "model" && "ui-cc__chip--on")}
              aria-haspopup="menu"
              aria-expanded={menu === "model"}
              onClick={() => setMenu(menu === "model" ? null : "model")}
            >
              {model?.name}
              <ChevronDown className="ui-cc__chip-caret" />
            </button>
            {menu === "model" ? (
              <div className="ui-cc__pop ui-cc__pop--up" role="menu">
                {models.map((item, index) => (
                  <button key={item.id} type="button" role="menuitemradio" aria-checked={index === modelIdx} className="ui-cc__pop-item" onClick={() => pickModel(index)}>
                    <span className="ui-cc__pop-col">
                      <span className="ui-cc__pop-name">{item.name}</span>
                      {item.description ? <span className="ui-cc__pop-desc">{item.description}</span> : null}
                    </span>
                    {index === modelIdx ? <Check className="ui-cc__pop-check" /> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          ) : null}
          {(apps.length > 0 || models.length > 0) && (onAttach || onRecordingChange) ? <span className="ui-cc__divider" aria-hidden="true" /> : null}
          {onAttach ? (
          <button type="button" className="ui-cc__icon-btn" aria-label={label.attach} onClick={onAttach}>
            <Paperclip className="ui-cc__icon" />
          </button>
          ) : null}
          {onRecordingChange ? (
          <button
            type="button"
            className={cn("ui-cc__icon-btn", recording && "ui-cc__icon-btn--rec")}
            aria-label={recording ? label.stopVoice : label.voice}
            aria-pressed={recording}
            onClick={toggleRecording}
          >
            {recording ? <Square className="ui-cc__icon" /> : <Mic className="ui-cc__icon" />}
          </button>
          ) : null}
          <button type="button" className="ui-cc__send" aria-label={label.send} disabled={!text.trim()} onClick={send}>
            <ArrowUp className="ui-cc__send-icon" />
          </button>
        </div>
      </div>
    </div>
    </>
  );
}

const CC_CSS = `
.ui-cc, .ui-cc * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cc { --ui-cc-ink: var(--jk-ink, #171717); --ui-cc-text: var(--jk-sub, #6b6b6b);
  --ui-cc-line: var(--jk-line-strong, #e5e5e5); --ui-cc-surface: var(--jk-surface, #ffffff);
  --ui-cc-fill: color-mix(in srgb, var(--ui-cc-ink) 6%, transparent);
  --ui-cc-focus: var(--jk-focus, #0190fe); --ui-cc-accent: var(--jk-blue, #0b6bd3);
  --ui-cc-primary: var(--jk-primary, #171717); --ui-cc-on-primary: var(--jk-on-primary, #ffffff);
  --ui-cc-danger: var(--jk-red-text, #ce2c31); --ui-cc-ok: var(--jk-green-text, #15803d);
  position: relative; display: flex; flex-direction: column; gap: 10px;
  color: var(--ui-cc-ink); font-family: var(--jk-font, "Inter", ui-sans-serif, system-ui, sans-serif); font-size: 13.5px; }
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cc { --ui-cc-ink: var(--jk-ink, #ededed); --ui-cc-text: var(--jk-sub, #a1a1a1);
  --ui-cc-line: var(--jk-line-strong, #363639); --ui-cc-surface: var(--jk-surface, #1b1b1e);
  --ui-cc-accent: var(--jk-blue, #5ab0ff);
  --ui-cc-primary: var(--jk-primary, #ededed); --ui-cc-on-primary: var(--jk-on-primary, #1b1b1e);
  --ui-cc-danger: var(--jk-red-text, #ff8a8f); --ui-cc-ok: var(--jk-green-text, #4ade80); }
.ui-cc__approve { display: flex; align-items: center; gap: 8px; padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--ui-cc-accent) 35%, var(--ui-cc-line)); border-radius: var(--jk-radius, 10px);
  background: color-mix(in srgb, var(--ui-cc-accent) 6%, var(--ui-cc-surface)); }
.ui-cc__approve-icon { width: 15px; height: 15px; color: var(--ui-cc-accent); flex-shrink: 0; }
.ui-cc__approve-text { margin: 0; color: var(--ui-cc-text); }
.ui-cc .ui-cc__approve-btn { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; padding: 5px 11px;
  border: 1px solid color-mix(in srgb, var(--ui-cc-accent) 45%, transparent); white-space: nowrap; flex-shrink: 0; border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-cc-surface); color: var(--ui-cc-accent); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
.ui-cc .ui-cc__approve-btn:hover { background: color-mix(in srgb, var(--ui-cc-accent) 10%, transparent); }
.ui-cc .ui-cc__approve-btn:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: 1px; }
.ui-cc .ui-cc__approve-btn[disabled] { cursor: default; opacity: 0.75; }
.ui-cc__approve-spin { width: 11px; height: 11px; animation: ui-cc-spin 900ms linear infinite; }
@keyframes ui-cc-spin { to { transform: rotate(360deg); } }
.ui-cc__approved { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; padding: 5px 11px;
  border-radius: var(--jk-radius-pill, 999px); background: color-mix(in srgb, var(--ui-cc-ok) 12%, transparent);
  color: var(--ui-cc-ok); font-size: 12.5px; font-weight: 600; }
.ui-cc__approved-icon { width: 13px; height: 13px; }
.ui-cc__box { border: 1px solid var(--ui-cc-line); border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-cc-surface); padding: 12px 14px 10px; display: flex; flex-direction: column; gap: 8px;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-cc-ink) 5%, transparent);
  transition: border-color 140ms ease, box-shadow 140ms ease; }
.ui-cc__box:focus-within, .ui-cc__box--open { border-color: color-mix(in srgb, var(--ui-cc-focus) 55%, var(--ui-cc-line));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-cc-focus) 14%, transparent); }
.ui-cc .ui-cc__area { width: 100%; border: 0; background: transparent; color: var(--ui-cc-ink); font: inherit;
  line-height: 1.55; resize: none; outline: none; }
.ui-cc .ui-cc__area::placeholder { color: var(--ui-cc-text); }
.ui-cc__dictation { display: flex; align-items: baseline; gap: 8px; margin: 0; color: var(--ui-cc-text); font-style: italic; }
.ui-cc__rec-dot { width: 7px; height: 7px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-cc-danger);
  animation: ui-cc-blink 1.1s steps(2, start) infinite; flex-shrink: 0; }
@keyframes ui-cc-blink { 50% { opacity: 0.25; } }
.ui-cc__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ui-cc__bar-left { display: flex; align-items: center; }
.ui-cc__bar-right { display: flex; align-items: center; gap: 4px; margin-left: auto; }
.ui-cc__menu-wrap { position: relative; }
.ui-cc .ui-cc__chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid var(--ui-cc-line);
  border-radius: var(--jk-radius-s, 9px); background: var(--ui-cc-surface); color: var(--ui-cc-ink); font: inherit; font-size: 12.5px;
  font-weight: 550; cursor: pointer; }
.ui-cc .ui-cc__chip:hover, .ui-cc .ui-cc__chip--on { background: var(--ui-cc-fill); }
.ui-cc .ui-cc__chip:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: 1px; }
.ui-cc__chip-icon { width: 14px; height: 14px; color: var(--ui-cc-text); }
.ui-cc__chip-caret { width: 12px; height: 12px; color: var(--ui-cc-text); }
.ui-cc__mark { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px;
  border-radius: var(--jk-radius-xs, 5px); background: var(--ui-cc-fill); color: var(--ui-cc-ink); }
.ui-cc__app-mark-icon { width: 12px; height: 12px; }
.ui-cc__pop { position: absolute; z-index: 30; min-width: 200px; display: flex; flex-direction: column; gap: 2px;
  padding: 5px; border: 1px solid var(--ui-cc-line); border-radius: var(--jk-radius, 10px); background: var(--ui-cc-surface);
  box-shadow: var(--jk-shadow-popover, 0 10px 28px rgb(0 0 0 / .16)); animation: ui-cc-in 140ms ease; }
.ui-cc__pop--up { bottom: calc(100% + 6px); left: 0; }
.ui-cc__bar-right .ui-cc__pop--up { left: auto; right: 0; }
@keyframes ui-cc-in { from { opacity: 0; transform: translateY(3px); } }
.ui-cc__pop-title { margin: 2px 8px 4px; font-size: 11px; font-weight: 650; text-transform: uppercase;
  letter-spacing: 0.04em; color: var(--ui-cc-text); }
.ui-cc .ui-cc__pop-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 9px; border: 0;
  border-radius: var(--jk-radius-xs, 7px); background: transparent; color: var(--ui-cc-ink); font: inherit; font-size: 13px;
  text-align: left; cursor: pointer; }
.ui-cc .ui-cc__pop-item:hover { background: var(--ui-cc-fill); }
.ui-cc .ui-cc__pop-item:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: -1px; }
.ui-cc__pop-icon { width: 14px; height: 14px; color: var(--ui-cc-text); flex-shrink: 0; }
.ui-cc__pop-check { width: 14px; height: 14px; margin-left: auto; color: var(--ui-cc-accent); flex-shrink: 0; }
.ui-cc__pop-col { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.ui-cc__pop-name { font-weight: 550; }
.ui-cc__pop-desc { color: var(--ui-cc-text); font-size: 12px; }
.ui-cc__app-mark { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
  border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-cc-line); background: var(--ui-cc-surface); color: var(--ui-cc-text); flex-shrink: 0; }
.ui-cc__app-mark--on { border-color: color-mix(in srgb, var(--ui-cc-accent) 45%, transparent);
  color: var(--ui-cc-accent); background: color-mix(in srgb, var(--ui-cc-accent) 10%, transparent); }
.ui-cc__divider { width: 1px; height: 18px; margin: 0 4px; background: var(--ui-cc-line); }
.ui-cc .ui-cc__icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px;
  border: 0; border-radius: var(--jk-radius-s, 8px); background: transparent; color: var(--ui-cc-text); cursor: pointer; }
.ui-cc .ui-cc__icon-btn:hover { background: var(--ui-cc-fill); color: var(--ui-cc-ink); }
.ui-cc .ui-cc__icon-btn:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: 1px; }
.ui-cc .ui-cc__icon-btn--rec { color: var(--ui-cc-danger); background: color-mix(in srgb, var(--ui-cc-danger) 10%, transparent); }
.ui-cc__icon { width: 15px; height: 15px; }
.ui-cc .ui-cc__send { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;
  border: 0; border-radius: var(--jk-radius-s, 9px); background: var(--ui-cc-primary); color: var(--ui-cc-on-primary); cursor: pointer;
  transition: opacity 140ms ease, transform 140ms ease; }
.ui-cc .ui-cc__send:hover { transform: translateY(-1px); }
.ui-cc .ui-cc__send:disabled { opacity: 0.35; cursor: default; transform: none; }
.ui-cc .ui-cc__send:focus-visible { outline: 2px solid var(--ui-cc-focus); outline-offset: 2px; }
.ui-cc__send-icon { width: 16px; height: 16px; }
@media (prefers-reduced-motion: reduce) {
  .ui-cc__approve-spin, .ui-cc__rec-dot { animation: none; }
  .ui-cc__box, .ui-cc .ui-cc__send { transition: none; }
  .ui-cc__pop { animation: none; }
}
`;