"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type BoardTone =
  | "orange"
  | "blue"
  | "teal"
  | "purple"
  | "pink"
  | "green"
  | "amber"
  | "slate";

export type BoardAgent = {
  id: string;
  name: string;
  logo?: ReactNode;
  tone?: BoardTone;
  status?: "active" | "idle";
};

export type BoardLead = {
  id: string;
  name: string;
  logo?: ReactNode;
  tone?: BoardTone;
  /** Ids of the agents this lead hands work to. */
  agents: string[];
};

export type BoardProject = {
  id: string;
  name: string;
  source?: { name: string; logo?: ReactNode };
  /** Turns the card yellow with a Needs-you chip and a Review button. */
  needs?: { agent?: string; text?: string };
};

export type BoardOutput = { id: string; name: string; icon?: ReactNode };

export type BoardDestination = {
  id: string;
  name: string;
  icon?: ReactNode;
  /** Id of the output this destination receives from. */
  from: string;
};

export type BoardUpdate = {
  id: string;
  agent: string;
  project: string;
  text: string;
  output?: string;
  /** What it made there, e.g. a ticket or pull request number. */
  ref?: string;
};

export type BoardOpen = { kind: "agent" | "project" | "output"; id: string };

const TONES: Record<BoardTone, string> = {
  orange: "#ea580c",
  blue: "#2563eb",
  teal: "#0d9488",
  purple: "#7c3aed",
  pink: "#db2777",
  green: "#16a34a",
  amber: "#d97706",
  slate: "#64748b",
};

/** Every text the component writes itself. */
export type OutcomeBoardLabels = {
  title: string;
  needsYou: string;
  review: string;
  active: string;
  updates: (n: number) => string;
  empty: string;
};

const LABELS: OutcomeBoardLabels = {
  title: "Agent board",
  needsYou: "Needs you",
  review: "Review",
  active: "Active",
  updates: (n) => `${n} ${n === 1 ? "update" : "updates"}`,
  empty: "No updates yet",
};

type Kind = "lead" | "agent" | "project" | "output" | "destination";
const spot = (kind: Kind, id: string) => `${kind}:${id}`;

type Rect = { x: number; y: number; w: number; h: number };

/** One line between two cards, in the colour of whoever moved the work; `updates` are the ones that drew it. */
type Link = { key: string; from: string; to: string; color: string; ids: Set<string>; updates: Set<string> };

const GREY = "var(--ui-ab-grey)";
const CELLS = 14;

function linksOf(agents: BoardAgent[], leads: BoardLead[], destinations: BoardDestination[], updates: BoardUpdate[]) {
  const links = new Map<string, Link>();
  const tone = new Map(agents.map((agent) => [agent.id, TONES[agent.tone ?? "slate"]]));
  const add = (from: string, to: string, color: string, ids: string[], update?: string) => {
    const key = `${from}>${to}>${color}`;
    const link = links.get(key) ?? { key, from, to, color, ids: new Set<string>(), updates: new Set<string>() };
    ids.forEach((id) => link.ids.add(id));
    if (update) link.updates.add(update);
    links.set(key, link);
    return key;
  };
  const steps = new Map<string, string[]>();
  for (const lead of leads) for (const id of lead.agents) add(spot("lead", lead.id), spot("agent", id), TONES[lead.tone ?? "slate"], [lead.id, id]);
  for (const { id, agent, project, output } of updates) {
    const color = tone.get(agent) ?? TONES.slate;
    const ids = output ? [agent, project, output] : [agent, project];
    const way = [add(spot("agent", agent), spot("project", project), color, [agent, project], id)];
    if (output) way.push(add(spot("project", project), spot("output", output), color, ids, id));
    steps.set(id, way);
  }
  for (const { id, from } of destinations) add(spot("output", from), spot("destination", id), GREY, [from, id]);
  return { links: [...links.values()], steps };
}

/** Straight down, or along the lane of the card it leaves, so lines from different cards never run on top of each other. */
function draw(a: Rect, b: Rect, lane: number) {
  const [x1, y1, x2, y2] = [a.x + a.w / 2, a.y + a.h, b.x + b.w / 2, b.y];
  const across = Math.abs(x2 - x1);
  const length = across + Math.abs(y2 - y1);
  if (across < 1) return { d: `M${x1} ${y1}V${y2}`, length };
  const y = y1 + (y2 - y1) * lane;
  const r = Math.max(0, Math.min(8, across / 2, y - y1, y2 - y));
  const side = Math.sign(x2 - x1) * r;
  return { d: `M${x1} ${y1}V${y - r}Q${x1} ${y} ${x1 + side} ${y}H${x2 - side}Q${x2} ${y} ${x2} ${y + r}V${y2}`, length };
}

