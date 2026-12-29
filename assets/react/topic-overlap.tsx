"use client";

import { useMemo, useState, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type OverlapSeverity = "high" | "medium" | "low";

export type OverlapPerson = { id: string; name: string; note?: string };

export type OverlapSide = {
  personId: string;
  agentName: string;
  harness?: string;
};

export type OverlapConflict = {
  id: string;
  label: string;
  title: string;
  severity: OverlapSeverity;
  sides: OverlapSide[];
};

export type OverlapHarness = { name?: string; logo?: ReactNode };

export interface TopicOverlapProps {
  /** Everyone on the team. */
  people: OverlapPerson[];
  /** The open conflicts. */
  conflicts: OverlapConflict[];
  /** Company logo per harness key. */
  harnesses?: Record<string, OverlapHarness>;
  /** Controlled open conflict, or omit for internal state. */
  selectedConflictId?: string | null;
  /** Controlled open person card, or omit for internal state. */
  selectedPersonId?: string | null;
  /** Conflict pointed at by hover or focus. */
  highlightedConflictId?: string | null;
  onSelectConflict?: (id: string | null) => void;
  onSelectPerson?: (id: string | null) => void;
  onHighlightConflict?: (id: string | null) => void;
  /** Smallest height of the map in px. */
  height?: number;
  /** Heading and accessible name. */
  title?: string;
  labels?: Partial<TopicOverlapLabels>;
  className?: string;
}

/** Every text the component writes itself. */
export type TopicOverlapLabels = {
  count: (conflicts: number, people: number) => string;
  inSync: string;
  close: string;
  agent: (name: string, harness: string) => string;
  of: (agent: string, person: string) => string;
};

const LABELS: TopicOverlapLabels = {
  count: (conflicts, people) => `${conflicts} ${conflicts === 1 ? "conflict" : "conflicts"} · ${people} ${people === 1 ? "person" : "people"}`,
  inSync: "In sync",
  close: "Close",
  agent: (name, harness) => (harness ? `Agent: ${name} (${harness})` : `Agent: ${name}`),
  of: (agent, person) => `${agent}, ${person}`,
};

type AgentEntry = {
  key: string;
  conflictId: string;
  person: OverlapPerson;
  agentName: string;
  harness?: string;
  x: number;
  y: number;
};

const VB_W = 1000;
const VB_H = 600;
const CX = VB_W / 2;
const CY = VB_H / 2;
const RX = 370;
const RY = 225;

function buildAgents(
  people: OverlapPerson[],
  conflicts: OverlapConflict[],
): AgentEntry[] {
  const entries: AgentEntry[] = [];
  const byPerson = new Map(people.map((p) => [p.id, p]));
  const total = conflicts.reduce((sum, c) => sum + c.sides.length, 0);
  for (const c of conflicts) {
    c.sides.forEach((side, si) => {
      const angle = (entries.length / total) * Math.PI * 2 - Math.PI / 2;
      entries.push({
        key: `${c.id}:${si}`,
        conflictId: c.id,
        person: byPerson.get(side.personId) ?? { id: side.personId, name: side.personId },
        agentName: side.agentName,
        harness: side.harness,
        x: CX + RX * Math.cos(angle),
        y: CY + RY * Math.sin(angle),
      });
    });
  }
  return entries;
}

function curvePath(a: AgentEntry, b: AgentEntry): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const cx = mx + (CX - mx) * 1.3;
  const cy = my + (CY - my) * 1.3;
  return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
}

function badgeAt(sides: AgentEntry[]): { x: number; y: number } {
  const [a, b] = sides;
  if (!a) return { x: CX, y: CY };
  if (!b) return { x: a.x + (CX - a.x) * 0.45, y: a.y + (CY - a.y) * 0.45 };
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const cx = mx + (CX - mx) * 1.3;
  const cy = my + (CY - my) * 1.3;
  return { x: 0.25 * a.x + 0.5 * cx + 0.25 * b.x, y: 0.25 * a.y + 0.5 * cy + 0.25 * b.y };
}

