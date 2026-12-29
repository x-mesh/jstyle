"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const LoaderCircle = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type ConsensusAgent = {
  id: string;
  name: string;
  /** Dot color; without one agents take blue, purple, pink, orange and teal in turn. */
  color?: string;
};

export type ConsensusOption = {
  id: string;
  label: string;
  /** A few words under the label. */
  detail?: string;
  /** A small 14px icon before the label. */
  icon?: ReactNode;
};

export type ConsensusVote = {
  agent: string;
  /** Latest pick; leave out while the agent is still thinking. */
  option?: string;
  /** Shown when it disagrees with the consensus. */
  reason?: string;
};

const PALETTE = ["#3b82f6", "#8b5cf6", "#ec4899", "#f97316", "#14b8a6"];

function agentColor(index: number, color?: string): string {
  return color ?? PALETTE[index % PALETTE.length]!;
}

type Geometry = Record<string, { x: number; y: number }>;

type Elements = RefObject<Map<string, HTMLDivElement | null>>;

/** Where the lines start and end; measured again when a card moves or `layout` changes. */
function useGeometry(anchorRef: RefObject<SVGSVGElement | null>, agentRefs: Elements, optionRefs: Elements, layout: unknown[]): Geometry | null {
  const [geo, setGeo] = useState<Geometry | null>(null);
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const cards = [
      ...[...agentRefs.current].map(([id, el]) => ({ key: `${id}__a`, el, right: true })),
      ...[...optionRefs.current].map(([id, el]) => ({ key: `${id}__o`, el, right: false })),
    ];
    const measure = () => {
      const base = anchor.getBoundingClientRect();
      const zoom = anchor.currentCSSZoom ?? 1;
      const next: Geometry = {};
      for (const { key, el, right } of cards) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        next[key] = { x: ((right ? r.right : r.left) - base.left) / zoom, y: (r.top - base.top + r.height / 2) / zoom };
      }
      setGeo(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(anchor);
    for (const { el } of cards) if (el) observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `layout` lists what moves the cards
  }, [anchorRef, agentRefs, optionRefs, ...layout]);
  return geo;
}

/** Every text the component writes itself. */
export type VoteResultLabels = {
  title: string;
  round: (n: number) => string;
  thinking: string;
  dissenting: string;
  consensus: string;
  votes: (n: number, total: number) => string;
};

const LABELS: VoteResultLabels = {
  title: "Consensus",
  round: (n) => `Round ${n}`,
  thinking: "thinking",
  dissenting: "disagrees",
  consensus: "Consensus",
  votes: (n, total) => `${n}/${total}`,
};

type VoteResultProps = {
  /** The agents on the left. */
  agents: ConsensusAgent[];
  /** The answers on the right. */
  options: ConsensusOption[];
  /** One vote per agent, its latest pick. */
  votes: ConsensusVote[];
  /** The share of agents that must agree – more than this share makes a consensus, and a tie never does. @default 0.5 */
  quorum?: number;
  /** The round of the debate, shown in the status while it runs. */
  round?: number;
  /** What the agents answer, next to the title. */
  question?: string;
  /** Shown on top. @default "Consensus" */
  title?: string;
  labels?: Partial<VoteResultLabels>;
  className?: string;
};

