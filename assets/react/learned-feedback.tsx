"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type MemorySource = { label: string; icon?: ReactNode };

export type MemoryFeedback = {
  id: string;
  text: string;
  author?: string;
  source?: MemorySource;
  at?: string;
  rule?: string;
};

export type MemoryRule = {
  id: string;
  text: string;
  topic?: string;
  color?: string;
  used?: number;
  state?: "new" | "kept";
};

export type LearnedFeedbackAgent = { id: string; name: string; color?: string };

export type LearnedFeedbackProps = {
  feedback: MemoryFeedback[];
  rules: MemoryRule[];
  agent?: LearnedFeedbackAgent;
  onKeep?: (rule: string) => void;
  onForget?: (rule: string) => void;
  limit?: number;
  labels?: Partial<LearnedFeedbackLabels>;
  className?: string;
};

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Every text the component writes itself. */
export type LearnedFeedbackLabels = {
  title: string;
  earlier: (n: number) => string;
  used: (n: number) => string;
  keep: string;
  forget: string;
  rules: string;
  empty: string;
};

const LABELS: LearnedFeedbackLabels = {
  title: "Feedback memory",
  earlier: (n) => `+${n} earlier`,
  used: (n) => `used ${n}×`,
  keep: "Keep",
  forget: "Forget",
  rules: "Rules",
  empty: "No feedback yet",
};

const FBM_PALETTE = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"];

function fbmColor(seed: string, given?: string) {
  return given ?? FBM_PALETTE[hashId(seed) % FBM_PALETTE.length];
}

function pixelRows(seed: string, n: number): boolean[] {
  let h = hashId(seed);
  const out: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    out.push((h & 3) !== 0);
  }
  return out;
}