const AOM_CSS = `
.ui-aom, .ui-aom * { box-sizing: border-box; }
:where(.ui-aom :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-aom {
  width: 100%;
  --ui-aom-surface: var(--jk-surface, #ffffff);
  --ui-aom-soft: var(--jk-fill, #f4f4f5);
  --ui-aom-border: var(--jk-line-strong, #e4e4e7);
  --ui-aom-ink: var(--jk-ink, #18181b);
  --ui-aom-muted: var(--jk-sub, #71717a);
  --ui-aom-focus: var(--jk-focus, #2563eb);
  --ui-aom-blue: var(--jk-blue, #2563eb);
  --ui-aom-amber: var(--jk-warm-text, #b45309);
  --ui-aom-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-aom-red: var(--jk-red-text, #c81e1e);
  --ui-aom-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-aom-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aom-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-aom {
  --ui-aom-surface: var(--jk-surface, #18181b);
  --ui-aom-soft: var(--jk-fill, #27272a);
  --ui-aom-border: var(--jk-line-strong, #3f3f46);
  --ui-aom-ink: var(--jk-ink, #fafafa);
  --ui-aom-muted: var(--jk-sub, #a1a1aa);
  --ui-aom-focus: var(--jk-focus, #60a5fa);
  --ui-aom-blue: var(--jk-blue, #60a5fa);
  --ui-aom-amber: var(--jk-warm-text, #fbbf24);
  --ui-aom-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-aom-red: var(--jk-red-text, #f87171);
  --ui-aom-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-aom-amber-fill: var(--jk-yellow, #f9b000);
  --ui-aom-red-fill: var(--jk-red, #f44712);
}
.ui-aom {
  border: 1px solid var(--ui-aom-border);
  border-radius: var(--jk-radius-xl, 16px);
  background: var(--ui-aom-surface);
  color: var(--ui-aom-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ui-aom__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-aom-border);
}
.ui-aom__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-aom__sub { font-size: var(--jk-text-caption, 11px); color: var(--ui-aom-muted); }
.ui-aom__canvas {
  position: relative;
  min-height: 280px;
  flex: 1;
}
.ui-aom__svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.ui-aom__curve {
  fill: none;
  stroke-width: 2;
  transition: opacity 0.15s ease;
}
.ui-aom__curve--high { stroke: var(--ui-aom-red); }
.ui-aom__curve--medium { stroke: var(--ui-aom-amber); }
.ui-aom__curve--low {
  stroke: var(--ui-aom-muted);
  stroke-dasharray: 5 4;
}
.ui-aom__curve--dim { opacity: 0.3; }
.ui-aom__curve--hit { opacity: 1; stroke-width: 3; }
.ui-aom .ui-aom__chip {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: min(150px, 26%);
  padding: 4px 8px;
  border: 1px solid var(--ui-aom-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aom-surface);
  color: inherit;
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transform: translate(-50%, -50%);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.08);
}
.ui-aom .ui-aom__chip--open, .ui-aom .ui-aom__badge--open { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-aom-ink) 16%, transparent); }
/* Fades the content, not the box: a see-through box shows the curve behind the words. */
.ui-aom .ui-aom__chip--dim { box-shadow: none; }
.ui-aom .ui-aom__chip--dim > *, .ui-aom .ui-aom__badge--dim > * { opacity: 0.4; }
.ui-aom .ui-aom__chip:focus-visible, .ui-aom .ui-aom__side:focus-visible, .ui-aom .ui-aom__linkconf:focus-visible, .ui-aom .ui-aom__cardclose:focus-visible {
  outline: 2px solid var(--ui-aom-focus);
  outline-offset: 2px;
}
.ui-aom__chiplead {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex: none;
  border-radius: 5px;
  background: color-mix(in srgb, var(--ui-aom-ink) 8%, transparent);
  font-size: var(--jk-text-caption, 11px);
  overflow: hidden;
}
.ui-aom__chiplead img { width: 100%; height: 100%; object-fit: contain; }
.ui-aom__chipname {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-aom .ui-aom__badge {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: min(200px, 34%);
  padding: 3px 8px;
  border: 1px solid var(--ui-aom-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aom-surface);
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transform: translate(-50%, -50%);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.1);
  transition: opacity 0.15s ease;
}
.ui-aom .ui-aom__badge:focus-visible {
  outline: 2px solid var(--ui-aom-focus);
  outline-offset: 2px;
}
.ui-aom .ui-aom__badge--high { border-color: var(--ui-aom-red-fill); color: var(--ui-aom-red); }
.ui-aom .ui-aom__badge--medium { border-color: var(--ui-aom-amber-fill); color: var(--ui-aom-amber); }
.ui-aom .ui-aom__badge--low { border-style: dashed; color: var(--ui-aom-muted); }
.ui-aom .ui-aom__badge.ui-aom__badge--dim { border-color: color-mix(in srgb, currentColor 40%, var(--ui-aom-surface)); box-shadow: none; }
.ui-aom__badgename { overflow: hidden; text-overflow: ellipsis; }
.ui-aom__badgedot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: var(--jk-radius-pill, 999px);
  background: currentColor;
}
.ui-aom__sync {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  border-top: 1px solid var(--ui-aom-border);
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aom-muted);
}
.ui-aom .ui-aom__syncchip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px dashed var(--ui-aom-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-aom-surface);
  color: inherit;
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  cursor: pointer;
}
.ui-aom .ui-aom__syncchip:focus-visible {
  outline: 2px solid var(--ui-aom-focus);
  outline-offset: 1px;
}
.ui-aom__card {
  border-top: 1px solid var(--ui-aom-border);
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ui-aom__cardhead {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ui-aom__cardbadge {
  flex: none;
  max-width: 45%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 2px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}
.ui-aom__cardbadge--high { background: var(--ui-aom-red-tint); color: var(--ui-aom-red); }
.ui-aom__cardbadge--medium { background: var(--ui-aom-amber-tint); color: var(--ui-aom-amber); }
.ui-aom__cardbadge--low { background: var(--ui-aom-soft); color: var(--ui-aom-muted); }
.ui-aom__cardtitle { min-width: 0; font-size: var(--jk-text-small, 12.5px); font-weight: 600; line-height: 1.45; }
.ui-aom .ui-aom__cardclose {
  flex: none;
  margin-left: auto;
  white-space: nowrap;
  border: 0;
  background: none;
  padding: 2px 6px;
  border-radius: var(--jk-radius-xs, 6px);
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aom-muted);
  cursor: pointer;
}
.ui-aom .ui-aom__cardclose:hover { color: var(--ui-aom-ink); }
.ui-aom__sides { display: flex; flex-wrap: wrap; gap: 6px; }
.ui-aom .ui-aom__side {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 24px; padding: 0 8px;
  border: 1px solid var(--ui-aom-border);
  border-radius: var(--jk-radius-xs, 6px);
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: inherit;
  background: var(--ui-aom-surface);
  cursor: pointer;
}
.ui-aom__sideperson { color: var(--ui-aom-muted); font-size: var(--jk-text-caption, 11px); }
.ui-aom__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-aom-muted); }
.ui-aom .ui-aom__linkconf {
  border: 0;
  background: none;
  padding: 0 0;
  text-align: left;
  font-family: inherit;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-aom-blue);
  text-decoration: underline;
  cursor: pointer;
}
`;

