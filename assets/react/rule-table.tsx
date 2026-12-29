"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type DecisionHitPolicy = "U" | "F" | "P" | "A" | "C";

export type DecisionTone = "ok" | "warn" | "bad" | "info";

export interface DecisionInput {
  id: string;
  label: string;
  type?: "string" | "number" | "boolean";
  format?: (value: unknown) => string;
  width?: number;
}

export interface DecisionOutput {
  id: string;
  label: string;
  width?: number;
}

export interface DecisionCell {
  text: string;
  tone?: DecisionTone;
  logo?: ReactNode;
}

export interface DecisionRule {
  id: string;
  when: Record<string, string>;
  then: Record<string, string | DecisionCell>;
  note?: string;
}

export interface DecisionRequest {
  id: string;
  name: string;
  photo?: string;
  source?: string;
  detail?: string;
  values: Record<string, string | number | boolean>;
}

export interface RuleTableAgent {
  id: string;
  name: string;
}

export interface RuleTableProps {
  name: string;
  inputs: DecisionInput[];
  outputs: DecisionOutput[];
  rules: DecisionRule[];
  hitPolicy?: DecisionHitPolicy;
  request?: DecisionRequest;
  agent?: RuleTableAgent;
  version?: string;
  history?: DecisionRequest[];
  onPick?: (requestId: string) => void;
  onDecide?: (ruleIds: string[]) => void;
  pace?: number;
  labels?: Partial<RuleTableLabels>;
  className?: string;
}

function hashId(id: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function markCells(id: string): number[] {
  const h = hashId(id);
  const cells: number[] = [];
  for (let i = 0; i < 16; i++) cells.push(((h >>> (i * 2)) & 3) > 1 ? 1 : 0);
  return cells;
}

function condMatch(cond: string, value: unknown): boolean {
  const raw = cond.trim();
  if (raw === "" || raw === "-") return true;
  const opMatch = raw.match(/^(>=|<=|!=|=|>|<)\s*(.+)$/);
  if (opMatch !== null) {
    const [, op, rhs] = opMatch;
    const num = Number(rhs);
    const val = value === "" || value === null ? NaN : Number(value);
    if (!Number.isNaN(num) && !Number.isNaN(val)) {
      if (op === ">") return val > num;
      if (op === ">=") return val >= num;
      if (op === "<") return val < num;
      if (op === "<=") return val <= num;
      if (op === "!=") return val !== num;
      return val === num;
    }
    const sv = String(value ?? "");
    if (op === "!=") return sv !== rhs.trim();
    return sv === rhs.trim();
  }
  const literals = raw.split(",").map((p) => {
    const t = p.trim();
    return t.length >= 2 && t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1) : t;
  });
  if (value === undefined || value === null) return false;
  return literals.some((l) => String(value).toLowerCase() === l.toLowerCase());
}

function ruleMatch(rule: DecisionRule, values: Record<string, string | number | boolean>): boolean {
  return Object.entries(rule.when).every(([inputId, cond]) => condMatch(cond, values[inputId]));
}

