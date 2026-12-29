"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** Where a field value came from when the agent looked it up instead of reading it. */
export interface FieldOrigin {
  source: string;
  logo?: ReactNode;
  call?: string;
  record?: string;
}

export interface ReviewField {
  id: string;
  label: string;
  type: string;
  value: string;
  /** Words in the document text this value was read from. */
  quote?: string;
  /** Present when the value came from a lookup, not the text. */
  from?: FieldOrigin;
}

export interface ReviewDoc {
  id: string;
  title: string;
  text: string;
  fields: ReviewField[];
  source?: { name: string; logo?: ReactNode };
  meta?: string;
  short?: string;
}

export interface FailureCase {
  id: string;
  field: string;
  source: string;
  wrong: string;
  right?: string;
  reason: string;
  lesson: string;
  logo?: ReactNode;
  avoided?: boolean;
}

export interface ReviewReason {
  label: string;
  lesson: (field: string, source: string) => string;
}

export interface ReviewModel {
  id: string;
  name: string;
  subtitle?: string;
}

export interface ExtractedFieldsProps {
  docs: ReviewDoc[];
  model: ReviewModel;
  cases?: FailureCase[];
  reasons?: ReviewReason[];
  onSaveCase?: (c: FailureCase, doc: ReviewDoc) => void;
  initialDoc?: string;
  initialField?: string;
  labels?: Partial<ExtractedFieldsLabels>;
  className?: string;
}

function hashOf(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): boolean[] {
  const h = hashOf(id);
  return Array.from({ length: 16 }, (_, i) => ((h >> i) & 1) === 1);
}

const DEFAULT_REASONS: ReviewReason[] = [
  {
    label: "Wrong record",
    lesson: (f, s) =>
      `Look again in ${s} — "${f}" came from the wrong record.`,
  },
  {
    label: "Out of date",
    lesson: (f, s) => `${s} held a stale value for "${f}"; re-check before trusting it.`,
  },
  {
    label: "Misread by the agent",
    lesson: (f) => `Field "${f}" was misread; re-extract it carefully from the source.`,
  },
];