const FBM_CSS = `
.ui-fbm, .ui-fbm * { box-sizing: border-box; }
:where(.ui-fbm :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-fbm {
  width: 100%;
  --ui-fbm-surface: var(--jk-surface, #ffffff);
  --ui-fbm-border: var(--jk-line-strong, #e4e4e7);
  --ui-fbm-ink: var(--jk-ink, #18181b);
  --ui-fbm-muted: var(--jk-sub, #71717a);
  --ui-fbm-focus: var(--jk-focus, #2563eb);
  --ui-fbm-green: var(--jk-green-text, #15803d);
  --ui-fbm-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-fbm-red: var(--jk-red-text, #c81e1e);
  --ui-fbm-primary: var(--jk-primary, #18181b);
  --ui-fbm-on-primary: var(--jk-on-primary, #ffffff);
  --ui-fbm-green-fill: var(--jk-green, #0abe3a);
  --ui-fbm-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-fbm {
  --ui-fbm-surface: var(--jk-surface, #18181b);
  --ui-fbm-border: var(--jk-line-strong, #3f3f46);
  --ui-fbm-ink: var(--jk-ink, #fafafa);
  --ui-fbm-muted: var(--jk-sub, #a1a1aa);
  --ui-fbm-focus: var(--jk-focus, #60a5fa);
  --ui-fbm-green: var(--jk-green-text, #4ade80);
  --ui-fbm-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-fbm-red: var(--jk-red-text, #f87171);
  --ui-fbm-primary: var(--jk-primary, #fafafa);
  --ui-fbm-on-primary: var(--jk-on-primary, #18181b);
  --ui-fbm-green-fill: var(--jk-green, #0abe3a);
  --ui-fbm-red-fill: var(--jk-red, #f44712);
}
.ui-fbm {
  display: flex; flex-direction: column; gap: 8px;
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-fbm-ink);
}
.ui-fbm__head { display: flex; align-items: center; gap: 6px; }
.ui-fbm__mark {
  display: grid; gap: 1px; padding: 3px;
  border-radius: 5px; border: 1px solid var(--ui-fbm-border);
}
.ui-fbm__px { width: 4px; height: 4px; border-radius: 1px; }
.ui-fbm__name { font-weight: 700; font-size: var(--jk-text-ui, 13.5px); }
.ui-fbm .ui-fbm__earlier { align-self: flex-start; border: 0; background: none; padding: 0 0; font: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-fbm-muted); cursor: pointer; }
.ui-fbm .ui-fbm__earlier:hover { color: var(--ui-fbm-ink); }
.ui-fbm__list { display: flex; flex-direction: column; gap: 6px; }
.ui-fbm__item { display: flex; flex-direction: column; }
.ui-fbm__fb {
  border: 1px solid var(--ui-fbm-border); border-radius: var(--jk-radius-s, 8px);
  background: var(--ui-fbm-surface); padding: 6px 9px;
  display: flex; flex-direction: column; gap: 4px;
}
.ui-fbm__text { font-size: var(--jk-text-small, 12.5px); line-height: 1.5; }
.ui-fbm__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: var(--jk-text-caption, 11px); color: var(--ui-fbm-muted); }
.ui-fbm__source { display: inline-flex; align-items: center; gap: 4px; }
.ui-fbm__srcicon { display: inline-flex; font-size: var(--jk-text-caption, 11px); line-height: 1; }
.ui-fbm__at {
  margin-left: auto; border: 1px solid var(--ui-fbm-border); border-radius: var(--jk-radius-pill, 999px);
  padding: 0 6px; font-size: var(--jk-text-caption, 11px);
}
.ui-fbm__link {
  display: flex; align-items: stretch; gap: 0; margin-left: 18px;
}
.ui-fbm__stem { width: 14px; border-left: 1.5px dashed var(--ui-fbm-border); flex: none; }
.ui-fbm__rule {
  flex: 1; min-width: 0;
  border: 1px solid var(--ui-fbm-border); 
  border-radius: var(--jk-radius-s, 8px); background: var(--ui-fbm-surface);
  padding: 6px 9px; display: flex; flex-direction: column; gap: 4px;
}
.ui-fbm__ruletext { font-size: var(--jk-text-small, 12.5px); font-weight: 550; line-height: 1.45; }
.ui-fbm__rrow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ui-fbm__topic {
  font-size: var(--jk-text-caption, 11px); border-radius: var(--jk-radius-pill, 999px); padding: 1px 6px;
  color: color-mix(in srgb, var(--ui-fbm-accent) 55%, var(--ui-fbm-ink));
  border: 0; background: color-mix(in srgb, var(--ui-fbm-accent) 12%, transparent);
}
.ui-fbm__used { font-size: var(--jk-text-caption, 11px); color: var(--ui-fbm-muted); }
.ui-fbm__acts { margin-left: auto; display: inline-flex; gap: 5px; }
.ui-fbm .ui-fbm__btn {
  font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; cursor: pointer;
  border-radius: var(--jk-radius-xs, 6px); min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-fbm-border); background: transparent; color: var(--ui-fbm-ink);
}
.ui-fbm .ui-fbm__btn:hover { border-color: var(--ui-fbm-primary); color: var(--ui-fbm-focus); }
.ui-fbm .ui-fbm__btn--keep { border-color: var(--ui-fbm-green-fill); color: var(--ui-fbm-green); }
.ui-fbm .ui-fbm__btn--keep:hover { background: var(--ui-fbm-green-tint); }
.ui-fbm .ui-fbm__btn--forget:hover { border-color: var(--ui-fbm-red-fill); color: var(--ui-fbm-red); }
.ui-fbm__section { font-size: var(--jk-text-caption, 11px); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--ui-fbm-muted); }
.ui-fbm__rules { display: flex; flex-direction: column; gap: 6px; }
.ui-fbm__sr {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip-path: inset(50%); white-space: nowrap;
}
`;

