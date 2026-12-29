"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ChevronLeft = (props: IconProps) => <Icon {...props}><path d="m15 18-6-6 6-6" /></Icon>;
const ChevronRight = (props: IconProps) => <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export interface RerankChunk {
  id: string;
  title: string;
  snippet?: string;
  source?: { name: string };
  /** Vector search score, 0–1 — sets the order they come in. */
  similarity: number;
  /** Reranker score, 0–1 — sets the order they end in. */
  relevance: number;
}

export interface RerankQuery {
  id: string;
  query: string;
  chunks: RerankChunk[];
  /** Overrides the prop for this question. */
  topK?: number;
}

export interface RerankModel {
  id: string;
  name: string;
  /** Defaults to "Reranker". */
  subtitle?: string;
}

export type RankChangesProps = {
  /** One question each — several play one after the other until the reader picks one. */
  queries: RerankQuery[];
  model: RerankModel;
  /** How many chunks go into the prompt — default 3. */
  topK?: number;
  /** Score one by one and move them — default true. Off, or with reduced motion, the final order is there from the start. */
  autoPlay?: boolean;
  labels?: Partial<RankChangesLabels>;
  className?: string;
};

function rklHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rklPixelRows(seed: string): boolean[] {
  let h = rklHash(seed);
  const rows: boolean[] = [];
  for (let i = 0; i < 25; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    rows.push((h & 3) !== 0);
  }
  return rows;
}

const RKL_CSS = `
.ui-rkl, .ui-rkl * { box-sizing: border-box; }
:where(.ui-rkl :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rkl {
  width: 100%;
  --ui-rkl-surface: var(--jk-surface, #ffffff);
  --ui-rkl-border: var(--jk-line-strong, #e4e4e7);
  --ui-rkl-ink: var(--jk-ink, #18181b);
  --ui-rkl-muted: var(--jk-sub, #71717a);
  --ui-rkl-focus: var(--jk-focus, #2563eb);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rkl {
  --ui-rkl-surface: var(--jk-surface, #18181b);
  --ui-rkl-border: var(--jk-line-strong, #3f3f46);
  --ui-rkl-ink: var(--jk-ink, #fafafa);
  --ui-rkl-muted: var(--jk-sub, #a1a1aa);
  --ui-rkl-focus: var(--jk-focus, #60a5fa);
}
.ui-rkl {
  --ui-rkl-rel-bg: color-mix(in srgb, var(--ui-rkl-focus) 75%, var(--ui-rkl-surface));
  --ui-rkl-kept-bg: color-mix(in srgb, var(--ui-rkl-muted) 8%, transparent);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rkl-ink); font-size: var(--jk-text-small, 12.5px);
  max-width: 640px;
  width: 100%;
  container-type: inline-size;
}
.ui-rkl__card {
  border: 1px solid var(--ui-rkl-border); border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-rkl-surface); overflow: hidden;
}
.ui-rkl__head { display: flex; align-items: center; gap: 7px; padding: 7px 12px 6px; }
.ui-rkl__mark { display: grid; grid-template-columns: repeat(5, 3px); gap: 1px; flex: none; }
.ui-rkl__px { width: 3px; height: 3px; }
.ui-rkl__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rkl__sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-rkl-muted); }
.ui-rkl__nav { margin-left: auto; display: inline-flex; align-items: center; gap: 2px; }
.ui-rkl .ui-rkl__navbtn {
  width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rkl-border);
  background: none; cursor: pointer; display: inline-flex; align-items: center;
  justify-content: center; color: var(--ui-rkl-muted);
}
.ui-rkl .ui-rkl__navbtn:hover { color: var(--ui-rkl-ink); background: var(--ui-rkl-kept-bg); }
.ui-rkl .ui-rkl__navbtn:focus-visible { outline: 2px solid var(--ui-rkl-focus); outline-offset: 1px; }
.ui-rkl .ui-rkl__navbtn:disabled { opacity: 0.4; cursor: default; }
.ui-rkl__qbar {
  padding: 6px 12px; border-top: 1px solid var(--ui-rkl-border);
  border-bottom: 1px solid var(--ui-rkl-border);
  background: var(--ui-rkl-kept-bg); font-size: var(--jk-text-caption, 11px); font-weight: 600;
}
.ui-rkl__qmeta { font-size: var(--jk-text-caption, 11px); font-weight: 500; color: var(--ui-rkl-muted); }
.ui-rkl__list { list-style: none; margin: 0; display: flex; flex-direction: column; padding: 4px 7px 7px; gap: 3px; }
.ui-rkl__chunk {
  display: flex; align-items: center; gap: 7px; padding: 5px 7px; border-radius: var(--jk-radius-s, 8px);
  transition: background 0.25s ease;
}
.ui-rkl__chunk--in { background: var(--ui-rkl-kept-bg); }
.ui-rkl__chunk--out { color: var(--ui-rkl-muted); }
.ui-rkl__rank {
  width: 18px; text-align: center; flex: none; font-size: var(--jk-text-caption, 11px); font-weight: 700;
  color: var(--ui-rkl-muted); font-variant-numeric: tabular-nums;
}
.ui-rkl__body { min-width: 0; flex: 1; }
.ui-rkl__title { display: block; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-rkl__snip { display: block;
  font-size: var(--jk-text-caption, 11px); color: var(--ui-rkl-muted); overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap;
}
.ui-rkl__src { font-size: var(--jk-text-caption, 11px); color: var(--ui-rkl-muted); flex: none; }
.ui-rkl__scores { display: flex; flex-direction: column; gap: 3px; flex: none; width: 142px; }
.ui-rkl__score { display: flex; align-items: center; gap: 4px; }
.ui-rkl__skind { font-size: var(--jk-text-caption, 11px); width: 46px; color: var(--ui-rkl-muted); flex: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rkl__strack { flex: 1; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ui-rkl-muted) 16%, transparent); overflow: hidden; }
.ui-rkl__sfill { display: block; height: 100%; border-radius: 2px; background: var(--ui-rkl-muted); transition: width 0.4s ease; }
.ui-rkl__sfill--rel { background: var(--ui-rkl-rel-bg); }
.ui-rkl__sval { font-size: var(--jk-text-caption, 11px); width: 26px; text-align: right; color: var(--ui-rkl-muted); font-variant-numeric: tabular-nums; }
.ui-rkl__cut {
  display: flex; align-items: center; gap: 6px; padding: 0 7px; margin: 3px 0;
  font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-rkl-muted);
}
.ui-rkl__cutline { flex: 1; border-top: 1.5px dashed color-mix(in srgb, var(--ui-rkl-muted) 45%, transparent); }
.ui-rkl__empty { padding: 8px 12px; font-size: var(--jk-text-caption, 11px); color: var(--ui-rkl-muted); }
@container (max-width: 460px) {
  .ui-rkl__chunk { flex-wrap: wrap; }
  .ui-rkl__scores { width: 100%; padding-left: 27px; }
  .ui-rkl__src { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-rkl__chunk, .ui-rkl__sfill { transition: none; }
}
`;

