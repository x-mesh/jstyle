"use client";

import { type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** A source the research agent found. */
export interface ResearchSource {
  id: string;
  title: string;
  domain: string;
  logo?: ReactNode;
  /** True when the logo is a whole app icon that fills the tile. */
  full?: boolean;
  color?: string;
  status: "queued" | "reading" | "read" | "skipped";
  quote?: string;
  mark?: string;
  sections?: string[];
}

/** A section of the report taking shape. */
export interface ResearchSection {
  id: string;
  title: string;
  status: "queued" | "writing" | "done";
  summary?: string;
  words?: number;
  cites?: string[];
  deeper?: boolean;
}

interface ResearchAgent {
  id: string;
  name: string;
  model?: string;
  logo?: ReactNode;
}

interface ResearchTrackerProps {
  /** What the agent was asked — names the region for screen readers. */
  question: string;
  sources: ResearchSource[];
  sections: ResearchSection[];
  agent: ResearchAgent;
  /** Seconds since it started — shown as a clock while it runs. */
  elapsed: number;
  status?: "running" | "done" | "stopped";
  onStop?: () => void;
  onDeeper?: (sectionId: string) => void;
  onOpen?: () => void;
  rows?: number;
  labels?: Partial<DeepResearchLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type DeepResearchLabels = {
  region: (question: string) => string;
  done: string;
  stopped: string;
  sources: Record<ResearchSource["status"], string>;
  words: (n: number) => string;
  deeperTag: string;
  deeper: string;
  stop: string;
  open: string;
  time: (ms: number) => string;
};

const LABELS: DeepResearchLabels = {
  region: (question) => `Deep research: ${question}`,
  done: "Ready",
  stopped: "Stopped",
  sources: { queued: "queued", reading: "reading", read: "read", skipped: "skipped" },
  words: (n) => `${n.toLocaleString("en")} words`,
  deeperTag: "Deeper",
  deeper: "Dig deeper",
  stop: "Stop",
  open: "Open report",
  time: (ms) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`,
};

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

function AgentMark({ id }: { id: string }) {
  const cells = markCells(id);
  return (
    <span className="ui-rsh__mark" aria-hidden>
      {cells.map((on, i) => (
        <span key={i} className={on ? "ui-rsh__mc ui-rsh__mc--on" : "ui-rsh__mc"} />
      ))}
    </span>
  );
}

const RSH_CSS = `
.ui-rsh, .ui-rsh * { box-sizing: border-box; }
:where(.ui-rsh :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rsh {
  width: 100%;
  --ui-rsh-surface: var(--jk-surface, #ffffff);
  --ui-rsh-border: var(--jk-line-strong, #e4e4e7);
  --ui-rsh-ink: var(--jk-ink, #18181b);
  --ui-rsh-muted: var(--jk-sub, #71717a);
  --ui-rsh-blue: var(--jk-blue, #2563eb);
  --ui-rsh-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-rsh-green: var(--jk-green-text, #15803d);
  --ui-rsh-red: var(--jk-red-text, #c81e1e);
  --ui-rsh-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-rsh-green-fill: var(--jk-green, #0abe3a);
  --ui-rsh-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rsh {
  --ui-rsh-surface: var(--jk-surface, #18181b);
  --ui-rsh-border: var(--jk-line-strong, #3f3f46);
  --ui-rsh-ink: var(--jk-ink, #fafafa);
  --ui-rsh-muted: var(--jk-sub, #a1a1aa);
  --ui-rsh-blue: var(--jk-blue, #60a5fa);
  --ui-rsh-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-rsh-green: var(--jk-green-text, #4ade80);
  --ui-rsh-red: var(--jk-red-text, #f87171);
  --ui-rsh-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-rsh-green-fill: var(--jk-green, #0abe3a);
  --ui-rsh-red-fill: var(--jk-red, #f44712);
}
.ui-rsh {
  border: 1px solid var(--ui-rsh-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-rsh-surface);
  color: var(--ui-rsh-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden; container-type: inline-size;
}
.ui-rsh__bar {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px;
  border-bottom: 1px solid var(--ui-rsh-border);
}
.ui-rsh__agent { display: inline-flex; align-items: center; gap: 5px; font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rsh__mark { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; width: 14px; height: 14px; }
.ui-rsh__mc { border-radius: 1px; background: var(--ui-rsh-border); }
.ui-rsh__mc--on { background: var(--ui-rsh-blue); }
.ui-rsh__tag {
  font-size: var(--jk-text-caption, 11px); padding: 1.5px 6px; border-radius: var(--jk-radius-pill, 999px);
  border: 1px solid var(--ui-rsh-border); color: var(--ui-rsh-muted);
}
.ui-rsh__status { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font-size: var(--jk-text-caption, 11px); color: var(--ui-rsh-muted); }
.ui-rsh__dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ui-rsh-blue); animation: ui-rsh-pulse 1.6s ease-in-out infinite; }
@keyframes ui-rsh-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.ui-rsh__grid { display: grid; grid-template-columns: minmax(240px, 320px) 1fr; gap: 10px; padding: 10px 12px; }
@container (max-width: 560px) { .ui-rsh__grid { grid-template-columns: minmax(0, 1fr); } }
.ui-rsh__srcs { display: flex; flex-direction: column; gap: 6px; overflow-y: auto; padding-right: 2px; }
.ui-rsh__src {
  display: flex; gap: 7px; align-items: flex-start; padding: 6px 8px;
  border: 1px solid var(--ui-rsh-border); border-radius: var(--jk-radius, 10px); background: var(--ui-rsh-surface);
}
.ui-rsh__tile {
  flex: none; width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--ui-rsh-border); background: var(--ui-rsh-surface);
}
.ui-rsh__tile svg, .ui-rsh__tile img { width: 100%; height: 100%; display: block; }
.ui-rsh__letter { color: white; font-size: var(--jk-text-caption, 11px); font-weight: 700; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
.ui-rsh__smeta { flex: 1; min-width: 0; }
.ui-rsh__stitle { font-size: var(--jk-text-small, 12.5px); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-rsh__domain { font-size: var(--jk-text-caption, 11px); color: var(--ui-rsh-muted); }
.ui-rsh__badge {
  flex: none; align-self: flex-start; font-size: var(--jk-text-caption, 11px); font-weight: 600; text-transform: uppercase;
  letter-spacing: .04em; padding: 2px 6px; border-radius: var(--jk-radius-pill, 999px); border: 0; color: var(--ui-rsh-muted); background: color-mix(in srgb, var(--ui-rsh-muted) 12%, transparent);
}
.ui-rsh__badge--reading { color: var(--ui-rsh-blue);  animation: ui-rsh-pulse 1.6s ease-in-out infinite; background: var(--ui-rsh-blue-tint); }
.ui-rsh__badge--still { animation: none; }
.ui-rsh__badge--read { color: var(--ui-rsh-green); background: var(--ui-rsh-green-tint);  }
.ui-rsh__badge--skipped { text-decoration: line-through;  }
.ui-rsh__quote {
  margin-top: 5px; font-size: var(--jk-text-caption, 11px); line-height: 1.45; color: var(--ui-rsh-muted);
  border-left: 2px solid var(--ui-rsh-border); padding-left: 7px; font-style: italic;
}
.ui-rsh__quote mark { background: color-mix(in srgb, var(--ui-rsh-blue) 22%, transparent); color: inherit; border-radius: 2px; padding: 0 1px; }
.ui-rsh__report { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ui-rsh__sec { border: 1px solid var(--ui-rsh-border); border-radius: var(--jk-radius, 10px); padding: 6px 10px; }
.ui-rsh__sechead { display: flex; align-items: center; gap: 6px; }
.ui-rsh__num {
  flex: none; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px;
  border-radius: 50%; border: 1px solid var(--ui-rsh-border); font-size: var(--jk-text-caption, 11px); font-weight: 600; color: var(--ui-rsh-muted);
}
.ui-rsh__sec--done .ui-rsh__num { border-color: color-mix(in srgb, var(--ui-rsh-green-fill) 50%, transparent); color: var(--ui-rsh-green); }
.ui-rsh__sectitle { font-size: var(--jk-text-small, 12.5px); font-weight: 600; }
.ui-rsh__words { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rsh-muted); font-variant-numeric: tabular-nums; }
.ui-rsh__sum { margin-top: 5px; font-size: var(--jk-text-small, 12.5px); line-height: 1.5; color: var(--ui-rsh-muted); }
.ui-rsh__sec--writing .ui-rsh__sum { position: relative; overflow: hidden; }
.ui-rsh__cites { display: flex; margin-top: 6px; }
.ui-rsh__cite {
  width: 18px; height: 18px; border-radius: 5px; overflow: hidden; border: 1px solid var(--ui-rsh-surface);
  margin-left: -6px; background: var(--ui-rsh-surface); display: inline-flex; align-items: center; justify-content: center;
  box-shadow: 0 1px 3px rgba(0,0,0,.12);
}
.ui-rsh__cite:first-child { margin-left: 0; }
.ui-rsh__cite svg, .ui-rsh__cite img { width: 100%; height: 100%; }
.ui-rsh__citeletter { font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-rsh-surface); background: var(--ui-rsh-muted); width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
.ui-rsh .ui-rsh__deeper {
  margin-top: 7px; border: 1px solid var(--ui-rsh-border); border-radius: var(--jk-radius-xs, 6px); background: transparent;
  min-height: 24px; padding: 0 8px; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 500; cursor: pointer; color: inherit;
}
.ui-rsh .ui-rsh__deeper:hover { border-color: var(--ui-rsh-blue); color: var(--ui-rsh-blue); }
.ui-rsh__deepertag {
  font-size: var(--jk-text-caption, 11px); font-weight: 600; text-transform: uppercase; letter-spacing: .04em;
  padding: 1.5px 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-rsh-blue-tint); color: var(--ui-rsh-blue);
}
.ui-rsh__foot { display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding: 7px 12px; border-top: 1px solid var(--ui-rsh-border); }
.ui-rsh .ui-rsh__btn {
  border: 1px solid var(--ui-rsh-border); border-radius: var(--jk-radius-xs, 6px); background: transparent; min-height: 24px; padding: 0 10px;
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 500; cursor: pointer; color: inherit;
}
.ui-rsh .ui-rsh__btn:hover { border-color: var(--ui-rsh-ink); }
.ui-rsh .ui-rsh__btn--danger { color: var(--ui-rsh-red); border-color: color-mix(in srgb, var(--ui-rsh-red-fill) 40%, transparent); }
.ui-rsh .ui-rsh__btn--danger:hover { border-color: var(--ui-rsh-red-fill); }
.ui-rsh__shim { animation: ui-rsh-shim 1.4s ease-in-out infinite; }
@keyframes ui-rsh-shim { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
@media (prefers-reduced-motion: reduce) {
  .ui-rsh__dot, .ui-rsh__badge--reading, .ui-rsh__shim { animation: none; }
}
`;

function SourceTile({ src }: { src: ResearchSource }) {
  if (src.logo !== undefined) {
    return (
      <span className={cn("ui-rsh__tile", src.full === true && "ui-rsh__tile--full")}>
        {src.logo}
      </span>
    );
  }
  if (src.color !== undefined) {
    return (
      <span className="ui-rsh__tile" style={{ background: src.color, border: "none" }}>
        <span className="ui-rsh__letter">{src.domain.charAt(0).toUpperCase()}</span>
      </span>
    );
  }
  return (
    <span className="ui-rsh__tile">
      <span className="ui-rsh__letter" style={{ color: "var(--ui-rsh-muted)" }}>
        {src.domain.charAt(0).toUpperCase()}
      </span>
    </span>
  );
}

function quoteParts(quote: string, mark: string | undefined) {
  if (!mark || !quote.includes(mark)) return [quote];
  const parts: string[] = [];
  let rest = quote;
  while (true) {
    const i = rest.indexOf(mark);
    if (i === -1) {
      parts.push(rest);
      break;
    }
    if (i > 0) parts.push(rest.slice(0, i));
    parts.push(`\u0000${mark}\u0000`);
    rest = rest.slice(i + mark.length);
  }
  return parts;
}

export function ResearchTracker({
  question,
  sources,
  sections,
  agent,
  elapsed,
  status = "running",
  onStop,
  onDeeper,
  onOpen,
  rows = 4,
  labels,
  className,
}: ResearchTrackerProps) {
  const text = { ...LABELS, ...labels };
  const srcById = new Map(sources.map((s) => [s.id, s]));
  const live = status === "running";

  return (
    <div className={cn("ui-rsh", className)} role="region" aria-label={text.region(question)}>
      <style href="ui-rsh" precedence="default">{RSH_CSS}</style>
      <div className="ui-rsh__bar">
        <span className="ui-rsh__agent">
          {agent.logo !== undefined ? (
            <span className="ui-rsh__tile" style={{ width: 16, height: 16, borderRadius: 4 }}>{agent.logo}</span>
          ) : (
            <AgentMark id={agent.id} />
          )}
          {agent.name}
        </span>
        {agent.model !== undefined && <span className="ui-rsh__tag">{agent.model}</span>}
        <span className="ui-rsh__status">
          {status === "running" && (
            <>
              <span className="ui-rsh__dot" />
              {text.time(elapsed * 1000)}
            </>
          )}
          {status === "done" && text.done}
          {status === "stopped" && text.stopped}
        </span>
      </div>
      <div className="ui-rsh__grid">
        <div className="ui-rsh__srcs" style={{ minHeight: Math.min(rows, sources.length) * 60, maxHeight: Math.max(460, rows * 68) }}>
          {sources.map((src) => (
            <div key={src.id} className="ui-rsh__src">
              <SourceTile src={src} />
              <div className="ui-rsh__smeta">
                <div className="ui-rsh__stitle">{src.title}</div>
                <div className="ui-rsh__domain">{src.domain}</div>
                {src.quote !== undefined && (
                  <div className={cn("ui-rsh__quote", live && src.status === "reading" && "ui-rsh__shim")}>
                    {quoteParts(src.quote, src.mark).map((p, i) =>
                      p.startsWith("\u0000") ? <mark key={i}>{p.slice(1, -1)}</mark> : <span key={i}>{p}</span>
                    )}
                  </div>
                )}
              </div>
              <span className={`ui-rsh__badge${src.status === "queued" ? "" : ` ui-rsh__badge--${src.status}`}${live ? "" : " ui-rsh__badge--still"}`}>
                {text.sources[src.status]}
              </span>
            </div>
          ))}
        </div>
        <div className="ui-rsh__report">
          {sections.map((sec, i) => {
            const cites = (sec.cites ?? []).map((id) => srcById.get(id)).filter((s): s is ResearchSource => s !== undefined);
            return (
              <div key={sec.id} className={`ui-rsh__sec${sec.status === "done" ? " ui-rsh__sec--done" : sec.status === "writing" ? " ui-rsh__sec--writing" : ""}`}>
                <div className="ui-rsh__sechead">
                  <span className="ui-rsh__num">{sec.status === "done" ? "✓" : i + 1}</span>
                  <span className="ui-rsh__sectitle">{sec.title}</span>
                  {sec.deeper === true && <span className="ui-rsh__deepertag">{text.deeperTag}</span>}
                  {sec.words !== undefined && <span className="ui-rsh__words">{text.words(sec.words)}</span>}
                </div>
                {sec.summary !== undefined && (
                  <div className={cn("ui-rsh__sum", live && sec.status === "writing" && "ui-rsh__shim")}>{sec.summary}</div>
                )}
                {cites.length > 0 && (
                  <div className="ui-rsh__cites">
                    {cites.map((s) => (
                      <span key={s.id} className="ui-rsh__cite" title={s.title}>
                        {s.logo !== undefined ? s.logo : (
                          <span
                            className="ui-rsh__citeletter"
                            style={{ background: s.color ?? "var(--ui-rsh-muted)" }}
                          >
                            {s.domain.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                {onDeeper !== undefined && live && !sec.deeper && (
                  <button type="button" className="ui-rsh__deeper" onClick={() => onDeeper(sec.id)}>
                    {text.deeper}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {(status === "running" ? onStop !== undefined : status === "done" && onOpen !== undefined) && (
        <div className="ui-rsh__foot">
          {status === "running" && onStop !== undefined && (
            <button type="button" className="ui-rsh__btn ui-rsh__btn--danger" onClick={onStop}>
              {text.stop}
            </button>
          )}
          {status === "done" && onOpen !== undefined && (
            <button type="button" className="ui-rsh__btn" onClick={onOpen}>
              {text.open}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