export function LearnedFeedback({
  feedback,
  rules,
  agent,
  onKeep,
  onForget,
  limit = 8,
  labels,
  className,
}: LearnedFeedbackProps) {
  const words = { ...LABELS, ...labels };
  const [keptIds, setKeptIds] = useState<Set<string>>(new Set());
  const [goneIds, setGoneIds] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  // Once the host drops a forgotten rule, the same rule may come back later.
  useEffect(() => {
    setGoneIds((prev) => {
      const next = new Set([...prev].filter((id) => rules.some((r) => r.id === id)));
      return next.size === prev.size ? prev : next;
    });
  }, [rules]);

  const ag = agent ?? { id: words.title, name: words.title };
  const markColor = fbmColor(ag.id, ag.color);
  const px = pixelRows(ag.id, 5);

  function ruleById(id: string) {
    return rules.find((r) => r.id === id);
  }

  function ruleState(id: string): "new" | "kept" | "forgotten" {
    if (goneIds.has(id)) return "forgotten";
    if (keptIds.has(id)) return "kept";
    return ruleById(id)?.state ?? "kept";
  }

  function keep(id: string) {
    onKeep?.(id);
    setKeptIds((prev) => new Set(prev).add(id));
    setGoneIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function forget(id: string) {
    onForget?.(id);
    setGoneIds((prev) => new Set(prev).add(id));
    setKeptIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function renderRule(rule: MemoryRule) {
    const state = ruleState(rule.id);
    const accent = fbmColor(rule.id, rule.color);
    return (
      <div
        key={rule.id}
        className="ui-fbm__rule"
        style={{ "--ui-fbm-accent": accent } as CSSProperties}
      >
        <span className="ui-fbm__ruletext">{rule.text}</span>
        <span className="ui-fbm__rrow">
          {rule.topic !== undefined && (
            <span className="ui-fbm__topic">{rule.topic}</span>
          )}
          {rule.used !== undefined && rule.used > 0 && (
            <span className="ui-fbm__used">{words.used(rule.used)}</span>
          )}
          {((state === "new" && onKeep) || onForget) && (
            <span className="ui-fbm__acts">
              {state === "new" && onKeep && <button
                type="button"
                className="ui-fbm__btn ui-fbm__btn--keep"
                onClick={() => keep(rule.id)}
              >
                {words.keep}
              </button>}
              {onForget && <button
                type="button"
                className="ui-fbm__btn ui-fbm__btn--forget"
                onClick={() => forget(rule.id)}
              >
                {words.forget}
              </button>}
            </span>
          )}
        </span>
      </div>
    );
  }

  const shown = showAll ? feedback : feedback.slice(Math.max(0, feedback.length - limit));
  const earlier = feedback.length - shown.length;
  const linked = new Set<string>();
  for (const f of shown) {
    if (f.rule !== undefined && ruleState(f.rule) !== "forgotten" && ruleById(f.rule)) {
      linked.add(f.rule);
    }
  }
  const orphans = rules.filter(
    (r) => !goneIds.has(r.id) && !linked.has(r.id),
  );

  return (
    <div className={cn("ui-fbm", className)}>
      <style href="ui-fbm" precedence="default">
        {FBM_CSS}
      </style>
      <span className="ui-fbm__sr" role="heading" aria-level={2}>
        {words.title}
      </span>
      <div className="ui-fbm__head">
        <span
          className="ui-fbm__mark"
          style={{ gridTemplateColumns: `repeat(5, 4px)` }}
          aria-hidden="true"
        >
          {px.map((on, i) => (
            <span
              key={i}
              className="ui-fbm__px"
              style={{ background: on ? markColor : "transparent" }}
            />
          ))}
        </span>
        <span className="ui-fbm__name">{ag.name}</span>
      </div>
      {earlier > 0 && (
        <button type="button" className="ui-fbm__earlier" onClick={() => setShowAll(true)}>{words.earlier(earlier)}</button>
      )}
      <div className="ui-fbm__list">
        {feedback.length === 0 && <span className="ui-fbm__used">{words.empty}</span>}
        {shown.map((f, i) => {
          const rule = f.rule !== undefined ? ruleById(f.rule) : undefined;
          const again = shown.slice(i + 1).some((later) => later.rule === f.rule);
          const showRule = rule !== undefined && !again && ruleState(rule.id) !== "forgotten";
          return (
            <div key={f.id} className="ui-fbm__item">
              <div className="ui-fbm__fb">
                <span className="ui-fbm__text">{f.text}</span>
                <span className="ui-fbm__meta">
                  {f.author !== undefined && <span>{f.author}</span>}
                  {f.source !== undefined && (
                    <span className="ui-fbm__source">
                      {f.source.icon !== undefined && (
                        <span className="ui-fbm__srcicon">{f.source.icon}</span>
                      )}
                      {f.source.label}
                    </span>
                  )}
                  {f.at !== undefined && <span className="ui-fbm__at">{f.at}</span>}
                </span>
              </div>
              {showRule && rule !== undefined && (
                <div className="ui-fbm__link">
                  <span className="ui-fbm__stem" aria-hidden="true" />
                  {renderRule(rule)}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {orphans.length > 0 && (
        <>
          <span className="ui-fbm__section">{words.rules}</span>
          <div className="ui-fbm__rules">{orphans.map(renderRule)}</div>
        </>
      )}
    </div>
  );
}