const DMN_CSS = `
.ui-dmn, .ui-dmn * { box-sizing: border-box; }
:where(.ui-dmn :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-dmn {
  --ui-dmn-surface: var(--jk-surface, #ffffff);
  --ui-dmn-border: var(--jk-line-strong, #e4e4e7);
  --ui-dmn-ink: var(--jk-ink, #18181b);
  --ui-dmn-muted: var(--jk-sub, #71717a);
  --ui-dmn-blue: var(--jk-blue, #2563eb);
  --ui-dmn-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-dmn-blue-soft: var(--jk-p-f5fbff, #f5fbff);
  --ui-dmn-green: var(--jk-green-text, #15803d);
  --ui-dmn-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-dmn-green-fill: var(--jk-green, #0abe3a);
  --ui-dmn-green-soft: var(--jk-p-f3fbf4, #f3fbf4);
  --ui-dmn-amber: var(--jk-warm-text, #b45309);
  --ui-dmn-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-dmn-red: var(--jk-red-text, #c81e1e);
  --ui-dmn-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-dmn {
  --ui-dmn-surface: var(--jk-surface, #18181b);
  --ui-dmn-border: var(--jk-line-strong, #3f3f46);
  --ui-dmn-ink: var(--jk-ink, #fafafa);
  --ui-dmn-muted: var(--jk-sub, #a1a1aa);
  --ui-dmn-blue: var(--jk-blue, #60a5fa);
  --ui-dmn-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-dmn-blue-soft: var(--jk-p-f5fbff, #202427);
  --ui-dmn-green: var(--jk-green-text, #4ade80);
  --ui-dmn-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-dmn-green-fill: var(--jk-green, #0abe3a);
  --ui-dmn-green-soft: var(--jk-p-f3fbf4, #212722);
  --ui-dmn-amber: var(--jk-warm-text, #fbbf24);
  --ui-dmn-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-dmn-red: var(--jk-red-text, #f87171);
  --ui-dmn-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-dmn {
  border: 1px solid var(--ui-dmn-border); border-radius: var(--jk-radius-xl, 16px); background: var(--ui-dmn-surface);
  color: var(--ui-dmn-ink); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); overflow: hidden;
  container-type: inline-size; width: 100%;
}
.ui-dmn__head {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-bottom: 1px solid var(--ui-dmn-border);
}
.ui-dmn__agent { display: grid; grid-template-columns: repeat(4, 4px); grid-auto-rows: 4px; gap: 1px; flex: none; }
.ui-dmn__agent span { border-radius: 1px; background: var(--ui-dmn-border); }
.ui-dmn__agent span.on { background: var(--ui-dmn-ink); }
.ui-dmn__agent--twinkle span { animation: ui-dmn-twinkle 1s ease-in-out infinite; }
.ui-dmn__agent--twinkle span:nth-child(3n) { animation-delay: .15s; }
.ui-dmn__agent--twinkle span:nth-child(3n+1) { animation-delay: .3s; }
@keyframes ui-dmn-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
.ui-dmn__name { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; letter-spacing: -0.01em; }
.ui-dmn__version { font-size: var(--jk-text-caption, 11px); color: var(--ui-dmn-muted); border: 1px solid var(--ui-dmn-border); border-radius: var(--jk-radius-pill, 999px); padding: 0 6px; }
.ui-dmn__policy {
  margin-left: auto; font-size: var(--jk-text-caption, 11px); font-weight: 700; border: 1px solid var(--ui-dmn-border); border-radius: var(--jk-radius-xs, 6px);
  width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; color: var(--ui-dmn-muted);
}
.ui-dmn__req {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-bottom: 1px solid var(--ui-dmn-border);
}
.ui-dmn__face {
  width: 24px; height: 24px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dmn-border); flex: none; overflow: hidden;
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700;
}
.ui-dmn__face img { width: 100%; height: 100%; object-fit: cover; }
.ui-dmn__req-name { font-size: var(--jk-text-small, 12.5px); font-weight: 600; line-height: 1.2; }
.ui-dmn__req-sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-dmn-muted); line-height: 1.3; }
.ui-dmn__req-chips { margin-left: auto; display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
.ui-dmn__chip {
  display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); border: 1px solid var(--ui-dmn-border);
  border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px; white-space: nowrap;
}
.ui-dmn__chip-label { color: var(--ui-dmn-muted); }
.ui-dmn__grid { padding: 0 12px 8px; }
.ui-dmn__thead, .ui-dmn__row { display: grid; align-items: center; column-gap: 0; }
.ui-dmn__th {
  font-size: var(--jk-text-caption, 11px); font-weight: 650; color: var(--ui-dmn-muted); padding: 6px 7px 4px; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap;
}
.ui-dmn__divider {
  align-self: stretch; width: 0; border-left: 1px solid var(--ui-dmn-border); border-right: 1px solid var(--ui-dmn-border);
  margin: 0 6px; height: 100%;
}
.ui-dmn__thead { border-bottom: 1px solid var(--ui-dmn-border); }
.ui-dmn__rows { display: flex; flex-direction: column; }
.ui-dmn__row { border-bottom: 1px solid var(--ui-dmn-border); position: relative; transition: background .2s; }
.ui-dmn__row:last-child { border-bottom: none; }
.ui-dmn__row--scan { background: var(--ui-dmn-blue-soft); }
.ui-dmn__row--hit { background: var(--ui-dmn-green-soft); }
.ui-dmn__td { padding: 5px 7px; font-size: var(--jk-text-caption, 11px); min-width: 0; }
.ui-dmn__td--cond {
  font-family: inherit; font-size: var(--jk-text-caption, 11px); color: var(--ui-dmn-muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ui-dmn__td--cond.ui-dmn__td--any { color: var(--ui-dmn-muted); }
.ui-dmn__out { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; }
.ui-dmn__out-logo {
  width: 14px; height: 14px; border-radius: 5px; background: var(--ui-dmn-border); flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; overflow: hidden;
}
.ui-dmn__badge {
  display: inline-flex; align-items: center; border-radius: var(--jk-radius-pill, 999px); padding: 1px 7px; font-size: var(--jk-text-caption, 11px); font-weight: 650;
}
.ui-dmn__badge--ok { color: var(--ui-dmn-green); background: var(--ui-dmn-green-tint); }
.ui-dmn__badge--warn { color: var(--ui-dmn-amber); background: var(--ui-dmn-amber-tint); }
.ui-dmn__badge--bad { color: var(--ui-dmn-red); background: var(--ui-dmn-red-tint); }
.ui-dmn__badge--info { color: var(--ui-dmn-blue); background: var(--ui-dmn-blue-tint); }
.ui-dmn__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-dmn-muted); padding: 0 7px 5px; font-style: italic; }
.ui-dmn__foot {
  display: flex; align-items: center; gap: 5px; padding: 6px 12px; border-top: 1px solid var(--ui-dmn-border);
  font-size: var(--jk-text-caption, 11px); color: var(--ui-dmn-muted);
}
.ui-dmn .ui-dmn__hist {
  border: 1px solid var(--ui-dmn-border); border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dmn-surface);
  padding: 2px 4px; cursor: default; display: inline-flex; align-items: center; gap: 4px; font: inherit; color: inherit;
}
.ui-dmn .ui-dmn__hist--btn { cursor: pointer; }
.ui-dmn .ui-dmn__hist--btn:hover { border-color: var(--ui-dmn-muted); }
.ui-dmn__hist-face {
  width: 16px; height: 16px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-dmn-border); overflow: hidden; flex: none;
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-dmn-ink);
}
.ui-dmn__hist-face img { width: 100%; height: 100%; object-fit: cover; }
@container (max-width: 640px) {
  .ui-dmn__req { flex-wrap: wrap; }
  .ui-dmn__req-chips { margin-left: 0; justify-content: flex-start; }
  /* The covers scroll with the table and hide the edge shadow on a side with nothing more to show. */
  .ui-dmn__grid {
    overflow-x: auto;
    background:
      linear-gradient(90deg, var(--ui-dmn-surface) 40%, transparent) 0 0 / 40px 100% no-repeat local,
      linear-gradient(270deg, var(--ui-dmn-surface) 40%, transparent) 100% 0 / 40px 100% no-repeat local,
      linear-gradient(90deg, color-mix(in srgb, var(--ui-dmn-ink) 18%, transparent), transparent) 0 0 / 14px 100% no-repeat scroll,
      linear-gradient(270deg, color-mix(in srgb, var(--ui-dmn-ink) 18%, transparent), transparent) 100% 0 / 14px 100% no-repeat scroll;
  }
  .ui-dmn__thead, .ui-dmn__rows { min-width: 620px; }
  /* Translucent, so the edge shadow behind the rows stays unbroken */
  .ui-dmn__row--scan { background: color-mix(in srgb, var(--ui-dmn-blue) 6%, transparent); }
  .ui-dmn__row--hit { background: color-mix(in srgb, var(--ui-dmn-green) 6%, transparent); }
}
@media (prefers-reduced-motion: reduce) { .ui-dmn__agent--twinkle span { animation: none; } }
`;

