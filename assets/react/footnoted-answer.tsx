"use client";

import { useState, type ReactNode } from "react";

// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const Icon = ({ d, size, className }: { d: string; size?: number; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ArrowUpRight = (p: { size?: number; className?: string }) => <Icon {...p} d="M7 17 17 7M8 7h9v9" />;
const X = (p: { size?: number; className?: string }) => <Icon {...p} d="M18 6 6 18M6 6l12 12" />;

export type CitedSegment = {
  /** The sentence text. Spaces at the edges stay outside the highlight. */
  text: string;
  /** Source ids this sentence cites — one marker chip each. */
  cite?: string[];
  /** Start a new paragraph at this segment. */
  paragraph?: boolean;
};

export type CitedSource = {
  /** Id referenced by `CitedSegment.cite`. */
  id: string;
  title: string;
  site: string;
  url?: string;
  date?: string;
  /** Quoted passage shown in the preview. */
  quote?: string;
  /** Substrings of `quote` marked as the matching passage. */
  highlight?: string[];
  icon?: ReactNode;
};

export type CitedLabels = {
  sources: (count: number) => string;
  pagesRead: (count: number) => string;
  source: (n: number | undefined, site: string) => string;
  close: string;
  open: string;
};

const LABELS: CitedLabels = {
  sources: (count) => `${count} ${count === 1 ? "source" : "sources"}`,
  pagesRead: (count) => `${count} pages read`,
  source: (n, site) => `Source ${n}: ${site}`,
  close: "Close preview",
  open: "Open source",
};

