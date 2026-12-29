"use client";

import { type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const CircleCheck = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" /></Icon>;
const CircleDashed = (props: IconProps) => <Icon {...props}><path d="M10.1 2.182a10 10 0 0 1 3.8 0" /><path d="M13.9 21.818a10 10 0 0 1-3.8 0" /><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" /><path d="M2.182 13.9a10 10 0 0 1 0-3.8" /><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" /><path d="M21.818 10.1a10 10 0 0 1 0 3.8" /><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" /><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" /></Icon>;
const CircleX = (props: IconProps) => <Icon {...props}><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></Icon>;
const Loader2 = (props: IconProps) => <Icon {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const RotateCcw = (props: IconProps) => <Icon {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type RctStatus = "open" | "checking" | "ruled-out" | "confirmed";

export interface RctEvidence {
  /** Its label — "Log", "Diff", "Tool call". */
  kind: string;
  source?: string;
  /** The lines, shown as code. */
  content: string;
}

export interface RctCause {
  id: string;
  title: string;
  /** A small mark before the title, e.g. the tool's logo; gray when ruled out. */
  icon?: ReactNode;
  /** The files it touches — the first shows as a chip, the rest as "+N". */
  files?: string[];
  /** For its children: "or" — one is enough; "and" — only together. */
  gate?: "or" | "and";
  status?: RctStatus;
  /** Why it was ruled out or confirmed, in a sentence. */
  verdict?: string;
  evidence?: RctEvidence;
  /** When it was checked, in ms. */
  at?: number;
  children?: RctCause[];
}

export interface CauseFinderProps {
  /** The failure on top — its children are the first hypotheses. */
  failure: RctCause & { detail?: string };
  /** Fix it or Retry from here on a root cause; without it the evidence is read only. */
  onAction?: (cause: RctCause, action: "fix" | "retry") => void;
  /** Heading of the bar. */
  title?: string;
  labels?: Partial<CauseFinderLabels>;
  className?: string;
}

function rctDefaultTime(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Every text the component writes itself. */
export type CauseFinderLabels = {
  title: string;
  status: Record<RctStatus, string>;
  all: string;
  any: string;
  time: (ms: number) => string;
  more: (n: number) => string;
  fix: string;
  retry: string;
};

const LABELS: CauseFinderLabels = {
  title: "Root cause",
  status: { open: "Open", checking: "Checking", "ruled-out": "Ruled out", confirmed: "Confirmed" },
  all: "All of these",
  any: "Any of these",
  time: rctDefaultTime,
  more: (n) => `+${n}`,
  fix: "Fix it",
  retry: "Retry from here",
};

function rctStatusIcon(status: RctStatus | undefined): ReactNode {
  switch (status) {
    case "checking":
      return <Loader2 size={13} className="ui-rct__spin" />;
    case "confirmed":
      return <CircleCheck size={13} className="ui-rct__s--ok" />;
    case "ruled-out":
      return <CircleX size={13} className="ui-rct__s--mute" />;
    default:
      return <CircleDashed size={13} className="ui-rct__s--mute" />;
  }
}

const RCT_CSS = `
.ui-rct, .ui-rct * { box-sizing: border-box; }
:where(.ui-rct :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-rct {
  width: 100%;
  --ui-rct-surface: var(--jk-surface, #ffffff);
  --ui-rct-border: var(--jk-line-strong, #e4e4e7);
  --ui-rct-ink: var(--jk-ink, #18181b);
  --ui-rct-muted: var(--jk-sub, #71717a);
  --ui-rct-focus: var(--jk-focus, #2563eb);
  --ui-rct-green: var(--jk-green-text, #15803d);
  --ui-rct-green-soft: var(--jk-p-f3fbf4, #f3fbf4);
  --ui-rct-red: var(--jk-red-text, #c81e1e);
  --ui-rct-primary: var(--jk-primary, #18181b);
  --ui-rct-on-primary: var(--jk-on-primary, #ffffff);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-rct {
  --ui-rct-surface: var(--jk-surface, #18181b);
  --ui-rct-border: var(--jk-line-strong, #3f3f46);
  --ui-rct-ink: var(--jk-ink, #fafafa);
  --ui-rct-muted: var(--jk-sub, #a1a1aa);
  --ui-rct-focus: var(--jk-focus, #60a5fa);
  --ui-rct-green: var(--jk-green-text, #4ade80);
  --ui-rct-green-soft: var(--jk-p-f3fbf4, #212722);
  --ui-rct-red: var(--jk-red-text, #f87171);
  --ui-rct-primary: var(--jk-primary, #fafafa);
  --ui-rct-on-primary: var(--jk-on-primary, #18181b);
}
.ui-rct { background: var(--ui-rct-surface); border: 1px solid var(--ui-rct-border); border-radius: var(--jk-radius-l, 12px); font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif); color: var(--ui-rct-ink); --ui-rct-line: color-mix(in srgb, var(--ui-rct-border) 80%, var(--ui-rct-muted)); }
.ui-rct__bar { display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-bottom: 1px solid var(--ui-rct-border); font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-rct__tree { padding: 10px 12px; }
.ui-rct__node { position: relative; border: 1px solid var(--ui-rct-border); border-radius: var(--jk-radius, 10px); padding: 7px 10px; background: var(--ui-rct-surface); font-size: var(--jk-text-small, 12.5px); }
.ui-rct__node + .ui-rct__node { margin-top: 8px; }
.ui-rct__node--lit { border-color: var(--ui-rct-border); }
.ui-rct__node--root { background: var(--ui-rct-green-soft); border-color: color-mix(in srgb, var(--ui-rct-primary) 55%, var(--ui-rct-border)); }
.ui-rct__children { margin: 10px 0 0 10px; padding: 0 0 0 14px; border-left: 1px solid var(--ui-rct-line); }
.ui-rct__children > .ui-rct__node::before { content: ""; position: absolute; left: -18px; top: 22px; width: 18px; border-top: 1px solid var(--ui-rct-line); }
.ui-rct__row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ui-rct__icon { display: inline-flex; }
.ui-rct__icon--mute { filter: grayscale(1); opacity: .5; }
.ui-rct__title { font-weight: 600; max-width: calc(100% - 26px); }
.ui-rct__gate { font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-rct-muted); border: 1px solid var(--ui-rct-border); border-radius: 4px; padding: 1px 4px; }
.ui-rct__detail { font-size: var(--jk-text-caption, 11px); color: var(--ui-rct-muted); }
.ui-rct__status { margin-left: auto; display: inline-flex; }
.ui-rct__at { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-rct-muted); font-variant-numeric: tabular-nums; }
.ui-rct__status + .ui-rct__at { margin-left: 0; }
.ui-rct__s--ok { color: var(--ui-rct-green); }
.ui-rct__s--fail { color: var(--ui-rct-red); }
.ui-rct__s--mute { color: var(--ui-rct-muted); }
.ui-rct__spin { animation: ui-rct-spin 1s linear infinite; }
.ui-rct__files { display: flex; gap: 5px; margin-top: 6px; align-items: center; }
.ui-rct__file { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: var(--jk-text-caption, 11px); background: color-mix(in srgb, var(--ui-rct-muted) 12%, var(--ui-rct-surface)); border: 1px solid var(--ui-rct-border); border-radius: 5px; padding: 1px 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; }
.ui-rct__more { font-size: var(--jk-text-caption, 11px); color: var(--ui-rct-muted); }
.ui-rct__verdict { margin: 8px 0 0; font-size: var(--jk-text-caption, 11px); color: var(--ui-rct-muted); }
.ui-rct__card { margin-top: 8px; border: 1px solid var(--ui-rct-border); border-radius: var(--jk-radius-s, 8px); overflow: hidden; }
.ui-rct__cardhead { display: flex; gap: 6px; align-items: center; padding: 4px 8px; border-bottom: 1px solid var(--ui-rct-border); font-size: var(--jk-text-caption, 11px); }
.ui-rct__kind { font-weight: 600; }
.ui-rct__source { color: var(--ui-rct-muted); }
.ui-rct__code { margin: 0; padding: 6px 8px; font-size: var(--jk-text-caption, 11px); line-height: 1.5; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; background: color-mix(in srgb, var(--ui-rct-muted) 6%, var(--ui-rct-surface)); overflow-x: auto; white-space: pre; }
.ui-rct__paths { display: flex; flex-wrap: wrap; gap: 5px; padding: 4px 8px; border-top: 1px solid var(--ui-rct-border); }
.ui-rct__paths code { font-size: var(--jk-text-caption, 11px); color: var(--ui-rct-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; }
.ui-rct__actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.ui-rct .ui-rct__action { white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 500; min-height: 24px; padding: 0 8px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-rct-border); background: var(--ui-rct-surface); color: var(--ui-rct-ink); cursor: pointer; }
.ui-rct .ui-rct__action:hover { border-color: var(--ui-rct-primary); }
.ui-rct .ui-rct__action:focus-visible { outline: 2px solid var(--ui-rct-focus); outline-offset: 1px; }
.ui-rct .ui-rct__action--primary { background: var(--ui-rct-primary); color: var(--ui-rct-on-primary); border-color: var(--ui-rct-primary); }
.ui-rct .ui-rct__action--primary:hover { opacity: .88; }
@media (max-width: 520px) { .ui-rct__tree { padding: 7px 8px; } .ui-rct__children { margin-left: 0; padding-left: 10px; } .ui-rct__children > .ui-rct__node::before { left: -10px; width: 10px; } }
@keyframes ui-rct-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ui-rct__spin { animation: none; } }
`;

function rctLit(node: RctCause): boolean {
  if (node.status === "ruled-out") return false;
  if (node.status === "confirmed") return true;
  if (!node.children?.length) return false;
  return node.gate === "and" ? node.children.every(rctLit) : node.children.some(rctLit);
}

interface RctBranchProps {
  cause: RctCause & { detail?: string };
  depth: number;
  onAction?: (cause: RctCause, action: "fix" | "retry") => void;
  words: CauseFinderLabels;
}

function RctBranch({ cause, depth, onAction, words }: RctBranchProps) {
  const isRoot = cause.status === "confirmed" && !cause.children?.some(rctLit);
  const lit = rctLit(cause);
  return (
    <div
      className={cn(
        "ui-rct__node",
        lit && "ui-rct__node--lit",
        isRoot && "ui-rct__node--root",
      )}
    >
      <div className="ui-rct__row">
        {cause.icon && (
          <span
            className={cn(
              "ui-rct__icon",
              cause.status === "ruled-out" && "ui-rct__icon--mute",
            )}
          >
            {cause.icon}
          </span>
        )}
        <span className="ui-rct__title">{cause.title}</span>
        {(cause.children?.length ?? 0) > 1 ? (
          <span className="ui-rct__gate">
            {cause.gate === "and" ? words.all : words.any}
          </span>
        ) : null}
        {depth === 0 && cause.detail ? (
          <span className="ui-rct__detail">{cause.detail}</span>
        ) : null}
        {(depth > 0 || cause.status) && (
          <span className="ui-rct__status" role="img" aria-label={words.status[cause.status ?? "open"]} title={words.status[cause.status ?? "open"]}>
            {rctStatusIcon(cause.status)}
          </span>
        )}
        {cause.at != null && (
          <span className="ui-rct__at">{words.time(cause.at)}</span>
        )}
      </div>
      {cause.files?.length ? (
        <div className="ui-rct__files">
          <code className="ui-rct__file">{cause.files[0]}</code>
          {cause.files.length > 1 && (
            <span className="ui-rct__more" title={cause.files.slice(1).join("\n")}>{words.more(cause.files.length - 1)}</span>
          )}
        </div>
      ) : null}
      {(cause.verdict || cause.evidence) && (
        <div className="ui-rct__evidence">
          {cause.verdict && <p className="ui-rct__verdict">{cause.verdict}</p>}
          {cause.evidence && (
            <div className="ui-rct__card">
              <div className="ui-rct__cardhead">
                <span className="ui-rct__kind">{cause.evidence.kind}</span>
                {cause.evidence.source && (
                  <span className="ui-rct__source">{cause.evidence.source}</span>
                )}
              </div>
              <pre className="ui-rct__code">{cause.evidence.content}</pre>
              {cause.files?.length ? (
                <div className="ui-rct__paths">
                  {cause.files.map((f) => (
                    <code key={f}>{f}</code>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}
      {isRoot && onAction && (
        <div className="ui-rct__actions">
          <button
            type="button"
            className="ui-rct__action ui-rct__action--primary"
            onClick={() => onAction(cause, "fix")}
          >
            <Wrench size={12} /> {words.fix}
          </button>
          <button
            type="button"
            className="ui-rct__action"
            onClick={() => onAction(cause, "retry")}
          >
            <RotateCcw size={12} /> {words.retry}
          </button>
        </div>
      )}
      {cause.children?.length ? (
        <div className="ui-rct__children">
          {cause.children.map((c) => (
            <RctBranch
              key={c.id}
              cause={c}
              depth={depth + 1}
              onAction={onAction}
              words={words}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function CauseFinder({
  failure,
  onAction,
  title,
  labels,
  className,
}: CauseFinderProps) {
  const words = { ...LABELS, ...labels };
  return (
    <div className={cn("ui-rct", className)}>
      <style href="ui-rct" precedence="default">{RCT_CSS}</style>
      <div className="ui-rct__bar">
        <CircleX size={13} className="ui-rct__s--fail" />
        {title ?? words.title}
      </div>
      <div className="ui-rct__tree">
        <RctBranch cause={failure} depth={0} onAction={onAction} words={words} />
      </div>
    </div>
  );
}