/** Every text the component writes itself. */
export type RuleTableLabels = {
  policies: Record<DecisionHitPolicy, string>;
  recent: string;
};

const LABELS: RuleTableLabels = {
  policies: {
    U: "Unique: at most one rule matches",
    F: "First: the first matching rule wins",
    P: "Priority: rules are listed by priority, the highest match wins",
    A: "Any: any matching rule applies",
    C: "Collect: every matching rule applies",
  },
  recent: "Recent",
};

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function faceInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

function RuleCell({ cell }: { cell: string | DecisionCell }) {
  if (typeof cell === "string") return <>{cell}</>;
  if (cell.tone !== undefined) {
    return <span className={`ui-dmn__badge ui-dmn__badge--${cell.tone}`}>{cell.text}</span>;
  }
  return (
    <span className="ui-dmn__out">
      {cell.logo !== undefined && <span className="ui-dmn__out-logo">{cell.logo}</span>}
      {cell.text}
    </span>
  );
}

export function RuleTable({
  name,
  inputs,
  outputs,
  rules,
  hitPolicy = "F",
  request,
  agent,
  version,
  history,
  onPick,
  onDecide,
  pace = 420,
  labels,
  className,
}: RuleTableProps) {
  const text = { ...LABELS, ...labels };
  const [scan, setScan] = useState(-1);
  const [matched, setMatched] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const decideRef = useRef(onDecide);
  useEffect(() => {
    decideRef.current = onDecide;
  });

  const reqKey = JSON.stringify([request?.id, request?.values, hitPolicy, rules.map((r) => [r.id, r.when])]);
  const firstOnly = hitPolicy === "F" || hitPolicy === "P";

  useEffect(() => {
    setMatched([]);
    setDone(false);
    if (request === undefined) {
      setScan(-1);
      return;
    }
    setScan(0);
    const values = request.values;
    const hits: string[] = [];
    const finish = () => {
      setScan(-1);
      setDone(true);
      decideRef.current?.([...hits]);
    };
    if (reducedMotion()) {
      for (const rule of rules) {
        if (!ruleMatch(rule, values)) continue;
        hits.push(rule.id);
        if (firstOnly) break;
      }
      setMatched([...hits]);
      finish();
      return;
    }
    let stopped = false;
    let timer = 0;
    let i = 0;
    const tick = () => {
      if (stopped) return;
      setScan(i);
      const rule = rules[i];
      if (rule !== undefined && ruleMatch(rule, values)) {
        hits.push(rule.id);
        setMatched([...hits]);
        if (firstOnly) {
          finish();
          return;
        }
      }
      i += 1;
      if (i >= rules.length) {
        finish();
        return;
      }
      timer = window.setTimeout(tick, pace);
    };
    timer = window.setTimeout(tick, 0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [reqKey]);

  const gridTemplate = useMemo(() => {
    const parts: string[] = [];
    for (const i of inputs) parts.push(`${i.width ?? 1}fr`);
    if (outputs.length > 0) {
      parts.push("14px");
      for (const o of outputs) parts.push(`${o.width ?? 1}fr`);
    }
    return parts.join(" ");
  }, [inputs, outputs]);

  return (
    <div className={cn("ui-dmn", className)}>
      <style href="ui-dmn" precedence="default">{DMN_CSS}</style>
      <div className="ui-dmn__head">
        {agent !== undefined && (
          <span className={cn("ui-dmn__agent", request !== undefined && !done && "ui-dmn__agent--twinkle")}>
            {markCells(agent.id).map((c, ci) => (
              <span key={ci} className={c > 0 ? "on" : undefined} />
            ))}
          </span>
        )}
        <span className="ui-dmn__name">{name}</span>
        {version !== undefined && <span className="ui-dmn__version">{version}</span>}
        <span className="ui-dmn__policy" role="img" aria-label={text.policies[hitPolicy]} title={text.policies[hitPolicy]}>{hitPolicy}</span>
      </div>
      {request !== undefined && (
        <div className="ui-dmn__req">
          <span className="ui-dmn__face">
            {request.photo !== undefined ? <img src={request.photo} alt="" /> : faceInitial(request.name)}
          </span>
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span className="ui-dmn__req-name">{request.name}</span>
            {(request.source !== undefined || request.detail !== undefined) && (
              <span className="ui-dmn__req-sub">{[request.source, request.detail].filter(Boolean).join(" · ")}</span>
            )}
          </span>
          <span className="ui-dmn__req-chips">
            {inputs
              .filter((i) => request.values[i.id] !== undefined)
              .map((i) => {
                const v = request.values[i.id];
                const text = i.format !== undefined ? i.format(v) : String(v);
                return (
                  <span key={i.id} className="ui-dmn__chip">
                    <span className="ui-dmn__chip-label">{i.label}</span>
                    {text}
                  </span>
                );
              })}
          </span>
        </div>
      )}
      <div className="ui-dmn__grid">
        <div className="ui-dmn__thead" style={{ gridTemplateColumns: gridTemplate }}>
          {inputs.map((i) => (
            <div key={i.id} className="ui-dmn__th">{i.label}</div>
          ))}
          {outputs.length > 0 && <div className="ui-dmn__divider" />}
          {outputs.map((o) => (
            <div key={o.id} className="ui-dmn__th">{o.label}</div>
          ))}
        </div>
        <div className="ui-dmn__rows">
          {rules.map((rule, ri) => {
            const isHit = matched.includes(rule.id);
            return (
              <div
                key={rule.id}
                className={cn(
                  "ui-dmn__row",
                  isHit && "ui-dmn__row--hit",
                  !isHit && scan === ri && "ui-dmn__row--scan"
                )}
                style={{ gridTemplateColumns: gridTemplate }}
              >
                {inputs.map((i) => {
                  const cond = rule.when[i.id];
                  const trimmed = cond === undefined ? "" : String(cond).trim();
                  const any = trimmed === "" || trimmed === "-";
                  return (
                    <div
                      key={i.id}
                      className={cn("ui-dmn__td", "ui-dmn__td--cond", any && "ui-dmn__td--any")}
                    >
                      {any ? "–" : trimmed}
                    </div>
                  );
                })}
                {outputs.length > 0 && <div className="ui-dmn__divider" style={{ gridColumn: inputs.length + 1, gridRow: rule.note === undefined ? 1 : "1 / 3" }} />}
                {outputs.map((o) => {
                  const cell = rule.then[o.id];
                  return (
                    <div key={o.id} className="ui-dmn__td">
                      {cell !== undefined && <RuleCell cell={cell} />}
                    </div>
                  );
                })}
                {rule.note !== undefined && (
                  <div className="ui-dmn__note" style={{ gridColumn: `1 / ${inputs.length + 1}`, gridRow: 2 }}>{rule.note}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {history !== undefined && history.length > 0 && (
        <div className="ui-dmn__foot">
          <span>{text.recent}</span>
          {history.map((h) => {
            const face = (
              <span className="ui-dmn__hist-face">
                {h.photo !== undefined ? <img src={h.photo} alt="" /> : faceInitial(h.name)}
              </span>
            );
            return onPick !== undefined ? (
              <button
                key={h.id}
                type="button"
                className="ui-dmn__hist ui-dmn__hist--btn"
                title={h.name}
                aria-label={h.name}
                onClick={() => onPick(h.id)}
              >
                {face}
              </button>
            ) : (
              <span key={h.id} className="ui-dmn__hist" title={h.name}>{face}</span>
            );
          })}
        </div>
      )}
    </div>
  );
}