const ERV_CSS = `
.ui-erv, .ui-erv * { box-sizing: border-box; }
:where(.ui-erv :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-erv {
  width: 100%;
  --ui-erv-surface: var(--jk-surface, #ffffff);
  --ui-erv-border: var(--jk-line-strong, #e4e4e7);
  --ui-erv-ink: var(--jk-ink, #18181b);
  --ui-erv-muted: var(--jk-sub, #71717a);
  --ui-erv-focus: var(--jk-focus, #2563eb);
  --ui-erv-blue: var(--jk-blue, #2563eb);
  --ui-erv-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-erv-green: var(--jk-green-text, #15803d);
  --ui-erv-red: var(--jk-red-text, #c81e1e);
  --ui-erv-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-erv-red-fill: var(--jk-red, #f44712);
  --ui-erv-red-soft: var(--jk-p-fff7f5, #fff7f5);
  --ui-erv-primary: var(--jk-primary, #18181b);
  --ui-erv-on-primary: var(--jk-on-primary, #ffffff);
  --ui-erv-sel: var(--jk-p-f5fbff, #f5fbff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-erv {
  --ui-erv-surface: var(--jk-surface, #18181b);
  --ui-erv-border: var(--jk-line-strong, #3f3f46);
  --ui-erv-ink: var(--jk-ink, #fafafa);
  --ui-erv-muted: var(--jk-sub, #a1a1aa);
  --ui-erv-focus: var(--jk-focus, #60a5fa);
  --ui-erv-blue: var(--jk-blue, #60a5fa);
  --ui-erv-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-erv-green: var(--jk-green-text, #4ade80);
  --ui-erv-red: var(--jk-red-text, #f87171);
  --ui-erv-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-erv-red-fill: var(--jk-red, #f44712);
  --ui-erv-red-soft: var(--jk-p-fff7f5, #292322);
  --ui-erv-primary: var(--jk-primary, #fafafa);
  --ui-erv-on-primary: var(--jk-on-primary, #18181b);
  --ui-erv-sel: var(--jk-p-f5fbff, #202427);
}
.ui-erv {
  border: 1px solid var(--ui-erv-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-erv-surface);
  color: var(--ui-erv-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
}
.ui-erv__head {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-erv-border);
}
.ui-erv__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 15px; height: 15px; }
.ui-erv__mc { border-radius: 1px; background: var(--ui-erv-border); }
.ui-erv__mc--on { background: var(--ui-erv-blue); }
.ui-erv__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-erv__sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-erv-muted); }
.ui-erv__tabs { display: flex; overflow-x: auto; gap: 4px; padding: 6px 12px 0; border-bottom: 1px solid var(--ui-erv-border); }
.ui-erv .ui-erv__tab {
  flex: none; border: none; background: none; padding: 4px 8px; font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer;
  color: var(--ui-erv-muted); border-bottom: 2px solid transparent;
}
.ui-erv .ui-erv__tab--sel { color: var(--ui-erv-ink); border-bottom-color: var(--ui-erv-blue); }
.ui-erv__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); }
.ui-erv__textcol { padding: 10px 12px; min-width: 0; }
.ui-erv__doctitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; margin-bottom: 4px; }
.ui-erv__docmeta { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-erv-muted); margin-bottom: 10px; }
.ui-erv__text { font-size: var(--jk-text-small, 12.5px); line-height: 1.7; white-space: pre-wrap; }
.ui-erv__hl {
  background: var(--ui-erv-blue-tint); border-radius: 3px; padding: 0 2px;
  cursor: pointer; color: inherit; border-bottom: 1px dashed color-mix(in srgb, var(--ui-erv-blue) 60%, transparent);
  transition: background .12s;
}
.ui-erv__hl:hover { background: color-mix(in srgb, var(--ui-erv-blue) 26%, transparent); }
.ui-erv__hl--sel { background: color-mix(in srgb, var(--ui-erv-blue) 34%, transparent); }
.ui-erv__fieldscol { padding: 10px 12px; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.ui-erv__field { position: relative; border: 1px solid var(--ui-erv-border); border-radius: var(--jk-radius, 10px); transition: border-color .12s; }
.ui-erv__field:hover { border-color: color-mix(in srgb, var(--ui-erv-blue) 50%, var(--ui-erv-border)); }
.ui-erv__field--sel { border-color: var(--ui-erv-blue); box-shadow: none; background: var(--ui-erv-sel); }
.ui-erv .ui-erv__pick { display: block; width: 100%; border: 0; border-radius: var(--jk-radius, 10px); padding: 6px 40px 6px 8px; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
.ui-erv .ui-erv__pick:focus-visible, .ui-erv .ui-erv__fflag:focus-visible, .ui-erv__hl:focus-visible, .ui-erv .ui-erv__btn:focus-visible, .ui-erv .ui-erv__reason:focus-visible, .ui-erv .ui-erv__tab:focus-visible { outline: 2px solid var(--ui-erv-blue); outline-offset: 1px; }
.ui-erv__frow { display: flex; align-items: center; gap: 5px; }
.ui-erv__flabel { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-erv__ftype {
  font-size: var(--jk-text-caption, 11px); text-transform: uppercase; letter-spacing: .04em; color: var(--ui-erv-muted);
  border: 1px solid var(--ui-erv-border); border-radius: 4px; padding: 0 4px;
}
.ui-erv .ui-erv__fflag {
  position: absolute; top: 5px; right: 6px; width: 28px; height: 24px; border: none; background: none; cursor: pointer; font: inherit; font-size: var(--jk-text-caption, 11px);
  color: var(--ui-erv-muted); padding: 0 0; border-radius: 4px;
}
.ui-erv .ui-erv__fflag:hover { color: var(--ui-erv-red); }
.ui-erv__fval { display: block; font-size: var(--jk-text-caption, 11px); margin-top: 3px; overflow-wrap: anywhere; }
.ui-erv__forigin { display: flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); color: var(--ui-erv-muted); margin-top: 3px; }
.ui-erv__ologo { display: inline-flex; width: 13px; height: 13px; }
.ui-erv__ologo svg { width: 100%; height: 100%; }
.ui-erv__call { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); }
.ui-erv__flagpanel {
  border: 1px solid color-mix(in srgb, var(--ui-erv-red-fill) 40%, var(--ui-erv-border));
  border-radius: var(--jk-radius, 10px); padding: 7px 8px; margin: 0 8px 8px; background: var(--ui-erv-red-soft);
}
.ui-erv__flagtitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; color: var(--ui-erv-red); margin-bottom: 6px; }
.ui-erv__reasons { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; }
.ui-erv .ui-erv__reason {
  display: flex; align-items: center; gap: 5px; border: 1px solid transparent; border-radius: var(--jk-radius-xs, 6px);
  padding: 4px 7px; font: inherit; font-size: var(--jk-text-caption, 11px); cursor: pointer; background: none; text-align: left;
  color: var(--ui-erv-ink);
}
.ui-erv .ui-erv__reason:hover { background: var(--ui-erv-red-soft); }
.ui-erv .ui-erv__reason--sel { border-color: var(--ui-erv-red-fill); background: var(--ui-erv-red-soft); }
.ui-erv__rdot { width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid var(--ui-erv-muted); flex: none; }
.ui-erv__reason--sel .ui-erv__rdot { border-color: var(--ui-erv-red-fill); background: var(--ui-erv-red-fill); }
.ui-erv__flabeltext { display: block; margin-bottom: 3px; font-size: var(--jk-text-caption, 11px); color: var(--ui-erv-muted); }
.ui-erv .ui-erv__fin {
  box-sizing: border-box; width: 100%; border: 1px solid var(--ui-erv-border); border-radius: var(--jk-radius-xs, 6px); padding: 4px 7px;
  font: inherit; font-size: var(--jk-text-caption, 11px); background: var(--ui-erv-surface); color: var(--ui-erv-ink); margin-bottom: 6px;
}
.ui-erv .ui-erv__fin:focus { outline: 2px solid var(--ui-erv-focus); outline-offset: -1px; }
.ui-erv__factions { display: flex; gap: 5px; }
.ui-erv .ui-erv__btn {
  border: 1px solid var(--ui-erv-border); border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px; font: inherit;
  font-size: var(--jk-text-caption, 11px); cursor: pointer; background: var(--ui-erv-surface); color: var(--ui-erv-ink);
}
.ui-erv .ui-erv__btn--save { background: var(--ui-erv-primary); color: var(--ui-erv-on-primary); border-color: var(--ui-erv-primary); }
.ui-erv .ui-erv__btn--save:disabled { opacity: .45; cursor: default; }
.ui-erv__cases { border-top: 1px solid var(--ui-erv-border); padding: 8px 12px; display: flex; flex-direction: column; gap: 5px; }
.ui-erv__casetitle { font-size: var(--jk-text-caption, 11px); text-transform: uppercase; letter-spacing: .05em; color: var(--ui-erv-muted); }
.ui-erv__case {
  border: 1px solid var(--ui-erv-border); border-radius: var(--jk-radius, 10px); padding: 6px 8px;
  display: flex; flex-direction: column; gap: 3px;
}
.ui-erv__case--avoided { border-style: dashed; opacity: .75; }
.ui-erv__crow1 { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ui-erv__cfield { font-size: var(--jk-text-caption, 11px); font-weight: 600; }
.ui-erv__csrc { font-size: var(--jk-text-caption, 11px); color: var(--ui-erv-muted); }
.ui-erv__creason {
  font-size: var(--jk-text-caption, 11px); border-radius: 4px; padding: 1px 5px;
  background: var(--ui-erv-red-tint); color: var(--ui-erv-red);
}
.ui-erv__cdiff { display: flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); overflow-wrap: anywhere; }
.ui-erv__cwrong { color: var(--ui-erv-red); text-decoration: line-through; text-decoration-thickness: 1px; }
.ui-erv__carrow { color: var(--ui-erv-muted); }
.ui-erv__cright { color: var(--ui-erv-green); font-weight: 600; }
.ui-erv__clesson { font-size: var(--jk-text-caption, 11px); color: var(--ui-erv-muted); }
@media (prefers-reduced-motion: reduce) {
  .ui-erv__hl, .ui-erv__field { transition: none; }
}
`;

