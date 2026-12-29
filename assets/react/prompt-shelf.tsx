"use client";

import { useEffect, useMemo, useState } from "react";

/** Copies on pages served over plain http, which have no navigator.clipboard. */
function copyByHand(text: string): boolean {
  const back = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.style.cssText = "position:fixed;opacity:0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (back instanceof HTMLElement) back.focus({ preventScroll: true });
  return copied;
}

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  if (!copyByHand(text)) throw new Error("copy failed");
}

/*
 * Prompt Library – a single self-contained file.
 * Saved prompt templates with variables: pick one from the list, type straight into the sentence, watch the finished
 * prompt assemble below, and press Use once every variable is filled. Defaults from the template seed the inputs;
 * `value`/`defaultValue` control the chosen template. `onCopy` gets the assembled prompt when Copy is pressed.
 */

export type PromptVariable = {
  description?: string;
  default?: string;
};

export type PromptTemplate = {
  id: string;
  title: string;
  category?: string;
  tone?: string;
  body: string;
  variables?: Record<string, PromptVariable>;
};

export type PromptShelfProps = {
  /** Templates with `{variable}` placeholders in their body */
  templates: PromptTemplate[];
  /** Id of the chosen template (controlled) */
  value?: string;
  /** Id chosen at first when uncontrolled – the first template by default */
  defaultValue?: string;
  /** Called when another template is chosen */
  onSelect?: (id: string) => void;
  /** Called with the finished prompt when Use is pressed */
  onUse?: (prompt: string, template: PromptTemplate, values: Record<string, string>) => void;
  /** Called with the prompt when Copy is pressed */
  onCopy?: (prompt: string) => void;
  labels?: Partial<PromptShelfLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type PromptShelfLabels = {
  title: string;
  use: string;
  copy: string;
  copied: string;
  copyFailed: string;
  finished: string;
  ready: string;
  filled: (n: number, total: number) => string;
};

const LABELS: PromptShelfLabels = {
  title: "Prompts",
  use: "Use prompt",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Could not copy",
  finished: "Finished prompt",
  ready: "Ready to use",
  filled: (n, total) => `${n}/${total} filled`,
};

const VAR_RE = /\{([\p{L}\p{N}_-]+)\}/gu;

function namesOf(body: string) {
  const names: string[] = [];
  for (const match of body.matchAll(VAR_RE)) {
    if (!names.includes(match[1])) names.push(match[1]);
  }
  return names;
}

function assemble(body: string, values: Record<string, string>) {
  return body.replace(VAR_RE, (whole, name: string) => {
    const value = values[name];
    return value != null && value !== "" ? value : whole;
  });
}

const CSS = `
.ui-pl, .ui-pl * { box-sizing: border-box; }
:where(.ui-pl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-pl {
  width: 100%;
  --ui-pl-surface: var(--jk-surface, #ffffff);
  --ui-pl-soft: var(--jk-fill, #f4f4f5);
  --ui-pl-border: var(--jk-line-strong, #e4e4e7);
  --ui-pl-ink: var(--jk-ink, #18181b);
  --ui-pl-muted: var(--jk-sub, #71717a);
  --ui-pl-focus: var(--jk-focus, #2563eb);
  --ui-pl-primary: var(--jk-primary, #18181b);
  --ui-pl-on-primary: var(--jk-on-primary, #ffffff);
  --ui-pl-off: var(--jk-disabled, #cacccd);
  --ui-pl-offbg: var(--jk-fill-2, #efeff0);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-pl {
  --ui-pl-surface: var(--jk-surface, #18181b);
  --ui-pl-soft: var(--jk-fill, #27272a);
  --ui-pl-border: var(--jk-line-strong, #3f3f46);
  --ui-pl-ink: var(--jk-ink, #fafafa);
  --ui-pl-muted: var(--jk-sub, #a1a1aa);
  --ui-pl-focus: var(--jk-focus, #60a5fa);
  --ui-pl-primary: var(--jk-primary, #fafafa);
  --ui-pl-on-primary: var(--jk-on-primary, #18181b);
  --ui-pl-off: var(--jk-disabled, #4f5152);
  --ui-pl-offbg: var(--jk-fill-2, #2f2f30);
}
.ui-pl {
color: var(--ui-pl-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
font-size: var(--jk-text-small, 12.5px); line-height: 1.45; display: grid; grid-template-columns: 220px 1fr; gap: 10px; align-items: start; }
.ui-pl__list { display: flex; flex-direction: column; gap: 4px; }
.ui-pl__list-title { margin: 0 0 6px; padding: 0 6px; font-size: var(--jk-text-small, 12.5px); font-weight: 600; text-transform: uppercase;
letter-spacing: 0.04em; color: var(--ui-pl-muted); }
.ui-pl .ui-pl__item { display: flex; flex-direction: column; gap: 2px; padding: 6px 9px; border: 1px solid transparent;
border-radius: var(--jk-radius, 10px); background: transparent; text-align: left; cursor: pointer; font: inherit; color: var(--ui-pl-ink); }
.ui-pl .ui-pl__item:hover { background: var(--ui-pl-soft); }
.ui-pl .ui-pl__item:focus-visible { outline: 2px solid var(--ui-pl-focus); outline-offset: 1px; }
.ui-pl .ui-pl__item--active { border-color: var(--ui-pl-border); background: var(--ui-pl-surface); font-weight: 600; }
.ui-pl__item-cat { font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-pl-muted); }
.ui-pl__panel { border: 1px solid var(--ui-pl-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-pl-surface);
padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.ui-pl__panel-head { display: flex; align-items: baseline; gap: 6px; }
.ui-pl__panel-title { font-size: var(--jk-text-ui, 13.5px); font-weight: 600; margin: 0; }
.ui-pl__panel-cat { font-size: var(--jk-text-caption, 11px); color: var(--ui-pl-muted); }
.ui-pl__sentence { margin: 0; padding: 8px 12px; border: 1px dashed var(--ui-pl-border); border-radius: var(--jk-radius, 10px);
background: var(--ui-pl-soft); line-height: 2; white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-pl__slot { display: inline-flex; align-items: center; vertical-align: baseline; margin: 0 2px; }
.ui-pl .ui-pl__slot-input { width: 12ch; padding: 3px 6px; border: 1px solid var(--ui-pl-border); border-radius: var(--jk-radius-xs, 6px);
background: var(--ui-pl-surface); color: var(--ui-pl-ink); font: inherit; }
.ui-pl .ui-pl__slot-input::placeholder { color: var(--ui-pl-muted); }
.ui-pl .ui-pl__slot-input:focus-visible { outline: 2px solid var(--ui-pl-focus); outline-offset: 1px; border-color: var(--ui-pl-focus); }
.ui-pl .ui-pl__slot--filled .ui-pl__slot-input { border-style: solid; }
.ui-pl__fields { display: flex; flex-direction: column; gap: 6px; }
.ui-pl__field { display: flex; flex-direction: column; gap: 3px; }
.ui-pl__field-label { font-weight: 500; }
.ui-pl__field-desc { color: var(--ui-pl-muted); font-size: var(--jk-text-caption, 11px); }
.ui-pl__preview { border-top: 1px solid var(--ui-pl-border); padding-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.ui-pl__preview-label { font-size: var(--jk-text-caption, 11px); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--ui-pl-muted); }
.ui-pl__preview-text { margin: 0; padding: 7px 10px; border-radius: var(--jk-radius-s, 8px); background: var(--ui-pl-soft);
font-size: var(--jk-text-small, 12.5px); white-space: pre-wrap; word-break: break-word; }
.ui-pl__actions { display: flex; align-items: center; gap: 6px; }
.ui-pl .ui-pl__use { padding: 6px 12px; border: 0; border-radius: var(--jk-radius-s, 8px); background: var(--ui-pl-primary); color: var(--ui-pl-on-primary);
font: inherit; font-weight: 600; cursor: pointer; }
.ui-pl .ui-pl__use:hover { background: var(--ui-pl-primary); opacity: 0.88; }
.ui-pl .ui-pl__use:focus-visible { outline: 2px solid var(--ui-pl-focus); outline-offset: 2px; }
.ui-pl .ui-pl__use[disabled] { opacity: 1; cursor: default; background: var(--ui-pl-offbg); color: var(--ui-pl-muted); }
.ui-pl .ui-pl__copy { padding: 6px 12px; border: 1px solid var(--ui-pl-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-pl-surface);
color: var(--ui-pl-ink); font: inherit; font-weight: 500; cursor: pointer; }
.ui-pl .ui-pl__copy:hover { background: var(--ui-pl-soft); }
.ui-pl .ui-pl__copy:focus-visible { outline: 2px solid var(--ui-pl-focus); outline-offset: 1px; }
.ui-pl__ready { color: var(--ui-pl-muted); font-size: var(--jk-text-caption, 11px); margin-left: auto; }
.ui-pl__ready--ok { color: color-mix(in srgb, var(--ui-pl-focus) 80%, var(--ui-pl-ink)); }
@media (max-width: 640px) {
.ui-pl { grid-template-columns: 1fr; }
}
`;

export function PromptShelf({
  templates,
  value,
  defaultValue,
  onSelect,
  onUse,
  onCopy,
  labels,
  className,
}: PromptShelfProps) {
  const words = { ...LABELS, ...labels };
  const first = defaultValue ?? templates[0]?.id ?? "";
  const [chosen, setChosen] = useState(value ?? first);
  const active = value ?? chosen;
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<boolean | null>(null);

  const template = useMemo(() => templates.find((t) => t.id === active) ?? templates[0], [templates, active]);
  const names = useMemo(() => (template ? namesOf(template.body) : []), [template]);

  const values = useMemo(() => {
    const out: Record<string, string> = {};
    for (const name of names) out[name] = drafts[`${template?.id}:${name}`] ?? template?.variables?.[name]?.default ?? "";
    return out;
  }, [drafts, names, template]);

  const complete = names.every((name) => values[name].trim() !== "");
  const prompt = template ? assemble(template.body, values) : "";

  function select(id: string) {
    setChosen(id);
    onSelect?.(id);
  }

  function fill(name: string, text: string) {
    if (!template) return;
    setDrafts((prev) => ({ ...prev, [`${template.id}:${name}`]: text }));
  }

  async function copy() {
    if (!prompt) return;
    onCopy?.(prompt);
    const ok = await Promise.resolve()
      .then(() => writeClipboard(prompt))
      .then(() => true, () => false);
    setCopied(ok);
  }

  useEffect(() => {
    if (copied === null) return;
    const timer = window.setTimeout(() => setCopied(null), 1400);
    return () => window.clearTimeout(timer);
  }, [copied]);
  useEffect(() => setCopied(null), [prompt]);

  function use() {
    if (!template || !complete) return;
    onUse?.(prompt, template, values);
  }

  if (!template) return null;

  return (
    <>
      {/* React 19 hoists this into <head> once, no matter how many libraries render */}
      <style href="ui-pl" precedence="default">
        {CSS}</style>
      <div className={["ui-pl", className].filter(Boolean).join(" ")}>
        <nav className="ui-pl__list" aria-label={words.title}>
          <h3 className="ui-pl__list-title">{words.title}</h3>
          {templates.map((item) => (
            <button
              key={item.id}
              type="button"
              className={["ui-pl__item", item.id === template.id && "ui-pl__item--active"].filter(Boolean).join(" ")}
              aria-current={item.id === template.id ? "true" : undefined}
              onClick={() => select(item.id)}
            >
              <span>{item.title}</span>
              {item.category ? <span className="ui-pl__item-cat">{item.category}</span> : null}
            </button>
          ))}
        </nav>
        <div className="ui-pl__panel">
          <div className="ui-pl__panel-head">
            <h4 className="ui-pl__panel-title">{template.title}</h4>
            {template.category ? <span className="ui-pl__panel-cat">{template.category}</span> : null}
          </div>
          <p className="ui-pl__sentence">
            {template.body.split(VAR_RE).map((chunk, index) => {
              if (index % 2 === 0) return <span key={`t${index}`}>{chunk}</span>;
              const name = chunk;
              const filled = values[name] !== "";
              return (
                <span key={`s${index}`}>
                  <span className={["ui-pl__slot", filled && "ui-pl__slot--filled"].filter(Boolean).join(" ")}>
                    <input
                      className="ui-pl__slot-input"
                      aria-label={template.variables?.[name]?.description ?? name}
                      placeholder={name}
                      value={values[name]}
                      onChange={(e) => fill(name, e.target.value)}
                    />
                  </span>
                </span>
              );
            })}
          </p>
          {names.length > 0 ? (
            <div className="ui-pl__fields">
              {names.map((name) => {
                const meta = template.variables?.[name];
                return (
                  <label key={name} className="ui-pl__field">
                    <span className="ui-pl__field-label">{name}</span>
                    <input
                      className="ui-pl__slot-input"
                      placeholder={meta?.default ?? name}
                      value={values[name]}
                      onChange={(e) => fill(name, e.target.value)}
                    />
                    {meta?.description ? <span className="ui-pl__field-desc">{meta.description}</span> : null}
                  </label>
                );
              })}
            </div>
          ) : null}
          <div className="ui-pl__preview">
            <span className="ui-pl__preview-label">{words.finished}</span>
            <p className="ui-pl__preview-text">{prompt}</p>
          </div>
          <div className="ui-pl__actions">
            <button type="button" className="ui-pl__use" disabled={!complete} onClick={use}>
              {words.use}
            </button>
            <button type="button" className="ui-pl__copy" onClick={copy}>
              {copied === null ? words.copy : copied ? words.copied : words.copyFailed}
            </button>
            <span className={["ui-pl__ready", complete && "ui-pl__ready--ok"].filter(Boolean).join(" ")} aria-live="polite">
              {complete ? words.ready : words.filled(names.filter((name) => values[name].trim() !== "").length, names.length)}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
