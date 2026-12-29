"use client";

import { useMemo, useState, type SVGProps } from "react";
// Icons: Lucide, Copyright (c) 2026 Lucide Icons and Contributors, ISC License, https://lucide.dev/license

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const Bot = (props: IconProps) => <Icon {...props}><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Mail = (props: IconProps) => <Icon {...props}><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></Icon>;
const Pencil = (props: IconProps) => <Icon {...props}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></Icon>;
const Wrench = (props: IconProps) => <Icon {...props}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" /></Icon>;
const X = (props: IconProps) => <Icon {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type GateStatus = "open" | "approved" | "edited" | "rejected";

export type GateKind = "tool" | "file" | "agent" | "message";

export type GateDiffLine = { type: "add" | "del" | "ctx"; text: string };

export type GateDiff = { file: string; lines: GateDiffLine[] };

export type ApprovalGate = {
  id: string;
  agent: string;
  avatar?: string;
  kind: GateKind;
  action: string;
  reason: string;
  status: GateStatus;
  at?: string;
  input?: string;
  diff?: GateDiff[];
  files?: string[];
  context?: string;
  holds?: string[];
  note?: string;
};

export type ApprovalQueueProps = {
  gates: ApprovalGate[];
  task?: string;
  live?: boolean;
  onDecide?: (id: string, decision: "approved" | "edited" | "rejected", value?: string) => void;
  labels?: Partial<ApprovalQueueLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type ApprovalQueueLabels = {
  title: string;
  running: string;
  empty: string;
  waitsFor: string;
  save: string;
  cancel: string;
  change: string;
  reject: string;
  approve: string;
  show: string;
  decided: string;
  states: Record<Exclude<GateStatus, "open">, string>;
};

const LABELS: ApprovalQueueLabels = {
  title: "Approvals",
  running: "Running",
  empty: "No approval requests yet.",
  waitsFor: "Waits for:",
  save: "Save edit",
  cancel: "Cancel",
  change: "Change",
  reject: "Reject",
  approve: "Approve",
  show: "Show this request",
  decided: "Decided",
  states: { approved: "Approved", edited: "Edited", rejected: "Rejected" },
};

const KIND_ICON: Record<GateKind, typeof Bot> = { tool: Wrench, file: FileText, agent: Bot, message: Mail };

const AGT_CSS = `
.ui-agt, .ui-agt * { box-sizing: border-box; }
:where(.ui-agt :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-agt {
  width: 100%;
  --ui-agt-surface: var(--jk-surface, #ffffff);
  --ui-agt-soft: var(--jk-fill, #f4f4f5);
  --ui-agt-border: var(--jk-line-strong, #e4e4e7);
  --ui-agt-ink: var(--jk-ink, #18181b);
  --ui-agt-muted: var(--jk-sub, #71717a);
  --ui-agt-primary: var(--jk-primary, #18181b);
  --ui-agt-on-primary: var(--jk-on-primary, #ffffff);
  --ui-agt-blue: var(--jk-blue, #2563eb);
  --ui-agt-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-agt-green: var(--jk-green-text, #15803d);
  --ui-agt-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-agt-green-fill: var(--jk-green, #0abe3a);
  --ui-agt-amber: var(--jk-warm-text, #b45309);
  --ui-agt-amber-fill: var(--jk-yellow, #f9b000);
  --ui-agt-red: var(--jk-red-text, #c81e1e);
  --ui-agt-red-tint: var(--jk-pink-tint, #fde8ee);
  --ui-agt-amber-tint: var(--jk-warm-tint, #fff3d6);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-agt {
  --ui-agt-surface: var(--jk-surface, #18181b);
  --ui-agt-soft: var(--jk-fill, #27272a);
  --ui-agt-border: var(--jk-line-strong, #3f3f46);
  --ui-agt-ink: var(--jk-ink, #fafafa);
  --ui-agt-muted: var(--jk-sub, #a1a1aa);
  --ui-agt-primary: var(--jk-primary, #fafafa);
  --ui-agt-on-primary: var(--jk-on-primary, #18181b);
  --ui-agt-blue: var(--jk-blue, #60a5fa);
  --ui-agt-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-agt-green: var(--jk-green-text, #4ade80);
  --ui-agt-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-agt-green-fill: var(--jk-green, #0abe3a);
  --ui-agt-amber: var(--jk-warm-text, #fbbf24);
  --ui-agt-amber-fill: var(--jk-yellow, #f9b000);
  --ui-agt-red: var(--jk-red-text, #f87171);
  --ui-agt-red-tint: var(--jk-pink-tint, #3b2c30);
  --ui-agt-amber-tint: var(--jk-warm-tint, #332a12);
}
.ui-agt {
  color: var(--ui-agt-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  max-width: 560px;
}
.ui-agt__head { display: flex; align-items: baseline; gap: 6px; padding: 0 2px 7px; }
.ui-agt__title { font-size: var(--jk-text-ui, 13.5px); font-weight: 700; }
.ui-agt__task { font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-agt__live { margin-left: auto; flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-agt-muted); }
.ui-agt__livedot { width: 6px; height: 6px; border-radius: var(--jk-radius-pill, 999px); background: var(--ui-agt-green-fill); animation: ui-agt-blink 1.6s ease-in-out infinite; }
@keyframes ui-agt-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.ui-agt__stack { display: grid; }
.ui-agt__gate { border: 1px solid var(--ui-agt-border); border-radius: var(--jk-radius-l, 12px); background: var(--ui-agt-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.ui-agt__gate + .ui-agt__gate { margin-top: 6px; }
.ui-agt .ui-agt__behindbtn { display: flex; align-items: center; gap: 6px; width: 100%; border: 0; background: none; font: inherit; padding: 8px 12px; cursor: pointer; text-align: left; }
.ui-agt__behindbar { width: 8px; align-self: center; border-radius: 50%; background: var(--ui-agt-amber-fill); flex: none; height: 8px; }
.ui-agt__behindtitle { font-size: var(--jk-text-small, 12.5px); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-agt__behindagent { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); flex: none; }
.ui-agt__ghead { display: flex; align-items: flex-start; gap: 8px; padding: 8px 12px 0; }
.ui-agt__gicon { width: 24px; height: 24px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-agt-border); background: var(--ui-agt-soft); display: grid; place-items: center; font-size: var(--jk-text-caption, 11px); flex: none; }
.ui-agt__gtitles { min-width: 0; flex: 1; }
.ui-agt__gaction { font-size: var(--jk-text-small, 12.5px); font-weight: 700; }
.ui-agt__greason { margin-top: 1px; font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); line-height: 1.4; }
.ui-agt__gmeta { text-align: right; flex: none; }
.ui-agt__gagent { font-size: var(--jk-text-caption, 11px); font-weight: 700; }
.ui-agt__gat { margin-top: 1px; font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); }
.ui-agt__gbody { padding: 7px 12px 0; display: grid; gap: 6px; }
.ui-agt__ctx { font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); background: var(--ui-agt-soft); border-radius: var(--jk-radius-s, 8px); padding: 4px 8px; line-height: 1.45; }
.ui-agt__diff { border: 1px solid var(--ui-agt-border); border-radius: var(--jk-radius-s, 8px); overflow: hidden; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace; font-size: var(--jk-text-caption, 11px); }
.ui-agt__difffile { display: block; background: var(--ui-agt-soft); border-bottom: 1px solid var(--ui-agt-border); padding: 4px 8px; font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); font-weight: 600; }
.ui-agt__difflines { padding: 4px 0; }
.ui-agt__dline { padding: 0 8px; white-space: pre-wrap; line-height: 1.5; }
.ui-agt__dline--add { background: var(--ui-agt-green-tint); color: var(--ui-agt-green); }
.ui-agt__dline--del { background: var(--ui-agt-red-tint); color: var(--ui-agt-red); }
.ui-agt__dline::before { content: ""; display: inline-block; width: 10px; }
.ui-agt__dline--add::before { content: "+"; margin-left: -10px; width: 10px; }
.ui-agt__dline--del::before { content: "−"; margin-left: -10px; width: 10px; }
.ui-agt__input { border: 1px solid var(--ui-agt-border); border-radius: var(--jk-radius-s, 8px); background: var(--ui-agt-soft); padding: 6px 8px; font-size: var(--jk-text-caption, 11px); line-height: 1.5; white-space: pre-wrap; font-family: inherit; overflow-wrap: anywhere; }
.ui-agt .ui-agt__editarea { width: 100%; border: 1px solid color-mix(in srgb, var(--ui-agt-blue) 45%, var(--ui-agt-border)); border-radius: var(--jk-radius-s, 8px); background: var(--ui-agt-surface); font: inherit; font-size: var(--jk-text-caption, 11px); padding: 6px 8px; resize: vertical; min-height: 46px; color: var(--ui-agt-ink); }
.ui-agt .ui-agt__editarea:focus { outline: 2px solid color-mix(in srgb, var(--ui-agt-blue) 40%, transparent); outline-offset: 1px; }
.ui-agt__files { display: flex; flex-wrap: wrap; gap: 4px; }
.ui-agt__filechip { font-size: var(--jk-text-caption, 11px); border: 1px solid var(--ui-agt-border); border-radius: var(--jk-radius-xs, 6px); padding: 2px 6px; background: var(--ui-agt-soft); color: var(--ui-agt-muted); }
.ui-agt__holds { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); }
.ui-agt__holdchip { border: 0; color: var(--ui-agt-amber); border-radius: var(--jk-radius-xs, 6px); padding: 1px 6px; background: var(--ui-agt-amber-tint); }
.ui-agt__gfoot { display: flex; align-items: center; gap: 6px; padding: 7px 12px 8px; }
.ui-agt .ui-agt__btn { display: inline-flex; align-items: center; gap: 4px; border-radius: var(--jk-radius-xs, 6px); border: 1px solid var(--ui-agt-border); background: var(--ui-agt-surface); font: inherit; font-size: var(--jk-text-caption, 11px); font-weight: 600; min-height: 24px; padding: 0 9px; cursor: pointer; color: var(--ui-agt-ink); }
.ui-agt .ui-agt__btn:hover { background: var(--ui-agt-soft); }
.ui-agt .ui-agt__btn--primary { border-color: var(--ui-agt-primary); background: var(--ui-agt-primary); color: var(--ui-agt-on-primary); }
.ui-agt .ui-agt__btn--primary:hover { background: var(--ui-agt-primary); opacity: 0.88; }
.ui-agt__btn svg { width: 12px; height: 12px; }
.ui-agt__spacer { flex: 1; }
.ui-agt__dtext { min-width: 0; display: grid; }
.ui-agt__note { font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-agt__decided { margin-top: 18px; }
.ui-agt__decidedhead { font-size: var(--jk-text-caption, 11px); font-weight: 700; color: var(--ui-agt-muted); text-transform: uppercase; letter-spacing: 0.04em; padding: 0 2px 4px; }
.ui-agt__decidedrow { display: flex; align-items: center; gap: 7px; padding: 5px 4px; border-bottom: 1px solid color-mix(in srgb, var(--ui-agt-border) 60%, transparent); }
.ui-agt__dstatus { width: 18px; height: 18px; border-radius: var(--jk-radius-pill, 999px); display: grid; place-items: center; flex: none; }
.ui-agt__dstatus svg { width: 10px; height: 10px; }
.ui-agt__dstatus--approved { background: var(--ui-agt-green-tint); color: var(--ui-agt-green); }
.ui-agt__dstatus--edited { background: var(--ui-agt-blue-tint); color: var(--ui-agt-blue); }
.ui-agt__dstatus--rejected { background: var(--ui-agt-red-tint); color: var(--ui-agt-red); }
.ui-agt__daction { font-size: var(--jk-text-caption, 11px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-agt__dat { margin-left: auto; font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); flex: none; }
.ui-agt__empty { font-size: var(--jk-text-caption, 11px); color: var(--ui-agt-muted); border: 1px dashed var(--ui-agt-border); border-radius: var(--jk-radius-l, 12px); padding: 12px 12px; text-align: center; }
@media (prefers-reduced-motion: reduce) {
  .ui-agt * { animation: none !important; transition: none !important; }
}
`;

export function ApprovalQueue({ gates, task, live = false, onDecide, labels, className }: ApprovalQueueProps) {
  const text = { ...LABELS, ...labels };
  const [frontId, setFrontId] = useState<string | null>(null);
  const [decided, setDecided] = useState<Record<string, { status: GateStatus; note?: string }>>({});
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const effective = (g: ApprovalGate) => (g.status === "open" ? (decided[g.id]?.status ?? g.status) : g.status);
  const openGates = gates.filter((g) => effective(g) === "open");
  const decidedGates = gates.filter((g) => effective(g) !== "open");

  const front = useMemo(() => {
    if (openGates.length === 0) return null;
    const hit = frontId !== null ? openGates.find((g) => g.id === frontId) : undefined;
    return hit ?? openGates[0];
  }, [openGates, frontId]);

  const editing = front !== null && editId === front.id;
  const behind = openGates.filter((g) => g.id !== front?.id);

  const decide = (g: ApprovalGate, decision: "approved" | "edited" | "rejected", value?: string) => {
    setDecided((m) => ({ ...m, [g.id]: { status: decision, note: value } }));
    onDecide?.(g.id, decision, value);
    setEditId(null);
    setDraft("");
  };

  const startEdit = (g: ApprovalGate) => {
    setDraft(g.input ?? "");
    setEditId(g.id);
  };

  const running = openGates.length === 0;
  const KindIcon = front ? KIND_ICON[front.kind] : Bot;

  return (
    <div className={cn("ui-agt", className)}>
      <style href="ui-agt" precedence="default">
        {AGT_CSS}
      </style>
      <div className="ui-agt__head">
        <span className="ui-agt__title">{text.title}</span>
        {task && <span className="ui-agt__task">{task}</span>}
        {live && running && (
          <span className="ui-agt__live">
            <span className="ui-agt__livedot" />
            {text.running}
          </span>
        )}
      </div>

      {gates.length === 0 ? (
        <div className="ui-agt__empty">{text.empty}</div>
      ) : (
        <>
          {openGates.length > 0 && (
            <div className="ui-agt__stack">
              {front && (
                <div className="ui-agt__gate">
                  <div className="ui-agt__ghead">
                    <span className="ui-agt__gicon">{front.avatar || <KindIcon size={14} />}</span>
                    <div className="ui-agt__gtitles">
                      <div className="ui-agt__gaction">{front.action}</div>
                      <div className="ui-agt__greason">{front.reason}</div>
                    </div>
                    <div className="ui-agt__gmeta">
                      <div className="ui-agt__gagent">{front.agent}</div>
                      {front.at && <div className="ui-agt__gat">{front.at}</div>}
                    </div>
                  </div>
                  <div className="ui-agt__gbody">
                    {front.context && <div className="ui-agt__ctx">{front.context}</div>}
                    {front.diff?.map((d, i) => (
                      <div key={i} className="ui-agt__diff">
                        <span className="ui-agt__difffile">{d.file}</span>
                        <div className="ui-agt__difflines">
                          {d.lines.map((l, j) => (
                            <div key={j} className={cn("ui-agt__dline", `ui-agt__dline--${l.type}`)}>{l.text}</div>
                          ))}
                        </div>
                      </div>
                    ))}
                    {editing ? (
                      <textarea
                        className="ui-agt__editarea"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={4}
                        aria-label={front.action}
                        autoFocus
                      />
                    ) : front.input ? (
                      <div className="ui-agt__input">{front.input}</div>
                    ) : null}
                    {front.files && front.files.length > 0 && (
                      <div className="ui-agt__files">
                        {front.files.map((f, i) => (
                          <span key={i} className="ui-agt__filechip">{f}</span>
                        ))}
                      </div>
                    )}
                    {front.holds && front.holds.length > 0 && (
                      <div className="ui-agt__holds">
                        {text.waitsFor}
                        {front.holds.map((h, i) => (
                          <span key={i} className="ui-agt__holdchip">{h}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="ui-agt__gfoot">
                    {editing ? (
                      <>
                        <button
                          type="button"
                          className="ui-agt__btn ui-agt__btn--primary"
                          onClick={() => decide(front, "edited", draft)}
                        >
                          <Check />
                          {text.save}
                        </button>
                        <button type="button" className="ui-agt__btn" onClick={() => setEditId(null)}>
                          {text.cancel}
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="ui-agt__btn" onClick={() => startEdit(front)}>
                          <Pencil />
                          {text.change}
                        </button>
                        <span className="ui-agt__spacer" />
                        <button type="button" className="ui-agt__btn" onClick={() => decide(front, "rejected")}>
                          <X />
                          {text.reject}
                        </button>
                        <button
                          type="button"
                          className="ui-agt__btn ui-agt__btn--primary"
                          onClick={() => decide(front, "approved")}
                        >
                          <Check />
                          {text.approve}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
              {behind.map((g) => (
                <div key={g.id} className="ui-agt__gate ui-agt__gate--behind">
                  <button
                    type="button"
                    className="ui-agt__behindbtn"
                    onClick={() => setFrontId(g.id)}
                    title={text.show}
                  >
                    <span className="ui-agt__behindbar" />
                    <span className="ui-agt__behindtitle">{g.action}</span>
                    <span className="ui-agt__behindagent">{g.agent}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {decidedGates.length > 0 && (
            <div className="ui-agt__decided">
              <div className="ui-agt__decidedhead">{text.decided}</div>
              {[...decidedGates].reverse().map((g) => {
                const st = effective(g);
                const note = decided[g.id]?.note ?? g.note;
                return (
                  <div key={g.id} className="ui-agt__decidedrow">
                    <span className={cn("ui-agt__dstatus", `ui-agt__dstatus--${st}`)} role="img" aria-label={st === "open" ? undefined : text.states[st]} title={st === "open" ? undefined : text.states[st]}>
                      {st === "rejected" ? <X /> : <Check />}
                    </span>
                    <span className="ui-agt__dtext">
                      <span className="ui-agt__daction">{g.action}</span>
                      {note && <span className="ui-agt__note">{note}</span>}
                    </span>
                    <span className="ui-agt__dat">{g.at ?? ""}</span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
