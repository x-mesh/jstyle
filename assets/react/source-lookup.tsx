"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Quote = (props: IconProps) => <Icon {...props}><path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" /><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface FieldOrigin {
  /** The system the agent looked the value up in. */
  source: string;
  logo?: ReactNode;
  /** The call it made. */
  call?: string;
  /** What came back. */
  record?: string;
}

export interface SourceField {
  id: string;
  label: string;
  type: string;
  value?: string | number;
  /** The words in the document this value came from. */
  quote?: string;
  /** Where the agent looked the value up, when it is not in the text. */
  from?: FieldOrigin;
  /** Marked wrong by a person — the value is struck through, fixed shows beside it. */
  flag?: { fixed?: string | number };
}

export interface SourceDoc {
  id: string;
  title: string;
  text: string;
  fields: SourceField[];
  source?: { name: string; logo?: ReactNode };
  meta?: string;
}

export interface SmapModel {
  id: string;
  name: string;
  subtitle?: string;
}

function smpHash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic pixel rows for a model's mark, from its id. */
function smpPixelRows(id: string, rows = 4) {
  let h = smpHash(id);
  const out: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: number[] = [];
    for (let c = 0; c < rows; c++) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      row.push(h & 3);
    }
    out.push(row);
  }
  return out;
}