/** Every text the component writes itself. */
export type RankChangesLabels = {
  subtitle: string;
  search: string;
  rerank: string;
  cut: (n: number) => string;
  chunks: (n: number) => string;
  previous: string;
  next: string;
  empty: string;
};

const LABELS: RankChangesLabels = {
  subtitle: "Reranker",
  search: "Search",
  rerank: "Rerank",
  cut: (n) => `Top ${n} go into the prompt`,
  chunks: (n) => `${n} ${n === 1 ? "chunk" : "chunks"}`,
  previous: "Previous question",
  next: "Next question",
  empty: "Nothing to rank yet",
};

const share = (score: number) => Math.min(1, Math.max(0, Number.isFinite(score) ? score : 0));

export function RankChanges({
  queries,
  model,
  topK = 3,
  autoPlay = true,
  labels,
  className,
}: RankChangesProps) {
  const words = { ...LABELS, ...labels };
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState(false);
  const [still] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const playing = autoPlay && !still;
  const index = Math.min(at, Math.max(0, queries.length - 1));
  const q = queries.at(index);
  const id = q?.id;
  const [step, setStep] = useState({ id, n: 0 });
  if (step.id !== id) setStep({ id, n: 0 });

  const found = [...(q?.chunks ?? [])].sort((a, b) => share(b.similarity) - share(a.similarity));
  const n = step.id === id ? step.n : 0;
  const sorted = !playing || n > found.length;
  const order = sorted ? [...found].sort((a, b) => share(b.relevance) - share(a.relevance)) : found;
  const scored = new Set((playing ? found.slice(0, n) : found).map((c) => c.id));
  const keep = Math.min(Math.max(0, q?.topK ?? topK), found.length);
  const more = !picked && index < queries.length - 1;

  useEffect(() => {
    if (!playing || (sorted && !more)) return;
    const timer = window.setTimeout(
      () => (sorted ? setAt(index + 1) : setStep((old) => ({ ...old, n: old.n + 1 }))),
      sorted ? 3200 : n === 0 ? 450 : 780,
    );
    return () => window.clearTimeout(timer);
  }, [playing, sorted, more, index, n]);

  const listRef = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<string, number>());
  const sequence = order.map((c) => c.id).join("\n");
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    for (const el of listRef.current?.querySelectorAll<HTMLElement>("[data-chunk]") ?? []) {
      const key = el.dataset.chunk ?? "";
      const old = tops.current.get(key);
      next.set(key, el.offsetTop);
      if (playing && old !== undefined && old !== el.offsetTop) el.animate?.([{ transform: `translateY(${old - el.offsetTop}px)` }, { transform: "none" }], { duration: 420, easing: "ease" });
    }
    tops.current = next;
  }, [sequence, playing]);

  const go = (to: number) => {
    setPicked(true);
    setAt(to);
  };
  const bar = (kind: string, value: number | null) => (
    <span className="ui-rkl__score">
      <span className="ui-rkl__skind" title={kind}>{kind}</span>
      <span className="ui-rkl__strack">
        <span className={cn("ui-rkl__sfill", kind === words.rerank && "ui-rkl__sfill--rel")} style={{ width: `${Math.round((value ?? 0) * 100)}%` }} />
      </span>
      <span className="ui-rkl__sval">{value === null ? "—" : value.toFixed(2)}</span>
    </span>
  );

  return (
    <div className={cn("ui-rkl", className)}>
      <style href="ui-rkl" precedence="default">{RKL_CSS}</style>
      <div className="ui-rkl__card">
        <div className="ui-rkl__head">
          <span className="ui-rkl__mark" aria-hidden="true">
            {rklPixelRows(model.id).map((on, i) => (
              <span key={i} className="ui-rkl__px" style={{ background: on ? "var(--ui-rkl-ink)" : "color-mix(in srgb, var(--ui-rkl-ink) 14%, transparent)" }} />
            ))}
          </span>
          <span>
            <span className="ui-rkl__name">{model.name}</span>
            <span className="ui-rkl__sub"> · {model.subtitle ?? words.subtitle}</span>
          </span>
          {queries.length > 1 && (
            <span className="ui-rkl__nav">
              <button type="button" className="ui-rkl__navbtn" aria-label={words.previous} disabled={index === 0} onClick={() => go(index - 1)}>
                <ChevronLeft size={13} aria-hidden="true" />
              </button>
              <button type="button" className="ui-rkl__navbtn" aria-label={words.next} disabled={index === queries.length - 1} onClick={() => go(index + 1)}>
                <ChevronRight size={13} aria-hidden="true" />
              </button>
            </span>
          )}
        </div>
        {q ? (
          <div className="ui-rkl__qbar">
            {q.query}{" "}
            <span className="ui-rkl__qmeta">
              {queries.length > 1 ? `${index + 1}/${queries.length} · ` : ""}
              {words.chunks(found.length)}
            </span>
          </div>
        ) : null}
        {found.length === 0 ? <div className="ui-rkl__empty">{words.empty}</div> : null}
        <ol className="ui-rkl__list" ref={listRef}>
          {order.map((c, i) => (
            <Fragment key={c.id}>
              {sorted && i === keep ? (
                <li className="ui-rkl__cut">
                  <span>{words.cut(keep)}</span>
                  <span className="ui-rkl__cutline" />
                </li>
              ) : null}
              <li className={cn("ui-rkl__chunk", sorted && (i < keep ? "ui-rkl__chunk--in" : "ui-rkl__chunk--out"))} data-chunk={c.id}>
                <span className="ui-rkl__rank">{i + 1}</span>
                <span className="ui-rkl__body">
                  <span className="ui-rkl__title" title={c.title}>{c.title}</span>
                  {c.snippet && <span className="ui-rkl__snip">{c.snippet}</span>}
                </span>
                {c.source?.name && <span className="ui-rkl__src">{c.source.name}</span>}
                <span className="ui-rkl__scores">
                  {bar(words.search, share(c.similarity))}
                  {bar(words.rerank, scored.has(c.id) ? share(c.relevance) : null)}
                </span>
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
    </div>
  );
}