export type FootnotedAnswerProps = {
  /** The answer, in order. */
  segments: CitedSegment[];
  /** Sources, numbered in this order. */
  sources: CitedSource[];
  /** Pages read while searching — shown in the head. */
  pagesRead?: number;
  /** Id of the source whose preview is open at first. */
  defaultOpen?: string;
  /** Called by "Open source". With it the link does not navigate on its own. */
  onOpenSource?: (source: CitedSource) => void;
  /** Called when a preview opens, switches or closes. */
  onPreviewChange?: (id: string | null) => void;
  /** A button on the tray, e.g. Follow up. */
  action?: { label: string; onClick: () => void };
  /** Replaces the built-in English text. */
  labels?: Partial<CitedLabels>;
  className?: string;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Split `quote` on its highlight substrings and wrap the matches in marks. */
function renderQuote(quote: string, highlight: string[] | undefined, keyBase: string) {
  if (!highlight?.length) return [quote];
  const pattern = new RegExp(`(${highlight.map(escapeRegExp).join("|")})`, "gi");
  return quote.split(pattern).map((part, index) =>
    highlight.some((word) => word.toLowerCase() === part.toLowerCase()) ? (
      <mark key={`${keyBase}-${index}`} className="ui-ca__mark">{part}</mark>
    ) : (
      <span key={`${keyBase}-${index}`}>{part}</span>
    ),
  );
}

export function FootnotedAnswer({
  segments,
  sources,
  pagesRead,
  defaultOpen,
  onOpenSource,
  onPreviewChange,
  action,
  labels,
  className,
}: FootnotedAnswerProps) {
  const text = { ...LABELS, ...labels };
  const [openId, setOpenId] = useState<string | null>(defaultOpen ?? null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const activeId = hoverId ?? openId;
  const activeSource = sources.find((source) => source.id === activeId) ?? null;
  const number = new Map(sources.map((source, index) => [source.id, index + 1]));

  const setPreview = (id: string | null) => {
    setOpenId(id);
    onPreviewChange?.(id);
  };

  const togglePreview = (id: string) => setPreview(openId === id ? null : id);

  // Group segments into paragraphs.
  const paragraphs: CitedSegment[][] = [];
  for (const segment of segments) {
    if (segment.paragraph || paragraphs.length === 0) paragraphs.push([segment]);
    else paragraphs[paragraphs.length - 1].push(segment);
  }

  return (
    <>
      <style href="ui-cited-answer" precedence="default">{CA_CSS}</style>
      <div className={cn("ui-ca", className)}>
        <div className="ui-ca__head">
          <p className="ui-ca__meta">
            {text.sources(sources.length)}
            {pagesRead ? <span className="ui-ca__meta-dot"> · </span> : null}
            {pagesRead ? text.pagesRead(pagesRead) : null}
          </p>
          {action ? (
            <button type="button" className="ui-ca__action" onClick={action.onClick}>
              {action.label}
            </button>
          ) : null}
        </div>
        <div className="ui-ca__body">
          {paragraphs.map((group, groupIndex) => (
            <p key={groupIndex} className="ui-ca__para">
              {group.map((segment, index) => {
                const trimmed = segment.text.trim();
                const lit = activeId !== null && (segment.cite ?? []).includes(activeId);
                return (
                  <span
                    key={index}
                    className={cn("ui-ca__seg", lit && "ui-ca__seg--lit")}
                    onMouseEnter={() => setHoverId((segment.cite ?? [])[0] ?? null)}
                    onMouseLeave={() => setHoverId(null)}
                  >
                    {trimmed}
                    {(segment.cite ?? []).map((id) => (
                      <button
                        key={id}
                        type="button"
                        className={cn("ui-ca__cite", openId === id && "ui-ca__cite--on")}
                        aria-expanded={openId === id}
                        aria-label={text.source(number.get(id), sources.find((source) => source.id === id)?.site ?? "")}
                        onMouseEnter={() => setHoverId(id)}
                        onMouseLeave={() => setHoverId(null)}
                        onClick={() => togglePreview(id)}
                      >
                        {number.get(id)}
                      </button>
                    ))}
                    {index < group.length - 1 ? " " : null}
                  </span>
                );
              })}
            </p>
          ))}
        </div>
        {activeSource ? (
          <div className="ui-ca__tray">
            <div className="ui-ca__card">
              <div className="ui-ca__card-top">
                <div className="ui-ca__card-site">
                  <span className="ui-ca__card-favicon" aria-hidden="true">
                    {activeSource.icon ?? activeSource.site.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="ui-ca__card-title">{activeSource.title}</p>
                    <p className="ui-ca__card-meta">
                      {activeSource.site}
                      {activeSource.date ? ` · ${activeSource.date}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="ui-ca__card-close"
                  aria-label={text.close}
                  onClick={() => setPreview(null)}
                >
                  <X size={14} />
                </button>
              </div>
              {activeSource.quote ? (
                <blockquote className="ui-ca__card-quote">
                  {renderQuote(activeSource.quote, activeSource.highlight, activeSource.id)}
                </blockquote>
              ) : null}
              {activeSource.url ? (
                <a
                  className="ui-ca__card-open"
                  href={activeSource.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={
                    onOpenSource
                      ? (event) => {
                          event.preventDefault();
                          onOpenSource(activeSource);
                        }
                      : undefined
                  }
                >
                  {text.open}
                  <ArrowUpRight size={13} />
                </a>
              ) : onOpenSource ? (
                <button type="button" className="ui-ca__card-open" onClick={() => onOpenSource(activeSource)}>
                  {text.open}
                  <ArrowUpRight size={13} />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

const CA_CSS = `
.ui-ca, .ui-ca * { box-sizing: border-box; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ca {
  --ui-ca-ink: var(--jk-ink, #18181b);
  --ui-ca-muted: var(--jk-sub, #61666a);
  --ui-ca-faint: var(--jk-hint, #676b6f);
  --ui-ca-surface: var(--jk-surface, #fff);
  --ui-ca-fill: var(--jk-fill, #f6f6f7);
  --ui-ca-border: var(--jk-line-strong, #dfe1e3);
  --ui-ca-line: var(--jk-line, #ececed);
  --ui-ca-accent: var(--jk-primary-text, #0a7d17);
  --ui-ca-accent-fill: var(--jk-primary, #0abe3a);
  --ui-ca-accent-soft: var(--jk-primary-tint, #e6f8e8);
  --ui-ca-on-accent: var(--jk-on-primary, #fff);
  --ui-ca-mark: var(--jk-warm-tint, #fff3d6);
  --ui-ca-focus: var(--jk-focus, #0a7d17);
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 1px solid var(--ui-ca-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-ca-surface);
  padding: 12px 12px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  color: var(--ui-ca-ink);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ca {
  --ui-ca-ink: var(--jk-ink, #f4f4f5);
  --ui-ca-muted: var(--jk-sub, #a1a1aa);
  --ui-ca-faint: var(--jk-hint, #8e949a);
  --ui-ca-surface: var(--jk-surface, #1b1c1f);
  --ui-ca-fill: var(--jk-fill, #242528);
  --ui-ca-border: var(--jk-line-strong, #393c40);
  --ui-ca-line: var(--jk-line, #2e2f33);
  --ui-ca-accent: var(--jk-primary-text, #64c563);
  --ui-ca-accent-fill: var(--jk-primary, #0abe3a);
  --ui-ca-accent-soft: var(--jk-primary-tint, #1f3322);
  --ui-ca-on-accent: var(--jk-on-primary, #fff);
  --ui-ca-mark: var(--jk-warm-tint, #332a12);
  --ui-ca-focus: var(--jk-focus, #64c563);
}
.ui-ca__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ui-ca__meta { margin: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 500; color: var(--ui-ca-muted); }
.ui-ca__meta-dot { color: var(--ui-ca-faint); }
.ui-ca .ui-ca__action {
  border: 1px solid var(--ui-ca-border);
  background: var(--ui-ca-surface);
  color: var(--ui-ca-ink);
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 550;
  min-height: 24px;
  padding: 0 10px;
  border-radius: var(--jk-radius-pill, 999px);
  cursor: pointer;
}
.ui-ca .ui-ca__action:hover { border-color: var(--ui-ca-accent); color: var(--ui-ca-accent); }
.ui-ca__body { display: flex; flex-direction: column; gap: 8px; }
.ui-ca__para { margin: 0; font-size: var(--jk-text-ui, 13.5px); line-height: 1.7; }
.ui-ca__seg { border-radius: 4px; transition: background-color 140ms ease; }
.ui-ca__seg--lit { background: var(--ui-ca-accent-soft); }
.ui-ca .ui-ca__cite {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  margin: 0 2px;
  padding: 0 6px;
  vertical-align: 1px;
  border: 1px solid var(--ui-ca-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-ca-fill);
  color: var(--ui-ca-muted);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: border-color 140ms ease, color 140ms ease, background-color 140ms ease;
}
.ui-ca .ui-ca__cite:hover { border-color: var(--ui-ca-accent); color: var(--ui-ca-accent); }
.ui-ca .ui-ca__cite--on, .ui-ca .ui-ca__cite--on:hover { background: var(--ui-ca-accent-fill); border-color: transparent; color: var(--ui-ca-on-accent); }
.ui-ca .ui-ca__action:focus-visible, .ui-ca .ui-ca__cite:focus-visible, .ui-ca .ui-ca__card-close:focus-visible, .ui-ca .ui-ca__card-open:focus-visible { outline: 2px solid var(--ui-ca-focus); outline-offset: 1px; }
.ui-ca__tray {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-top: 1px solid var(--ui-ca-line);
  padding-top: 12px;
}
.ui-ca__card {
  position: relative;
  border: 1px solid var(--ui-ca-line);
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-ca-fill);
  padding: 8px 12px;
}
.ui-ca__card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.ui-ca__card-site { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ui-ca__card-favicon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: var(--jk-radius-xs, 6px);
  border: 1px solid var(--ui-ca-line);
  background: var(--ui-ca-surface);
  color: var(--ui-ca-accent);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 700;
}
.ui-ca__card-title {
  margin: 0;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  color: var(--ui-ca-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui-ca .ui-ca__card-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  background: none;
  color: var(--ui-ca-muted);
  cursor: pointer;
  padding: 0 0;
  border-radius: var(--jk-radius-xs, 6px);
}
.ui-ca .ui-ca__card-close:hover { background: var(--ui-ca-surface); color: var(--ui-ca-ink); }
.ui-ca__card-meta { margin: 1px 0 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-ca-muted); }
.ui-ca__card-quote {
  margin: 10px 0 0;
  padding: 6px 10px;
  
  border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-ca-surface);
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1.65;
  color: var(--ui-ca-ink);
}
.ui-ca__mark {
  background: var(--ui-ca-mark);
  color: inherit;
  border-radius: 3px;
  padding: 0 3px;
}
.ui-ca .ui-ca__card-open {
  margin-top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: none;
  padding: 0 0;
  min-height: 24px;
  text-decoration: none;
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  font-weight: 600;
  color: var(--ui-ca-accent);
  cursor: pointer;
}
.ui-ca .ui-ca__card-open:hover { text-decoration: underline; }
@media (prefers-reduced-motion: reduce) {
  .ui-ca__seg, .ui-ca .ui-ca__cite { transition: none; }
}
`;