const SMP_CSS = `
.ui-smap, .ui-smap * { box-sizing: border-box; }
:where(.ui-smap :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-smap {
  width: 100%;
  --ui-smap-surface: var(--jk-surface, #ffffff);
  --ui-smap-border: var(--jk-line-strong, #e4e4e7);
  --ui-smap-ink: var(--jk-ink, #18181b);
  --ui-smap-muted: var(--jk-sub, #71717a);
  --ui-smap-focus: var(--jk-focus, #2563eb);
  --ui-smap-primary: var(--jk-primary, #18181b);
  --ui-smap-on-primary: var(--jk-on-primary, #ffffff);
  --ui-smap-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-smap-blue: var(--jk-blue, #1a6cbd);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-smap {
  --ui-smap-surface: var(--jk-surface, #18181b);
  --ui-smap-border: var(--jk-line-strong, #3f3f46);
  --ui-smap-ink: var(--jk-ink, #fafafa);
  --ui-smap-muted: var(--jk-sub, #a1a1aa);
  --ui-smap-focus: var(--jk-focus, #60a5fa);
  --ui-smap-primary: var(--jk-primary, #fafafa);
  --ui-smap-on-primary: var(--jk-on-primary, #18181b);
  --ui-smap-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-smap-blue: var(--jk-blue, #5eabff);
}
.ui-smap {
  --ui-smap-hot: #fde68a;
  --ui-smap-hot-ink: #713f12;
  container-type: inline-size;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  background: var(--ui-smap-surface);
  border: 1px solid var(--ui-smap-border);
  border-radius: var(--jk-radius-l, 12px);
  overflow: hidden;
  color: var(--ui-smap-ink);
}
.ui-smap__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-smap-border);
}
.ui-smap__mark {
  display: grid;
  grid-template-columns: repeat(4, 4px);
  gap: 1.5px;
  flex: none;
}
.ui-smap__mark i {
  width: 4px;
  height: 4px;
  border-radius: 1px;
  background: color-mix(in srgb, var(--ui-smap-ink) 12%, transparent);
}
.ui-smap__mark i[data-on="1"] {
  background: var(--ui-smap-primary);
  opacity: 0.55;
}
.ui-smap__mark i[data-on="2"] {
  background: var(--ui-smap-primary);
  opacity: 0.85;
}
.ui-smap__mark i[data-on="3"] {
  background: var(--ui-smap-primary);
}
.ui-smap__modelname {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  letter-spacing: -0.01em;
}
.ui-smap__modelsub {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-smap-muted);
}
.ui-smap__count {
  margin-left: auto;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-smap-muted);
  font-variant-numeric: tabular-nums;
}
.ui-smap__body {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  min-width: 0;
}
.ui-smap__textcol {
  border-right: 1px solid var(--ui-smap-border);
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.ui-smap__docs {
  display: flex;
  gap: 4px;
  padding: 7px 10px 0;
  overflow-x: auto;
}
.ui-smap .ui-smap__doctab {
  flex: none;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  border-radius: var(--jk-radius-s, 8px) var(--jk-radius-s, 8px) 0 0;
  border: 1px solid transparent;
  border-bottom: none;
  padding: 4px 8px;
  color: var(--ui-smap-muted);
  background: transparent;
  cursor: pointer;
}
.ui-smap .ui-smap__doctab--on {
  color: var(--ui-smap-ink);
  background: var(--ui-smap-surface);
  border-color: var(--ui-smap-border);
}
.ui-smap__srchead {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-smap-border);
  background: color-mix(in srgb, var(--ui-smap-ink) 3%, transparent);
}
.ui-smap__srclogo {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: var(--jk-radius-xs, 6px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  color: var(--ui-smap-blue);
  background: var(--ui-smap-blue-tint);
}
.ui-smap__srctitle {
  min-width: 0;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 650;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-smap__srcmeta {
  margin-left: auto;
  flex: none;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-smap-muted);
}
.ui-smap__text {
  position: relative;
  padding: 10px 12px;
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-y: auto;
  max-height: 320px;
}
.ui-smap__hot {
  background: var(--ui-smap-hot);
  color: var(--ui-smap-hot-ink);
  border-radius: 4px;
  padding: 1px 2px;
  box-decoration-break: clone;
}
.ui-smap__fieldcol {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.ui-smap__fieldshead {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--ui-smap-border);
  background: color-mix(in srgb, var(--ui-smap-ink) 3%, transparent);
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 650;
  color: var(--ui-smap-muted);
}
.ui-smap__fields {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  overflow-y: auto;
  max-height: 380px;
}
.ui-smap .ui-smap__field {
  display: grid;
  grid-template-columns: minmax(70px, auto) 1fr auto;
  align-items: center;
  gap: 6px;
  width: 100%;
  text-align: left;
  border: 1px solid transparent;
  border-radius: var(--jk-radius-s, 8px);
  background: transparent;
  padding: 5px 7px;
  cursor: pointer;
  font: inherit;
  color: inherit;
}
.ui-smap .ui-smap__field:hover {
  background: color-mix(in srgb, var(--ui-smap-ink) 4%, transparent);
}
.ui-smap .ui-smap__field--sel {
  border-color: color-mix(in srgb, var(--ui-smap-primary) 55%, transparent);
  background: color-mix(in srgb, var(--ui-smap-primary) 8%, transparent);
}
.ui-smap .ui-smap__field:focus-visible {
  outline: 2px solid var(--ui-smap-focus);
  outline-offset: 1px;
}
.ui-smap__flabel {
  font-family: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-smap__ftype {
  flex: none;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  color: var(--ui-smap-muted);
  border: 1px solid var(--ui-smap-border);
  border-radius: 5px;
  padding: 1px 5px;
  margin-left: 5px;
}
.ui-smap__fval {
  min-width: 0;
  font-family: inherit;
  font-size: var(--jk-text-small, 12.5px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-smap__fvalstrike {
  text-decoration: line-through;
  color: var(--ui-smap-muted);
  margin-right: 6px;
}
.ui-smap__fvalfixed {
  color: var(--ui-smap-focus);
}
.ui-smap .ui-smap__doctab:focus-visible { outline: 2px solid var(--ui-smap-focus); outline-offset: -2px; }
.ui-smap__fbadge {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 650;
  border-radius: var(--jk-radius-pill, 999px);
  padding: 2px 7px;
  border: 1px dashed color-mix(in srgb, var(--ui-smap-ink) 30%, transparent);
  color: var(--ui-smap-muted);
  white-space: nowrap;
}
.ui-smap__fbadge svg {
  width: 11px;
  height: 11px;
}
.ui-smap__skel {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 7px;
}
.ui-smap__skelbar {
  flex: 1;
  height: 10px;
  border-radius: var(--jk-radius-pill, 999px);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ui-smap-ink) 7%, transparent),
    color-mix(in srgb, var(--ui-smap-ink) 13%, transparent),
    color-mix(in srgb, var(--ui-smap-ink) 7%, transparent)
  );
  background-size: 200% 100%;
  animation: smap-shimmer 1.6s linear infinite;
}
.ui-smap__skeltag {
  flex: none;
  width: 52px;
  height: 10px;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-smap-ink) 7%, transparent);
}
@keyframes smap-shimmer {
  to { background-position: -200% 0; }
}
.ui-smap__origin {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-smap-muted);
  padding: 2px 0 2px 2px;
  overflow: hidden;
}
.ui-smap__originlogo {
  flex: none;
  width: 16px;
  height: 16px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
  color: var(--ui-smap-surface);
  background: var(--ui-smap-muted);
}
.ui-smap__originname {
  flex: none;
  font-weight: 650;
  color: var(--ui-smap-ink);
}
.ui-smap__origincall {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
}
.ui-smap__foot {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-top: 1px solid var(--ui-smap-border);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-smap-muted);
  font-variant-numeric: tabular-nums;
}
@container (max-width: 560px) {
  .ui-smap__body { grid-template-columns: minmax(0, 1fr); }
  .ui-smap__textcol { border-right: 0; border-bottom: 1px solid var(--ui-smap-border); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-smap__skelbar {
    animation: none;
  }
}
`;