/** Every text the component writes itself. */
export type ExtractedFieldsLabels = {
  title: string;
  empty: string;
  documents: string;
  fromText: string;
  flag: (field: string) => string;
  right: string;
  lesson: string;
  save: string;
  cancel: string;
  cases: string;
  avoided: string;
};

const LABELS: ExtractedFieldsLabels = {
  title: "Extraction review",
  empty: "No documents",
  documents: "Documents",
  fromText: "From the document text",
  flag: (field) => `Flag ${field} as wrong`,
  right: "Correct value, if you know it",
  lesson: "What should the agent do differently?",
  save: "Save case",
  cancel: "Cancel",
  cases: "Failure cases",
  avoided: "Avoided since",
};

type TextPart = { text: string; fields: string[] };

/** Cuts the text wherever a quote starts or ends, so quotes that overlap keep their own fields. */
function splitText(text: string, fields: ReviewField[]): TextPart[] {
  const spans = fields.flatMap((f) => {
    const start = f.quote === undefined || f.quote === "" ? -1 : text.indexOf(f.quote);
    return start === -1 ? [] : [{ id: f.id, start, end: start + f.quote!.length }];
  });
  const cuts = [...new Set([0, text.length, ...spans.flatMap((s) => [s.start, s.end])])].sort((a, b) => a - b);
  return cuts.slice(1).map((end, i) => ({
    text: text.slice(cuts[i], end),
    fields: spans.filter((s) => s.start < end && s.end > cuts[i]).map((s) => s.id),
  }));
}