const travel = (length: number) => Math.round(Math.min(1300, Math.max(550, 300 + length * 2)));
const TAIL = 64;
const TAIL_LAYERS = [1, 0.8, 0.6, 0.4, 0.2];

type Light = { id: number; link: string; wait: number };

function Mark({ logo, name, tone }: { logo?: ReactNode; name: string; tone?: BoardTone }) {
  return (
    <span className="ui-ab__mark" aria-hidden="true">
      {logo ?? (
        <span className="ui-ab__initial" style={tone ? ({ "--tone": TONES[tone] } as CSSProperties) : undefined}>
          {[...name][0]?.toUpperCase()}
        </span>
      )}
    </span>
  );
}

const Folder = () => (
  <svg viewBox="0 0 24 24">
    <path d="M1.5 6.5A2.5 2.5 0 0 1 4 4h4.8l2.4 2.5H20A2.5 2.5 0 0 1 22.5 9v3h-21z" fill="#3b9bdc" />
    <rect x="1.5" y="8" width="21" height="12.5" rx="2.2" fill="#6bc0f7" />
  </svg>
);

export type OutcomeBoardProps = {
  agents: BoardAgent[];
  projects: BoardProject[];
  outputs?: BoardOutput[];
  leads?: BoardLead[];
  destinations?: BoardDestination[];
  /**
   * Oldest first; they draw the lines and fill the cards.
   * An id added after the first render sends light from the agent through the project to the output.
   */
  updates: BoardUpdate[];
  onReview?: (project: BoardProject) => void;
  /** Set makes the cards buttons. */
  onOpen?: (open: BoardOpen) => void;
  /** Id whose lines and joined cards stay; everything else fades. */
  highlight?: string | null;
  onHighlight?: (id: string | null) => void;
  labels?: Partial<OutcomeBoardLabels>;
  className?: string;
};