const CSS = `
.ui-cns, .ui-cns * { box-sizing: border-box; }
:where(.ui-cns :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-cns {
  width: 100%;
  --ui-cns-surface: var(--jk-surface, #ffffff);
  --ui-cns-border: var(--jk-line-strong, #e4e4e7);
  --ui-cns-ink: var(--jk-ink, #18181b);
  --ui-cns-muted: var(--jk-sub, #71717a);
  --ui-cns-blue: var(--jk-blue, #2563eb);
  --ui-cns-blue-tint: var(--jk-p-e0effc, #e0effc);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-cns {
  --ui-cns-surface: var(--jk-surface, #18181b);
  --ui-cns-border: var(--jk-line-strong, #3f3f46);
  --ui-cns-ink: var(--jk-ink, #fafafa);
  --ui-cns-muted: var(--jk-sub, #a1a1aa);
  --ui-cns-blue: var(--jk-blue, #60a5fa);
  --ui-cns-blue-tint: var(--jk-p-e0effc, #28343d);
}
.ui-cns{width:100%;box-sizing:border-box;font-family:var(--jk-font, ui-sans-serif, system-ui, sans-serif);background:var(--ui-cns-surface);border:1px solid var(--ui-cns-border);border-radius:var(--jk-radius-l, 12px);overflow:hidden}
.ui-cns__head{display:flex;align-items:center;gap: 6px;padding: 7px 12px;border-bottom:1px solid var(--ui-cns-border)}
.ui-cns__title{font-size: var(--jk-text-ui, 13.5px);font-weight: 700;color:var(--ui-cns-ink);flex-shrink:0 }
.ui-cns__question{font-size: var(--jk-text-small, 12.5px);color:var(--ui-cns-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ui-cns__round{margin-left:auto;display:inline-flex;align-items:center;gap: 4px;font-size: var(--jk-text-caption, 11px);color:var(--ui-cns-blue);border:1px solid color-mix(in srgb,var(--ui-cns-blue) 40%,var(--ui-cns-border));border-radius:var(--jk-radius-pill, 999px);padding: 2px 8px;flex-shrink:0;font-variant-numeric:tabular-nums}
.ui-cns__round-dot{width:6px;height:6px;border-radius:50%;background:var(--ui-cns-blue);animation:ui-cns-pulse 1.4s ease-out infinite}
.ui-cns__body{display:grid;grid-template-columns:minmax(0,1fr) 28px minmax(0,1.2fr);gap: 0;padding: 12px 12px}
.ui-cns__col{min-width:0;display:flex;flex-direction:column;gap: 8px;position:relative;z-index:1}
.ui-cns__svg{grid-column:2;position:relative;overflow:visible;pointer-events:none}
.ui-cns__agent{display:flex;flex-wrap:wrap;align-items:center;gap: 6px;padding: 5px 8px;border:1px solid var(--ui-cns-border);border-radius:var(--jk-radius-s, 8px);background:var(--ui-cns-surface)}
.ui-cns__dot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.ui-cns__agent-name{font-size: var(--jk-text-small, 12.5px);font-weight:500;color:var(--ui-cns-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ui-cns__agent-state{margin-left:auto;display:inline-flex;align-items:center;gap: 4px;font-size: var(--jk-text-caption, 11px);color:var(--ui-cns-muted);min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.ui-cns__agent-state svg{flex:none}
.ui-cns__agent--thinking .ui-cns__dot{animation:ui-cns-pulse 1.4s ease-out infinite}
.ui-cns__agent--dissent{border-style:dashed}
.ui-cns__agent--dissent .ui-cns__agent-state{color:var(--ui-cns-ink)}
.ui-cns__reason{font-size: var(--jk-text-caption, 11px);color:var(--ui-cns-muted);padding: 4px 8px 4px 26px;line-height:1.4}
.ui-cns__option{display:flex;flex-wrap:wrap;align-items:center;gap: 4px 6px;padding: 5px 8px;border:1px solid var(--ui-cns-border);border-radius:var(--jk-radius-s, 8px);background:var(--ui-cns-surface);position:relative}
.ui-cns__option--consensus{border-color:color-mix(in srgb,var(--ui-cns-blue) 55%,var(--ui-cns-border));box-shadow:0 0 0 2px color-mix(in srgb,var(--ui-cns-blue) 14%,transparent)}
.ui-cns__option-icon{display:inline-flex;color:var(--ui-cns-muted);flex-shrink:0}
.ui-cns__option-body{min-width:0;flex:1 1 70px}
.ui-cns__option-label{font-size: var(--jk-text-small, 12.5px);font-weight:500;color:var(--ui-cns-ink);overflow-wrap:anywhere}
.ui-cns__option-detail{font-size: var(--jk-text-caption, 11px);color:var(--ui-cns-muted);overflow-wrap:anywhere}
.ui-cns__badge{display:inline-flex;align-items:center;gap: 4px;font-size: var(--jk-text-caption, 11px);font-variant-numeric:tabular-nums;border:1px solid var(--ui-cns-border);border-radius:var(--jk-radius-pill, 999px);padding: 1px 6px;color:var(--ui-cns-muted);flex-shrink:0}
.ui-cns__option--consensus .ui-cns__badge{color:var(--ui-cns-blue);border-color: transparent;background: var(--ui-cns-blue-tint)}
.ui-cns__check{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:var(--ui-cns-blue);color:var(--ui-cns-surface);flex-shrink:0}
.ui-cns__spin{animation:ui-cns-spin 1s linear infinite}
@keyframes ui-cns-spin{to{transform:rotate(360deg)}}
@keyframes ui-cns-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ui-cns-blue) 45%,transparent)}100%{box-shadow:0 0 0 6px transparent}}
@media (prefers-reduced-motion:reduce){.ui-cns__round-dot,.ui-cns__spin,.ui-cns__agent--thinking .ui-cns__dot{animation:none}}
`;