function moveChoice(event: KeyboardEvent<HTMLElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')];
  const at = tabs.indexOf(event.target as HTMLElement);
  const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (at < 0 || to === undefined) return;
  event.preventDefault();
  const next = tabs[(to + tabs.length) % tabs.length];
  next.focus();
  next.click();
}

export function ExtractedFields({
  docs,
  model,
  cases = [],
  reasons = DEFAULT_REASONS,
  onSaveCase,
  initialDoc,
  initialField,
  labels,
  className,
}: ExtractedFieldsProps) {
  const words = { ...LABELS, ...labels };
  const [docId, setDocId] = useState<string>(initialDoc ?? docs[0]?.id ?? "");
  const [fieldId, setFieldId] = useState<string | null>(initialField ?? null);
  const [flagFor, setFlagFor] = useState<string | null>(null);
  const [reasonIdx, setReasonIdx] = useState(0);
  const [lesson, setLesson] = useState("");
  const [right, setRight] = useState("");

  const doc = docs.find((d) => d.id === docId) ?? docs[0];
  if (doc === undefined) {
    return (
      <div className={cn("ui-erv", className)}>
        <style href="ui-erv" precedence="default">{ERV_CSS}</style>
        <div className="ui-erv__head">
          <span className="ui-erv__name">{words.title}</span>
          <span className="ui-erv__sub">{words.empty}</span>
        </div>
      </div>
    );
  }

  const sourceOf = (f: ReviewField) => f.from?.source ?? doc.source?.name ?? doc.title;
  const pickReason = (f: ReviewField, i: number) => {
    setReasonIdx(i);
    setLesson(reasons[i]?.lesson(f.label, sourceOf(f)) ?? "");
  };
  const flag = (f: ReviewField) => {
    if (flagFor === f.id) return setFlagFor(null);
    setFieldId(f.id);
    setFlagFor(f.id);
    setRight("");
    pickReason(f, 0);
  };
  const choose = (id: string | null) => {
    setFieldId(id);
    if (id !== flagFor) setFlagFor(null);
  };
  const save = (f: ReviewField) => {
    onSaveCase?.(
      {
        id: `${f.id}-${Date.now()}`,
        field: f.label,
        source: sourceOf(f),
        wrong: f.value,
        right: right.trim() === "" ? undefined : right.trim(),
        reason: reasons[reasonIdx]?.label ?? "",
        lesson: lesson.trim(),
        avoided: false,
      },
      doc,
    );
    setFlagFor(null);
  };

  return (
    <div className={cn("ui-erv", className)}>
      <style href="ui-erv" precedence="default">{ERV_CSS}</style>
      <div className="ui-erv__head">
        <span className="ui-erv__mark" aria-hidden="true">
          {markCells(model.id).map((on, i) => (
            <span key={i} className={cn("ui-erv__mc", on && "ui-erv__mc--on")} />
          ))}
        </span>
        <span className="ui-erv__name">{model.name}</span>
        {model.subtitle ? <span className="ui-erv__sub">{model.subtitle}</span> : null}
      </div>
      <div className="ui-erv__tabs" role="tablist" onKeyDown={moveChoice} aria-label={words.documents}>
        {docs.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={d.id === doc.id}
            className={cn("ui-erv__tab", d.id === doc.id && "ui-erv__tab--sel")}
            onClick={() => {
              setDocId(d.id);
              choose(null);
              setFlagFor(null);
            }}
          >
            {d.short ?? d.title}
          </button>
        ))}
      </div>
      <div className="ui-erv__grid">
        <div className="ui-erv__textcol">
          <div className="ui-erv__doctitle">{doc.title}</div>
          <div className="ui-erv__docmeta">
            {doc.source?.logo ? <span className="ui-erv__ologo">{doc.source.logo}</span> : null}
            {doc.source ? <span>{doc.source.name}</span> : null}
            {doc.meta ? <span>{doc.meta}</span> : null}
          </div>
          <div className="ui-erv__text">
            {splitText(doc.text, doc.fields).map((part, i) => {
              if (part.fields.length === 0) return part.text;
              const pick = () => choose(part.fields[(part.fields.indexOf(fieldId ?? "") + 1) % part.fields.length]);
              return (
                <mark
                  key={i}
                  role="button"
                  tabIndex={0}
                  className={cn("ui-erv__hl", fieldId !== null && part.fields.includes(fieldId) && "ui-erv__hl--sel")}
                  onClick={pick}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    pick();
                  }}
                >
                  {part.text}
                </mark>
              );
            })}
          </div>
        </div>
        <div className="ui-erv__fieldscol">
          {doc.fields.map((f) => (
            <div key={f.id} className={cn("ui-erv__field", f.id === fieldId && "ui-erv__field--sel")}>
              <button type="button" className="ui-erv__pick" aria-pressed={f.id === fieldId} onClick={() => choose(f.id === fieldId ? null : f.id)}>
                <span className="ui-erv__frow">
                  <span className="ui-erv__flabel">{f.label}</span>
                  <span className="ui-erv__ftype">{f.type}</span>
                </span>
                <span className="ui-erv__fval">{f.value}</span>
                {f.from !== undefined ? (
                  <span className="ui-erv__forigin">
                    {f.from.logo ? <span className="ui-erv__ologo">{f.from.logo}</span> : null}
                    {f.from.source}
                    {f.from.call ? <span className="ui-erv__call">· {f.from.call}</span> : null}
                    {f.from.record ? <span className="ui-erv__call">· {f.from.record}</span> : null}
                  </span>
                ) : f.quote !== undefined ? (
                  <span className="ui-erv__forigin">{words.fromText}</span>
                ) : null}
              </button>
              {onSaveCase !== undefined && (
                <button type="button" className="ui-erv__fflag" title={words.flag(f.label)} aria-label={words.flag(f.label)} aria-expanded={flagFor === f.id} onClick={() => flag(f)}>
                  ⚑
                </button>
              )}
              {flagFor === f.id && onSaveCase !== undefined && (
                <div className="ui-erv__flagpanel">
                  <div className="ui-erv__flagtitle">{words.flag(f.label)}</div>
                  <div className="ui-erv__reasons">
                    {reasons.map((r, i) => (
                      <button
                        key={r.label}
                        type="button"
                        className={cn("ui-erv__reason", i === reasonIdx && "ui-erv__reason--sel")}
                        aria-pressed={i === reasonIdx}
                        onClick={() => pickReason(f, i)}
                      >
                        <span className="ui-erv__rdot" aria-hidden="true" />
                        {r.label}
                      </button>
                    ))}
                  </div>
                  <label>
                    <span className="ui-erv__flabeltext">{words.right}</span>
                    <input className="ui-erv__fin" value={right} onChange={(e) => setRight(e.target.value)} />
                  </label>
                  <label>
                    <span className="ui-erv__flabeltext">{words.lesson}</span>
                    <input className="ui-erv__fin" value={lesson} onChange={(e) => setLesson(e.target.value)} />
                  </label>
                  <div className="ui-erv__factions">
                    <button type="button" className="ui-erv__btn ui-erv__btn--save" disabled={lesson.trim() === ""} onClick={() => save(f)}>
                      {words.save}
                    </button>
                    <button type="button" className="ui-erv__btn" onClick={() => setFlagFor(null)}>
                      {words.cancel}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      {cases.length > 0 && (
        <div className="ui-erv__cases">
          <div className="ui-erv__casetitle">{words.cases}</div>
          {cases.map((c) => (
            <div key={c.id} className={cn("ui-erv__case", c.avoided && "ui-erv__case--avoided")}>
              <div className="ui-erv__crow1">
                {c.logo ? <span className="ui-erv__ologo">{c.logo}</span> : null}
                <span className="ui-erv__cfield">{c.field}</span>
                <span className="ui-erv__csrc">{c.source}</span>
                {c.reason ? <span className="ui-erv__creason">{c.reason}</span> : null}
                {c.avoided ? <span className="ui-erv__csrc">✓ {words.avoided}</span> : null}
              </div>
              <div className="ui-erv__cdiff">
                <span className="ui-erv__cwrong">{c.wrong}</span>
                {c.right !== undefined && (
                  <>
                    <span className="ui-erv__carrow" aria-hidden="true">→</span>
                    <span className="ui-erv__cright">{c.right}</span>
                  </>
                )}
              </div>
              <div className="ui-erv__clesson">{c.lesson}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