export function OutcomeBoard({
  agents,
  projects,
  outputs = [],
  leads = [],
  destinations = [],
  updates,
  onReview,
  onOpen,
  highlight,
  onHighlight,
  labels,
  className,
}: OutcomeBoardProps) {
  const words = { ...LABELS, ...labels };
  const canvas = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [inner, setInner] = useState<string | null>(null);
  const [lights, setLights] = useState<Light[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const timers = useRef(new Set<number>());
  const lastLight = useRef(0);

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => {
      const next: Record<string, Rect> = {};
      for (const card of el.querySelectorAll<HTMLElement>("[data-ab-id]"))
        next[card.dataset.abId!] = { x: card.offsetLeft, y: card.offsetTop, w: card.offsetWidth, h: card.offsetHeight };
      setRects((before) => (JSON.stringify(before) === JSON.stringify(next) ? before : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [agents, projects, outputs, leads, destinations, updates]);

  const { links, steps } = linksOf(agents, leads, destinations, updates);
  const rows: { kind: Kind; ids: string[] }[] = [
    { kind: "lead", ids: leads.map((lead) => lead.id) },
    { kind: "agent", ids: agents.map((agent) => agent.id) },
    { kind: "project", ids: projects.map((project) => project.id) },
    { kind: "output", ids: outputs.map((output) => output.id) },
    { kind: "destination", ids: destinations.map((destination) => destination.id) },
  ];
  const lanes = new Map(rows.flatMap(({ kind, ids }) => ids.map((id, i) => [spot(kind, id), (i + 1) / (ids.length + 1)] as const)));
  const lines = links.flatMap((link) => {
    const [a, b] = [rects[link.from], rects[link.to]];
    return a && b ? [{ ...link, ...draw(a, b, lanes.get(link.from) ?? 0.5) }] : [];
  });

  useEffect(() => {
    const before = seen.current;
    seen.current = new Set(updates.map((update) => update.id));
    if (!before) return;
    const lengths = new Map(lines.map((line) => [line.key, line.length]));
    const added: Light[] = [];
    for (const { id } of updates) {
      if (before.has(id)) continue;
      let wait = 0;
      for (const link of steps.get(id) ?? []) {
        added.push({ id: (lastLight.current += 1), link, wait });
        wait += travel(lengths.get(link) ?? 0);
      }
    }
    if (added.length === 0) return;
    setLights((all) => [...all, ...added]);
    for (const light of added) {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        setLights((all) => all.filter((item) => item.id !== light.id));
      }, light.wait + travel(lengths.get(light.link) ?? 0) + 200);
      timers.current.add(timer);
    }
    // Lines are read as they stand when an update arrives; a later resize must not send its light again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updates]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const active = highlight ?? inner;
  const hover = (id: string | null) => {
    setInner(id);
    onHighlight?.(id);
  };
  const touched = new Set(updates.filter((u) => u.agent === active || u.project === active || u.output === active).map((u) => u.id));
  const stays = (link: Link) => active === null || (link.updates.size > 0 ? [...link.updates].some((id) => touched.has(id)) : link.ids.has(active));
  const keep = new Set([active, ...links.filter(stays).flatMap((link) => [link.from, link.to].map((end) => end.slice(end.indexOf(":") + 1)))]);

  const agentOf = new Map(agents.map((agent) => [agent.id, agent]));
  const toneOf = (id: string) => TONES[agentOf.get(id)?.tone ?? "slate"];

  const card = (kind: Kind, id: string, name: string, body: (heading: ReactNode) => ReactNode, extra?: string) => {
    const openable = onOpen && (kind === "agent" || kind === "project" || kind === "output");
    const heading = openable ? (
      <button type="button" className="ui-ab__open" onClick={() => onOpen({ kind, id })}>{name}</button>
    ) : (
      <span className="ui-ab__name">{name}</span>
    );
    return (
      <li
        key={id}
        className={cn("ui-ab__card", extra)}
        data-ab-id={spot(kind, id)}
        data-kind={kind}
        data-faded={(active !== null && !keep.has(id)) || undefined}
        onMouseEnter={() => hover(id)}
        onMouseLeave={() => hover(null)}
        onFocus={() => hover(id)}
        onBlur={() => hover(null)}
      >
        {body(heading)}
      </li>
    );
  };

  const ports = new Map<string, { x: number; y: number; color: string }>();
  for (const line of lines) {
    const [a, b] = [rects[line.from], rects[line.to]];
    for (const [key, x, y] of [[`${line.from}/out`, a.x + a.w / 2, a.y + a.h], [`${line.to}/in`, b.x + b.w / 2, b.y]] as const) {
      const before = ports.get(key);
      ports.set(key, { x, y, color: before && before.color !== line.color ? GREY : line.color });
    }
  }

  const widest = Math.max(1, ...rows.map((row) => row.ids.length));

  return (
    <div className={cn("ui-ab", className)} role="group" aria-label={words.title}>
      <style href="ui-agent-board" precedence="default">{css}</style>
      <div className="ui-ab__canvas" ref={canvas} style={{ minWidth: widest * 176 }}>
        {leads.length > 0 ? (
          <ul className="ui-ab__row">
            {leads.map((lead) =>
              card("lead", lead.id, lead.name, (heading) => (
                <div className="ui-ab__top">
                  <Mark logo={lead.logo} name={lead.name} tone={lead.tone ?? "slate"} />
                  <div className="ui-ab__text">{heading}</div>
                </div>
              )),
            )}
          </ul>
        ) : null}
        <ul className="ui-ab__row">
          {agents.map((agent) => {
            const count = updates.filter((update) => update.agent === agent.id).length;
            return card("agent", agent.id, agent.name, (heading) => (
              <div className="ui-ab__top">
                <Mark logo={agent.logo} name={agent.name} tone={agent.tone ?? "slate"} />
                <div className="ui-ab__text">
                  {heading}
                  <span className="ui-ab__sub ui-ab__fresh" key={count}>{words.updates(count)}</span>
                </div>
                {agent.status ? (
                  <span className="ui-ab__status" data-status={agent.status}>
                    {agent.status === "active" ? <span className="ui-ab__hidden">{words.active}</span> : null}
                  </span>
                ) : null}
              </div>
            ));
          })}
        </ul>
        <ul className="ui-ab__row">
          {projects.map((project) => {
            const own = updates.filter((update) => update.project === project.id);
            const latest = own.at(-1);
            const people = [...new Set(own.map((update) => update.agent))];
            const recent = own.slice(-CELLS);
            const { needs } = project;
            return card("project", project.id, project.name, (heading) => (
              <>
                <div className="ui-ab__top">
                  <Mark logo={project.source?.logo} name={project.name} />
                  <div className="ui-ab__text">
                    {heading}
                    {project.source ? <span className="ui-ab__sub">{project.source.name}</span> : null}
                  </div>
                </div>
                {needs ? (
                  <div className="ui-ab__note ui-ab__note--needs">
                    <span className="ui-ab__needs-who">
                      {[words.needsYou, needs.agent ? (agentOf.get(needs.agent)?.name ?? needs.agent) : null].filter(Boolean).join(" · ")}
                    </span>
                    {needs.text ? <span className="ui-ab__said">{needs.text}</span> : null}
                    {onReview ? (
                      <button type="button" className="ui-ab__review" onClick={() => onReview(project)}>{words.review}</button>
                    ) : null}
                  </div>
                ) : (
                  <div className="ui-ab__note">
                    {latest ? (
                      <div className="ui-ab__latest ui-ab__fresh" key={latest.id}>
                        <span className="ui-ab__who" style={{ "--tone": toneOf(latest.agent) } as CSSProperties}>{agentOf.get(latest.agent)?.name ?? latest.agent}</span>
                        <span className="ui-ab__said" title={latest.text}>{latest.text}</span>
                      </div>
                    ) : (
                      <span className="ui-ab__sub">{words.empty}</span>
                    )}
                  </div>
                )}
                <div className="ui-ab__strip" aria-hidden="true">
                  {Array.from({ length: CELLS - recent.length }, (_, i) => <i key={i} />)}
                  {recent.map((update) => (
                    <i key={update.id} data-on="true" style={{ background: toneOf(update.agent) }} />
                  ))}
                </div>
                <div className="ui-ab__foot">
                  <span className="ui-ab__people">
                    {people.map((id) => {
                      const name = agentOf.get(id)?.name ?? id;
                      return (
                        <span key={id} className="ui-ab__person" role="img" aria-label={name} title={name}>
                          <Mark logo={agentOf.get(id)?.logo} name={name} tone={agentOf.get(id)?.tone ?? "slate"} />
                        </span>
                      );
                    })}
                  </span>
                  <span className="ui-ab__sub ui-ab__fresh" key={own.length}>{words.updates(own.length)}</span>
                </div>
              </>
            ), needs && "ui-ab__card--needs");
          })}
        </ul>
        {outputs.length > 0 ? (
          <ul className="ui-ab__row">
            {outputs.map((output) => {
              const own = updates.filter((update) => update.output === output.id);
              const ref = own.findLast((update) => update.ref)?.ref;
              return card("output", output.id, output.name, (heading) => (
                <div className="ui-ab__top">
                  <Mark logo={output.icon ?? <Folder />} name={output.name} />
                  <div className="ui-ab__text">
                    {heading}
                    <span className="ui-ab__sub ui-ab__fresh" key={own.length}>
                      {words.updates(own.length)}
                      {ref ? <> · <span className="ui-ab__ref">{ref}</span></> : null}
                    </span>
                  </div>
                </div>
              ));
            })}
          </ul>
        ) : null}
        {destinations.length > 0 ? (
          <ul className="ui-ab__row">
            {destinations.map((destination) =>
              card("destination", destination.id, destination.name, (heading) => (
                <div className="ui-ab__top">
                  <Mark logo={destination.icon} name={destination.name} />
                  <div className="ui-ab__text">{heading}</div>
                </div>
              )),
            )}
          </ul>
        ) : null}
        <svg className="ui-ab__lines" aria-hidden="true">
          {lines.map((line) => (
            <path key={line.key} className="ui-ab__line" d={line.d} stroke={line.color} data-faded={!stays(line) || undefined} data-strong={(active !== null && stays(line)) || undefined} />
          ))}
          {lights.map((light) => {
            const line = lines.find((item) => item.key === light.link);
            if (!line) return null;
            return (
              <g key={light.id} className="ui-ab__light" stroke={line.color} style={{ "--ms": `${travel(line.length)}ms`, "--wait": `${light.wait}ms`, color: line.color } as CSSProperties}>
                {TAIL_LAYERS.map((share) => (
                  <path
                    key={share}
                    d={line.d}
                    strokeDasharray={`${TAIL * share} ${line.length + TAIL * 2}`}
                    style={{ "--from": TAIL * share, "--to": TAIL * share - line.length - TAIL } as CSSProperties}
                  />
                ))}
              </g>
            );
          })}
          {[...ports].map(([key, port]) => (
            <circle key={key} className="ui-ab__port" cx={port.x} cy={port.y} r="3.5" stroke={port.color} />
          ))}
        </svg>
      </div>
    </div>
  );
}

const css = `
.ui-ab {
  --ui-ab-surface: var(--jk-surface, #fff);
  --ui-ab-border: var(--jk-line, #e7e7e9);
  --ui-ab-ink: var(--jk-ink, #18181b);
  --ui-ab-muted: var(--jk-sub, #74747c);
  --ui-ab-focus: var(--jk-focus, #2563eb);
  --ui-ab-needs: var(--jk-warm-text, #8a5a00);
  --ui-ab-needs-tint: var(--jk-warm-tint, #fff3d6);
  --ui-ab-needs-line: var(--jk-warm-line, #f6dc9c);
  --ui-ab-primary: var(--jk-primary, #0abe3a);
  --ui-ab-primary-hover: var(--jk-primary-hover, #09a834);
  --ui-ab-on-primary: var(--jk-on-primary, #ffffff);
  --ui-ab-active: var(--jk-green, #22b573);
  --ui-ab-on-tone: #fff;
  --ui-ab-grey: color-mix(in srgb, var(--ui-ab-ink) 34%, var(--ui-ab-surface));
  --ui-ab-fill: color-mix(in srgb, var(--ui-ab-ink) 4%, var(--ui-ab-surface));
  width: 100%; overflow-x: auto; color: var(--ui-ab-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); font-size: var(--jk-text-small, 12.5px); line-height: 16px;
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-ab {
  --ui-ab-surface: var(--jk-surface, #1b1b1e);
  --ui-ab-border: var(--jk-line, #323236);
  --ui-ab-ink: var(--jk-ink, #fafafa);
  --ui-ab-muted: var(--jk-sub, #a1a1aa);
  --ui-ab-focus: var(--jk-focus, #60a5fa);
  --ui-ab-needs: var(--jk-warm-text, #d6a25b);
  --ui-ab-needs-tint: var(--jk-warm-tint, #332a12);
  --ui-ab-needs-line: var(--jk-warm-line, #523c00);
  --ui-ab-active: var(--jk-green, #4ade80);
}
.ui-ab *, .ui-ab *::before, .ui-ab *::after { box-sizing: border-box; }
.ui-ab__canvas { position: relative; display: grid; gap: 72px; padding: 4px; }
.ui-ab .ui-ab__row { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 8px; margin: 0; padding: 0 0; list-style: none; }
.ui-ab__card {
  position: relative; min-width: 0; padding: 8px 10px; border: 1px solid var(--ui-ab-border); border-radius: var(--jk-radius-l, 14px);
  background: var(--ui-ab-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); transition: opacity 200ms, border-color 200ms;
}
.ui-ab__card[data-kind="project"] { display: flex; flex-direction: column; padding: 9px 6px 6px; }
.ui-ab__card[data-faded] { opacity: 0.4; }
.ui-ab__card--needs { border-color: var(--ui-ab-needs-line); }
.ui-ab__card:has(.ui-ab__open):hover { border-color: color-mix(in srgb, var(--ui-ab-ink) 24%, var(--ui-ab-surface)); }
.ui-ab__top { display: flex; align-items: center; gap: 8px; min-height: 30px; }
[data-kind="project"] > .ui-ab__top { padding: 0 6px; }
.ui-ab__mark { flex: none; display: grid; place-items: center; width: 22px; height: 22px; }
.ui-ab__mark > svg { display: block; width: 100%; height: 100%; }
.ui-ab__initial { display: grid; place-items: center; width: 100%; height: 100%; border-radius: var(--jk-radius-xs, 7px); background: var(--ui-ab-fill); color: var(--ui-ab-muted); font-size: var(--jk-text-caption, 11px); font-weight: 600; line-height: 1; }
.ui-ab__initial[style] { border-radius: 50%; background: var(--tone); color: var(--ui-ab-on-tone); }
.ui-ab__text { flex: 1; display: grid; min-width: 0; }
.ui-ab__name, .ui-ab__sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-ab__name { font-weight: 550; }
.ui-ab__sub { color: var(--ui-ab-muted); font-size: var(--jk-text-caption, 11px); line-height: 16px; font-variant-numeric: tabular-nums; }
.ui-ab__ref { color: color-mix(in srgb, var(--ui-ab-ink) 78%, var(--ui-ab-surface)); }
/* Buttons repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-ab .ui-ab__open { display: block; width: 100%; margin: 0; padding: 0 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 550; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; outline: none; }
.ui-ab .ui-ab__open::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
.ui-ab__card:has(.ui-ab__open:focus-visible) { outline: 2px solid var(--ui-ab-focus); outline-offset: 1px; }
.ui-ab__status { flex: none; align-self: center; width: 7px; height: 7px; margin: 0 2px; border-radius: 50%; background: var(--ui-ab-grey); opacity: 0.7; transition: background-color 300ms, box-shadow 300ms; }
.ui-ab__status[data-status="active"] { background: var(--ui-ab-active); opacity: 1; box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--ui-ab-active) 24%, transparent); animation: ui-ab-breathe 2s ease-in-out infinite; }
.ui-ab__hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.ui-ab__note { flex: 1; min-height: 76px; margin: 12px 0 10px; padding: 6px 8px; border: 1px solid var(--ui-ab-border); border-radius: var(--jk-radius-s, 9px); background: var(--ui-ab-fill); }
.ui-ab__note--needs { display: grid; align-content: start; justify-items: start; gap: 2px; border-color: var(--ui-ab-needs-line); background: var(--ui-ab-needs-tint); }
.ui-ab__latest { display: grid; }
.ui-ab__who { overflow: hidden; color: color-mix(in srgb, var(--tone) 78%, var(--ui-ab-ink)); font-size: var(--jk-text-caption, 11px); font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.ui-ab__needs-who { color: var(--ui-ab-needs); font-size: var(--jk-text-caption, 11px); font-weight: 500; }
.ui-ab__said { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
.ui-ab .ui-ab__review { position: relative; z-index: 1; height: 24px; margin: 5px 0 0; padding: 0 8px; border: 0; border-radius: var(--jk-radius-xs, 6px); background: var(--ui-ab-primary); color: var(--ui-ab-on-primary); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 550; cursor: pointer; }
.ui-ab .ui-ab__review:hover { background: var(--ui-ab-primary-hover); }
.ui-ab .ui-ab__review:focus-visible { outline: 2px solid var(--ui-ab-focus); outline-offset: 2px; }
.ui-ab__strip { display: flex; gap: 3px; padding: 0 6px; }
.ui-ab__strip i { flex: 1; height: 15px; border-radius: 2.5px; background: color-mix(in srgb, var(--ui-ab-ink) 6%, var(--ui-ab-surface)); }
.ui-ab__strip i[data-on] { opacity: 0.78; animation: ui-ab-pop 420ms cubic-bezier(0.34, 1.56, 0.64, 1) backwards; }
.ui-ab__foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 24px; margin-top: 9px; padding: 0 6px; }
.ui-ab__people { display: flex; }
.ui-ab__person { display: grid; place-items: center; width: 24px; height: 24px; margin-left: -6px; border: 1px solid var(--ui-ab-border); border-radius: 50%; background: var(--ui-ab-surface); animation: ui-ab-pop 420ms backwards; }
.ui-ab__person:first-child { margin-left: 0; }
.ui-ab__person .ui-ab__mark { width: 14px; height: 14px; }
.ui-ab__person .ui-ab__initial { font-size: var(--jk-text-caption, 11px); }
.ui-ab__fresh { animation: ui-ab-fresh 520ms ease-out backwards; }
.ui-ab__lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.ui-ab__line { fill: none; stroke-width: 1.5; opacity: 0.5; transition: opacity 200ms; animation: ui-ab-in 500ms backwards; }
.ui-ab__line[data-strong] { opacity: 0.95; }
.ui-ab__line[data-faded] { opacity: 0.1; }
.ui-ab__light { filter: drop-shadow(0 0 3px currentColor); }
.ui-ab__light path { fill: none; stroke-width: 2; stroke-opacity: 0.4; stroke-dashoffset: var(--from); animation: ui-ab-run var(--ms) cubic-bezier(0.45, 0.1, 0.55, 0.9) var(--wait) both; }
.ui-ab__port { fill: var(--ui-ab-surface); stroke-width: 1.5; transition: stroke 300ms; }
@keyframes ui-ab-run { from { stroke-dashoffset: var(--from); } to { stroke-dashoffset: var(--to); } }
@keyframes ui-ab-fresh { from { opacity: 0; filter: blur(5px); transform: translateY(3px); } }
@keyframes ui-ab-pop { from { opacity: 0; transform: scale(0.3); } }
@keyframes ui-ab-in { from { opacity: 0; } }
@keyframes ui-ab-breathe { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--ui-ab-active) 12%, transparent); } }
@media (prefers-reduced-motion: reduce) {
  .ui-ab, .ui-ab * { animation: none !important; transition: none !important; }
  .ui-ab__light { display: none; }
}
`;