export type SourceLookupProps = {
  /** Documents to read — shown one after another. */
  docs: SourceDoc[];
  /** The model that reads them — its pixel mark comes from id. */
  model: SmapModel;
  /** Fills the fields one by one and moves on by itself until the reader picks something. Off, or with reduced motion, every field is there from the start. */
  autoPlay?: boolean;
  /** The field picked — it stays lit, and its document stays. */
  selected?: string | null;
  /** The field is null when the reader lets go of it. */
  onSelect?: (field: SourceField | null, doc: SourceDoc) => void;
  /** Each time a field fills — how many are there now, in its document. */
  onFill?: (count: number, doc: SourceDoc) => void;
  labels?: Partial<SourceLookupLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type SourceLookupLabels = {
  documents: string;
  fields: string;
  quote: string;
  notFound: string;
  noSource: string;
  reading: string;
  wrong: (value: string) => string;
  fieldCount: (n: number) => string;
  docCount: (n: number) => string;
};

const LABELS: SourceLookupLabels = {
  documents: "Documents",
  fields: "Fields",
  quote: "Quote",
  notFound: "Quote not in text",
  noSource: "Not in input",
  reading: "Reading",
  wrong: (value) => `Marked wrong. Correct value: ${value}`,
  fieldCount: (n) => `${n} ${n === 1 ? "field" : "fields"} in this document`,
  docCount: (n) => `${n} ${n === 1 ? "document" : "documents"}`,
};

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

export function SourceLookup({
  docs,
  model,
  autoPlay = true,
  selected = null,
  onSelect,
  onFill,
  labels,
  className,
}: SourceLookupProps) {
  const words = { ...LABELS, ...labels };
  const mark = useMemo(() => smpPixelRows(model.id), [model.id]);
  const [docId, setDocId] = useState<string | undefined>(() => docs.find((d) => d.fields.some((f) => f.id === selected))?.id);
  const [read, setRead] = useState<Record<string, number>>({});
  const [still] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [held, setHeld] = useState(false);
  const [sel, setSel] = useState(selected);
  const [wasSelected, setWasSelected] = useState(selected);
  if (selected !== wasSelected) {
    setWasSelected(selected);
    setSel(selected);
    const owner = docs.find((d) => d.fields.some((f) => f.id === selected));
    if (owner && !docs.find((d) => d.id === docId)?.fields.some((f) => f.id === selected)) setDocId(owner.id);
  }

  const at = Math.max(0, docs.findIndex((d) => d.id === docId));
  const doc = docs.at(at);
  const playing = autoPlay && !still;
  const total = doc?.fields.length ?? 0;
  const filled = !doc ? 0 : playing ? Math.min(total, read[doc.id] ?? 0) : total;

  const tell = useRef(onFill);
  useEffect(() => {
    tell.current = onFill;
  });
  useEffect(() => {
    if (!playing || !doc) return;
    const more = filled < total;
    if (!more && (held || sel !== null || at >= docs.length - 1)) return;
    const timer = window.setTimeout(() => {
      if (!more) return setDocId(docs[at + 1].id);
      setRead((old) => ({ ...old, [doc.id]: filled + 1 }));
      tell.current?.(filled + 1, doc);
    }, 700);
    return () => window.clearTimeout(timer);
    // docs is often a new array on every render; its content is covered by the ids and counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, doc?.id, filled, total, held, sel, at, docs.length]);

  const quoteAt = (f: SourceField) => (doc && f.quote ? doc.text.indexOf(f.quote) : -1);
  const picked = doc?.fields.find((f) => f.id === sel);
  const start = picked ? quoteAt(picked) : -1;
  const end = start < 0 ? -1 : start + (picked?.quote?.length ?? 0);

  const textRef = useRef<HTMLDivElement>(null);
  const hotRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = textRef.current;
    const hot = hotRef.current;
    if (!box || !hot) return;
    if (hot.offsetTop < box.scrollTop || hot.offsetTop + hot.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = hot.offsetTop - 20;
  }, [doc?.id, start]);

  return (
    <div className={cn("ui-smap", className)}>
      <style href="ui-smap" precedence="default">{SMP_CSS}</style>
      <div className="ui-smap__head">
        <span className="ui-smap__mark" aria-hidden="true">
          {mark.flatMap((row, r) => row.map((v, c) => <i key={`${r}-${c}`} data-on={v} />))}
        </span>
        <span style={{ minWidth: 0 }}>
          <span className="ui-smap__modelname" style={{ display: "block" }}>{model.name}</span>
          {model.subtitle ? <span className="ui-smap__modelsub" style={{ display: "block" }}>{model.subtitle}</span> : null}
        </span>
        <span className="ui-smap__count">{doc ? `${filled}/${total}` : ""}</span>
      </div>
      <div className="ui-smap__body">
        <div className="ui-smap__textcol">
          {docs.length > 1 ? (
            <div className="ui-smap__docs" role="tablist" onKeyDown={moveChoice} aria-label={words.documents}>
              {docs.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={doc?.id === d.id}
                  tabIndex={doc?.id === d.id ? 0 : -1}
                  title={d.title}
                  className={cn("ui-smap__doctab", doc?.id === d.id && "ui-smap__doctab--on")}
                  onClick={() => {
                    setHeld(true);
                    setDocId(d.id);
                    if (d.id !== doc?.id) setSel(null);
                  }}
                >
                  {d.title}
                </button>
              ))}
            </div>
          ) : null}
          {doc ? (
            <div className="ui-smap__srchead">
              <span className="ui-smap__srclogo" aria-hidden="true">{doc.source?.logo ?? (doc.source?.name ?? doc.title)[0]?.toUpperCase()}</span>
              <span className="ui-smap__srctitle">{doc.title}</span>
              {doc.meta ? <span className="ui-smap__srcmeta">{doc.meta}</span> : null}
            </div>
          ) : null}
          <div className="ui-smap__text" ref={textRef}>
            {doc && start >= 0 ? (
              <>
                {doc.text.slice(0, start)}
                <mark ref={hotRef} className="ui-smap__hot">{doc.text.slice(start, end)}</mark>
                {doc.text.slice(end)}
              </>
            ) : (
              doc?.text
            )}
          </div>
        </div>
        <div className="ui-smap__fieldcol">
          <div className="ui-smap__fieldshead">{words.fields}</div>
          <div className="ui-smap__fields">
            {doc?.fields.map((f, i) => {
              const isSel = sel === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={cn("ui-smap__field", isSel && "ui-smap__field--sel")}
                  aria-pressed={isSel}
                  onClick={() => {
                    setHeld(true);
                    setSel(isSel ? null : f.id);
                    onSelect?.(isSel ? null : f, doc);
                  }}
                >
                  <span className="ui-smap__flabel">
                    {f.label}
                    <span className="ui-smap__ftype">{f.type}</span>
                  </span>
                  {i < filled ? (
                    <span className="ui-smap__fval" title={f.flag ? words.wrong(String(f.flag.fixed ?? "—")) : undefined}>
                      {f.flag ? (
                        <>
                          <del className="ui-smap__fvalstrike">{f.value ?? "—"}</del>
                          <span className="ui-smap__fvalfixed">{f.flag.fixed ?? "—"}</span>
                        </>
                      ) : (
                        (f.value ?? "—")
                      )}
                    </span>
                  ) : (
                    <span className="ui-smap__skel" style={{ padding: 0 }} role="img" aria-label={words.reading}>
                      <span className="ui-smap__skelbar" />
                    </span>
                  )}
                  {f.quote || !f.from ? (
                    <span className="ui-smap__fbadge">
                      {quoteAt(f) >= 0 ? (
                        <>
                          <Quote aria-hidden="true" />
                          {words.quote}
                        </>
                      ) : f.quote ? (
                        words.notFound
                      ) : (
                        words.noSource
                      )}
                    </span>
                  ) : (
                    <span />
                  )}
                  {f.from ? (
                    <span className="ui-smap__origin">
                      <span className="ui-smap__originlogo" aria-hidden="true">{f.from.logo ?? f.from.source[0]?.toUpperCase()}</span>
                      <span className="ui-smap__originname">{f.from.source}</span>
                      {f.from.call ? <span className="ui-smap__origincall">{f.from.call}</span> : null}
                      {f.from.record ? <span>· {f.from.record}</span> : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="ui-smap__foot">
        {doc ? words.fieldCount(total) : ""}
        <span style={{ marginLeft: "auto" }}>{words.docCount(docs.length)} · {model.name}</span>
      </div>
    </div>
  );
}