export function VoteResult({
  agents,
  options,
  votes,
  quorum = 0.5,
  round,
  question,
  title,
  labels,
  className,
}: VoteResultProps) {
  const words = { ...LABELS, ...labels };
  const svgRef = useRef<SVGSVGElement>(null);
  const agentRefs = useRef(new Map<string, HTMLDivElement | null>());
  const optionRefs = useRef(new Map<string, HTMLDivElement | null>());

  const voteByAgent = useMemo(
    () => new Map(votes.map((v) => [v.agent, v])),
    [votes]
  );

  const tally = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of votes) {
      if (v.option) counts.set(v.option, (counts.get(v.option) ?? 0) + 1);
    }
    let consensus: string | undefined;
    let best = 0;
    for (const o of options) {
      const n = counts.get(o.id) ?? 0;
      if (n > best) {
        best = n;
        consensus = o.id;
      }
    }
    const share = agents.length > 0 ? best / agents.length : 0;
    const tied = options.filter((o) => counts.get(o.id) === best).length > 1;
    return { counts, consensusId: share > quorum && !tied ? consensus : undefined };
  }, [votes, options, agents.length, quorum]);

  const geo = useGeometry(svgRef, agentRefs, optionRefs, [agents, options, votes]);

  return (
    <div className={cn("ui-cns", className)}>
      <style href="ui-cns" precedence="default">{CSS}</style>
      <div className="ui-cns__head">
        <span className="ui-cns__title">{title ?? words.title}</span>
        {question ? <span className="ui-cns__question">{question}</span> : null}
        {round !== undefined ? (
          <span className="ui-cns__round">
            <span className="ui-cns__round-dot" aria-hidden="true" />
            {words.round(round)}
          </span>
        ) : null}
      </div>
      <div className="ui-cns__body">
        <div className="ui-cns__col">
          {agents.map((a, i) => {
            const vote = voteByAgent.get(a.id);
            const thinking = !vote?.option;
            const dissent =
              !thinking &&
              tally.consensusId !== undefined &&
              vote?.option !== tally.consensusId;
            return (
              <div key={a.id}>
                <div
                  ref={(el) => {
                    agentRefs.current.set(a.id, el);
                  }}
                  className={cn(
                    "ui-cns__agent",
                    thinking && "ui-cns__agent--thinking",
                    dissent && "ui-cns__agent--dissent"
                  )}
                >
                  <span
                    className="ui-cns__dot"
                    style={{ background: agentColor(i, a.color) }}
                    aria-hidden="true"
                  />
                  <span className="ui-cns__agent-name">{a.name}</span>
                  <span className="ui-cns__agent-state">
                    {thinking ? (
                      <>
                        <LoaderCircle size={11} className="ui-cns__spin" />
                        {words.thinking}
                      </>
                    ) : dissent ? (
                      words.dissenting
                    ) : (
                      <>
                        <Check size={11} />
                        {options.find((o) => o.id === vote?.option)?.label}
                      </>
                    )}
                  </span>
                </div>
                {dissent && vote?.reason ? (
                  <div className="ui-cns__reason">{vote.reason}</div>
                ) : null}
              </div>
            );
          })}
        </div>
        <svg className="ui-cns__svg" ref={svgRef} width={24} height="100%" aria-hidden="true">
          {geo
            ? agents.map((a) => {
                const vote = voteByAgent.get(a.id);
                if (!vote?.option) return null;
                const from = geo[`${a.id}__a`];
                const to = geo[`${vote.option}__o`];
                if (!from || !to) return null;
                const mid = (from.x + to.x) / 2;
                return (
                  <path
                    key={a.id}
                    d={`M ${from.x} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.x} ${to.y}`}
                    fill="none"
                    stroke={
                      vote.option === tally.consensusId
                        ? "var(--ui-cns-blue)"
                        : "var(--ui-cns-border)"
                    }
                    strokeWidth={1.5}
                  />
                );
              })
            : null}
        </svg>
        <div className="ui-cns__col">
          {options.map((o) => {
            const n = tally.counts.get(o.id) ?? 0;
            const isConsensus = o.id === tally.consensusId;
            return (
              <div
                key={o.id}
                ref={(el) => {
                  optionRefs.current.set(o.id, el);
                }}
                className={cn(
                  "ui-cns__option",
                  isConsensus && "ui-cns__option--consensus"
                )}
              >
                {o.icon ? <span className="ui-cns__option-icon">{o.icon}</span> : null}
                <span className="ui-cns__option-body">
                  <div className="ui-cns__option-label">{o.label}</div>
                  {o.detail ? (
                    <div className="ui-cns__option-detail">{o.detail}</div>
                  ) : null}
                </span>
                {isConsensus ? (
                  <span className="ui-cns__check" role="img" aria-label={words.consensus}>
                    <Check size={10} />
                  </span>
                ) : null}
                <span className="ui-cns__badge">
                  {words.votes(n, agents.length)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