export function TopicOverlap({
  people,
  conflicts,
  harnesses = {},
  selectedConflictId,
  selectedPersonId,
  highlightedConflictId: highlightedProp,
  onSelectConflict,
  onSelectPerson,
  onHighlightConflict,
  height = 280,
  title = "Agent overlaps",
  labels,
  className,
}: TopicOverlapProps) {
  const [innerConflict, setInnerConflict] = useState<string | null>(null);
  const [innerPerson, setInnerPerson] = useState<string | null>(null);
  const openConflict =
    selectedConflictId !== undefined ? selectedConflictId : innerConflict;
  const openPerson = selectedPersonId !== undefined ? selectedPersonId : innerPerson;
  const words = { ...LABELS, ...labels };
  const [innerHighlight, setInnerHighlight] = useState<string | null>(null);
  const highlightedConflictId = highlightedProp !== undefined ? highlightedProp : innerHighlight;
  const highlight = (id: string | null) => {
    setInnerHighlight(id);
    onHighlightConflict?.(id);
  };
  const pickConflict = (id: string | null) => {
    setInnerConflict(id);
    if (id !== null && openPerson !== null) {
      setInnerPerson(null);
      onSelectPerson?.(null);
    }
    onSelectConflict?.(id);
  };
  const pickPerson = (id: string | null) => {
    setInnerPerson(id);
    if (id !== null && openConflict !== null) {
      setInnerConflict(null);
      onSelectConflict?.(null);
    }
    onSelectPerson?.(id);
  };
  const agents = useMemo(() => buildAgents(people, conflicts), [people, conflicts]);
  const sidesOf = (id: string) => agents.filter((a) => a.conflictId === id);
  const inConflict = useMemo(() => {
    const ids = new Set<string>();
    for (const c of conflicts) for (const s of c.sides) ids.add(s.personId);
    return ids;
  }, [conflicts]);
  const inSync = people.filter((p) => !inConflict.has(p.id));
  const open = conflicts.find((c) => c.id === openConflict) ?? null;
  const openPersonObj =
    people.find((p) => p.id === openPerson) ?? agents.find((a) => a.person.id === openPerson)?.person ?? null;
  const personAgents = openPersonObj
    ? agents.filter((a) => a.person.id === openPersonObj.id)
    : [];
  const personConflicts = openPersonObj
    ? conflicts.filter((c) => c.sides.some((s) => s.personId === openPersonObj.id))
    : [];

  return (
    <div className={cn("ui-aom", className)} role="group" aria-label={title}>
      <style href="ui-aom" precedence="default">
        {AOM_CSS}
      </style>
      <div className="ui-aom__head">
        <span className="ui-aom__title">{title}</span>
        <span className="ui-aom__sub">
          {words.count(conflicts.length, people.length)}
        </span>
      </div>
      <div className="ui-aom__canvas" style={{ minHeight: height }}>
        <svg
          className="ui-aom__svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          {conflicts.map((c) => {
            const dim =
              highlightedConflictId != null &&
              highlightedConflictId !== c.id;
            const [first, ...others] = sidesOf(c.id);
            return others.map((other) => (
              <path
                key={other.key}
                className={cn(
                  "ui-aom__curve",
                  `ui-aom__curve--${c.severity}`,
                  dim && "ui-aom__curve--dim",
                  highlightedConflictId === c.id && "ui-aom__curve--hit",
                )}
                d={curvePath(first, other)}
              />
            ));
          })}
        </svg>
        {agents.map((a) => {
          const info = a.harness !== undefined ? harnesses[a.harness] : undefined;
          return (
            <button
              key={a.key}
              type="button"
              className={cn(
                "ui-aom__chip",
                openPerson === a.person.id && "ui-aom__chip--open",
                highlightedConflictId != null && highlightedConflictId !== a.conflictId && "ui-aom__chip--dim",
              )}
              title={words.of(a.agentName, a.person.name)}
              aria-label={words.of(a.agentName, a.person.name)}
              aria-expanded={openPerson === a.person.id}
              style={{
                left: `${(a.x / VB_W) * 100}%`,
                top: `${(a.y / VB_H) * 100}%`,
              }}
              onClick={() => pickPerson(openPerson === a.person.id ? null : a.person.id)}
            >
              <span className="ui-aom__chiplead">
                {info?.logo ?? a.agentName.charAt(0).toUpperCase()}
              </span>
              <span className="ui-aom__chipname">{a.agentName}</span>
            </button>
          );
        })}
        {conflicts.map((c) => {
          const mid = badgeAt(sidesOf(c.id));
          const dim =
            highlightedConflictId != null && highlightedConflictId !== c.id;
          return (
            <button
              key={c.id}
              type="button"
              className={cn(
                "ui-aom__badge",
                `ui-aom__badge--${c.severity}`,
                dim && "ui-aom__badge--dim",
                openConflict === c.id && "ui-aom__badge--open",
              )}
              style={{
                left: `${(mid.x / VB_W) * 100}%`,
                top: `${(mid.y / VB_H) * 100}%`,
              }}
              aria-label={`${c.label}: ${c.title}`}
              aria-expanded={openConflict === c.id}
              onClick={() => pickConflict(openConflict === c.id ? null : c.id)}
              onPointerEnter={() => highlight(c.id)}
              onPointerLeave={() => highlight(null)}
              onFocus={() => highlight(c.id)}
              onBlur={() => highlight(null)}
            >
              <span className="ui-aom__badgedot" aria-hidden />
              <span className="ui-aom__badgename">{c.label}</span>
            </button>
          );
        })}
      </div>
      {inSync.length > 0 && (
        <div className="ui-aom__sync">
          <span>{words.inSync}</span>
          {inSync.map((p) => (
            <button
              key={p.id}
              type="button"
              className="ui-aom__syncchip"
              title={p.note}
              aria-expanded={openPerson === p.id}
              onClick={() => pickPerson(openPerson === p.id ? null : p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
      {(open !== null || openPersonObj !== null) && (
        <div className="ui-aom__card">
          {open !== null && (
            <>
              <div className="ui-aom__cardhead">
                <span
                  className={cn(
                    "ui-aom__cardbadge",
                    `ui-aom__cardbadge--${open.severity}`,
                  )}
                >
                  {open.label}
                </span>
                <span className="ui-aom__cardtitle">{open.title}</span>
                <button
                  type="button"
                  className="ui-aom__cardclose"
                  onClick={() => pickConflict(null)}
                >
                  {words.close}
                </button>
              </div>
              <div className="ui-aom__sides">
                {open.sides.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    className="ui-aom__side"
                    onClick={() => pickPerson(s.personId)}
                  >
                    {s.agentName}
                    <span className="ui-aom__sideperson">
                      {people.find((p) => p.id === s.personId)?.name ?? s.personId}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          {openPersonObj !== null && (
            <>
              <div className="ui-aom__cardhead">
                <span className="ui-aom__cardtitle">{openPersonObj.name}</span>
                <button
                  type="button"
                  className="ui-aom__cardclose"
                  onClick={() => pickPerson(null)}
                >
                  {words.close}
                </button>
              </div>
              {openPersonObj.note !== undefined && (
                <span className="ui-aom__note">{openPersonObj.note}</span>
              )}
              {personAgents.map((a) => (
                <span key={a.key} className="ui-aom__note">
                  {words.agent(a.agentName, a.harness !== undefined ? (harnesses[a.harness]?.name ?? a.harness) : "")}
                </span>
              ))}
              {personConflicts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="ui-aom__linkconf"
                  onClick={() => pickConflict(c.id)}
                >
                  {c.label}: {c.title}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
