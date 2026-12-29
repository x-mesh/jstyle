"use client";

import { useState, type ReactNode, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowDown = (props: IconProps) => <Icon {...props}><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></Icon>;
const Brain = (props: IconProps) => <Icon {...props}><path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" /></Icon>;
const CaseSensitive = (props: IconProps) => <Icon {...props}><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16" /><path d="M22 9v7" /><path d="M3.304 13h6.392" /><circle cx="18.5" cy="12.5" r="3.5" /></Icon>;
const Check = (props: IconProps) => <Icon {...props}><path d="M20 6 9 17l-5-5" /></Icon>;
const FileText = (props: IconProps) => <Icon {...props}><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></Icon>;
const Package = (props: IconProps) => <Icon {...props}><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /><path d="M12 22V12" /><polyline points="3.29 7 12 12 20.71 7" /><path d="m7.5 4.27 9 5.15" /></Icon>;
const TriangleAlert = (props: IconProps) => <Icon {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
const Weight = (props: IconProps) => <Icon {...props}><circle cx="12" cy="5" r="3" /><path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type PullLayer = {
  id: string;
  label: string;
  /** A tag shown next to the name, like "1 of 3". */
  part?: string;
  kind?: "weights" | "tokenizer" | "template" | "other";
  digest?: string;
  /** Total size, in bytes. */
  size: number;
  /** Bytes received so far. */
  done: number;
  /** Overrides what the bytes imply. */
  status?: "pending" | "pulling" | "verifying" | "done";
};

export type PullModel = {
  name: string;
  /** A tag or quantization shown before the size. */
  detail?: string;
  icon?: ReactNode;
};

export type ModelDownloadProps = {
  model: PullModel;
  layers: PullLayer[];
  phase?: "pulling" | "verifying" | "loading" | "ready" | "failed";
  /** Download speed, in bytes per second, shown while pulling. */
  speed?: number;
  /** Seconds left, shown while pulling. */
  eta?: number;
  /** How much is loaded into memory, 0–1, while loading. */
  loaded?: number;
  error?: string;
  /** Shows a Run button once the model is ready. */
  onRun?: () => void;
  /** Shows a Retry button when the pull failed. */
  onRetry?: () => void;
  /** Read to screen readers as the section's name. */
  labels?: Partial<ModelDownloadLabels>;
  className?: string;
};

const PHASE_LABEL: Record<string, string> = {
  pulling: "Pulling",
  verifying: "Verifying",
  loading: "Loading",
  ready: "Ready",
  failed: "Failed",
};

const STEP_INDEX: Record<string, number> = { pulling: 0, verifying: 1, loading: 2, ready: 3, failed: 0 };

const KIND_ICON: Record<string, ReactNode> = {
  weights: <Weight size={14} />,
  tokenizer: <CaseSensitive size={14} />,
  template: <FileText size={14} />,
  other: <Package size={14} />,
};

/** Every text the component writes itself. */
export type ModelDownloadLabels = {
  title: string;
  phase: Record<NonNullable<ModelDownloadProps["phase"]>, string>;
  steps: [string, string, string, string];
  speed: (size: string) => string;
  left: (ms: number) => string;
  checking: string;
  inMemory: (percent: number) => string;
  ready: string;
  run: string;
  retry: string;
};

const LABELS: ModelDownloadLabels = {
  title: "Model pull",
  phase: PHASE_LABEL,
  steps: ["Pull", "Verify", "Load", "Ready"],
  speed: (size) => `${size}/s`,
  left: fmtEta,
  checking: "Checking digests…",
  inMemory: (percent) => `${percent}% in memory`,
  ready: "Ready to use",
  run: "Run",
  retry: "Retry",
};

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function fmtBytes(n: number): string {
  if (!Number.isFinite(n)) return "–";
  const [size, unit] = n >= 999.5e6 ? [n / 1e9, "GB"] : n >= 999.5e3 ? [n / 1e6, "MB"] : n >= 999.5 ? [n / 1e3, "kB"] : [n, "B"];
  return `${size.toFixed(size >= 9.95 || unit === "kB" || unit === "B" ? 0 : 1)} ${unit}`;
}

function fmtEta(ms: number): string {
  if (!Number.isFinite(ms)) return "–";
  const left = Math.max(0, Math.round(ms / 1000));
  if (left < 60) return `${left}s left`;
  if (left < 3600) return `${Math.floor(left / 60)}m ${left % 60}s left`;
  return `${Math.floor(left / 3600)}h ${Math.floor((left % 3600) / 60)}m left`;
}

function layerStatus(layer: PullLayer, phase: string): "pending" | "pulling" | "verifying" | "done" {
  if (layer.status) return layer.status;
  if (layer.size > 0 && layer.done >= layer.size) return phase === "verifying" ? "verifying" : "done";
  return layer.done > 0 ? "pulling" : "pending";
}

export function ModelDownload({
  model,
  layers,
  phase = "pulling",
  speed,
  eta,
  loaded,
  error = "Download stopped",
  onRun,
  onRetry,
  labels,
  className,
}: ModelDownloadProps) {
  const words = { ...LABELS, ...labels };
  const [retrying, setRetrying] = useState(false);
  const received = layers.length > 0 && layers.every((l) => l.done >= l.size);
  const stepIndex = phase === "failed" && received ? 1 : STEP_INDEX[phase];
  const totalSize = layers.reduce((a, l) => a + l.size, 0);

  const retry = () => {
    setRetrying(true);
    onRetry?.();
    window.setTimeout(() => setRetrying(false), 400);
  };

  return (
    <section className={cn("ui-mpu", className)} aria-label={words.title}>
      <style href="ui-mpu" precedence="default">
        {MPU_CSS}
      </style>

      <header className="ui-mpu__head">
        <span className="ui-mpu__icon" aria-hidden>
          {model.icon ?? <Brain size={20} />}
        </span>
        <div className="ui-mpu__head-main">
          <span className="ui-mpu__name" title={model.name}>
            {model.name}
          </span>
          {model.detail || totalSize > 0 ? (
            <span className="ui-mpu__sub">
              {model.detail ? <span className="ui-mpu__detail">{model.detail}</span> : null}
              {totalSize > 0 ? <span>{fmtBytes(totalSize)}</span> : null}
            </span>
          ) : null}
        </div>
        <span className={cn("ui-mpu__badge", `ui-mpu__badge--${phase}`)} aria-live="polite">
          {words.phase[phase]}
        </span>
      </header>

      <ol className="ui-mpu__steps">
        {words.steps.map((s, i) => (
          <li
            key={s}
            className={cn(
              "ui-mpu__step",
              (i < stepIndex || phase === "ready") && "ui-mpu__step--done",
              i === stepIndex && phase !== "failed" && phase !== "ready" && "ui-mpu__step--now",
              i === stepIndex && phase === "failed" && "ui-mpu__step--failed",
            )}
            aria-current={i === stepIndex ? "step" : undefined}
          >
            <span className="ui-mpu__step-dot" aria-hidden />
            <span className="ui-mpu__step-name">{s}</span>
          </li>
        ))}
      </ol>

      <ul className="ui-mpu__layers">
        {layers.map((layer) => {
          const status = layerStatus(layer, phase);
          const pct = layer.size > 0 ? clamp01(layer.done / layer.size) * 100 : 0;
          const checked = status === "done";
          return (
            <li key={layer.id} className={cn("ui-mpu__layer", `ui-mpu__layer--${status}`)}>
              <span className="ui-mpu__layer-icon" aria-hidden>
                {KIND_ICON[layer.kind ?? "other"] ?? KIND_ICON.other}
              </span>
              <div className="ui-mpu__layer-main">
                <div className="ui-mpu__layer-top">
                  <span className="ui-mpu__layer-name" title={layer.label}>
                    {layer.label}
                    {layer.part ? <span className="ui-mpu__layer-part">{layer.part}</span> : null}
                    {layer.digest ? <code className="ui-mpu__layer-digest">{layer.digest}</code> : null}
                  </span>
                  <span className="ui-mpu__layer-size">
                    {fmtBytes(Math.min(layer.done, layer.size))} / {fmtBytes(layer.size)}
                  </span>
                </div>
                <div className="ui-mpu__bar" role="progressbar" aria-label={layer.label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                  <span className="ui-mpu__bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <span className="ui-mpu__layer-mark" aria-hidden>
                {checked ? <Check size={13} /> : status === "pulling" ? <ArrowDown size={13} /> : null}
              </span>
            </li>
          );
        })}
      </ul>

      <footer className="ui-mpu__foot">
        {phase === "pulling" ? (
          <span className="ui-mpu__stat">
            {speed !== undefined ? words.speed(fmtBytes(speed)) : null}
            {speed !== undefined && eta !== undefined ? " · " : null}
            {eta !== undefined ? words.left(eta * 1000) : null}
          </span>
        ) : phase === "verifying" ? (
          <span className="ui-mpu__stat">{words.checking}</span>
        ) : phase === "loading" ? (
          <span className="ui-mpu__load">
            <span className="ui-mpu__bar ui-mpu__bar--load" aria-hidden>
              <span className="ui-mpu__bar-fill" style={{ width: `${clamp01(loaded ?? 0) * 100}%` }} />
            </span>
            {words.inMemory(Math.round(clamp01(loaded ?? 0) * 100))}
          </span>
        ) : phase === "failed" ? (
          <span className="ui-mpu__error">
            <TriangleAlert size={13} aria-hidden />
            {error}
          </span>
        ) : (
          <span className="ui-mpu__stat ui-mpu__stat--ready">
            <Check size={13} aria-hidden />
            {words.ready}
          </span>
        )}
        {phase === "ready" && onRun ? (
          <button type="button" className="ui-mpu__btn" onClick={onRun}>
            {words.run}
          </button>
        ) : null}
        {phase === "failed" && onRetry ? (
          <button type="button" className={cn("ui-mpu__btn", retrying && "ui-mpu__btn--retrying")} onClick={retry}>
            {words.retry}
          </button>
        ) : null}
      </footer>
    </section>
  );
}

const MPU_CSS = `
.ui-mpu, .ui-mpu * { box-sizing: border-box; }
:where(.ui-mpu :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-mpu {
  width: 100%;
  --ui-mpu-surface: var(--jk-surface, #ffffff);
  --ui-mpu-border: var(--jk-line-strong, #e4e4e7);
  --ui-mpu-ink: var(--jk-ink, #18181b);
  --ui-mpu-muted: var(--jk-sub, #71717a);
  --ui-mpu-focus: var(--jk-focus, #2563eb);
  --ui-mpu-primary: var(--jk-primary, #18181b);
  --ui-mpu-on-primary: var(--jk-on-primary, #ffffff);
  --ui-mpu-blue: var(--jk-blue, #2563eb);
  --ui-mpu-blue-tint: var(--jk-p-e0effc, #e0effc);
  --ui-mpu-green: var(--jk-green-text, #15803d);
  --ui-mpu-green-fill: var(--jk-green, #0abe3a);
  --ui-mpu-green-tint: var(--jk-p-e1f6e3, #e1f6e3);
  --ui-mpu-amber: var(--jk-warm-text, #b45309);
  --ui-mpu-amber-tint: var(--jk-warm-tint, #fff3d6);
  --ui-mpu-red: var(--jk-red-text, #c81e1e);
  --ui-mpu-red-fill: var(--jk-red, #f44712);
  --ui-mpu-red-tint: var(--jk-pink-tint, #fde8ee);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-mpu {
  --ui-mpu-surface: var(--jk-surface, #18181b);
  --ui-mpu-border: var(--jk-line-strong, #3f3f46);
  --ui-mpu-ink: var(--jk-ink, #fafafa);
  --ui-mpu-muted: var(--jk-sub, #a1a1aa);
  --ui-mpu-focus: var(--jk-focus, #60a5fa);
  --ui-mpu-primary: var(--jk-primary, #fafafa);
  --ui-mpu-on-primary: var(--jk-on-primary, #18181b);
  --ui-mpu-blue: var(--jk-blue, #60a5fa);
  --ui-mpu-blue-tint: var(--jk-p-e0effc, #28343d);
  --ui-mpu-green: var(--jk-green-text, #4ade80);
  --ui-mpu-green-fill: var(--jk-green, #0abe3a);
  --ui-mpu-green-tint: var(--jk-p-e1f6e3, #243426);
  --ui-mpu-amber: var(--jk-warm-text, #fbbf24);
  --ui-mpu-amber-tint: var(--jk-warm-tint, #332a12);
  --ui-mpu-red: var(--jk-red-text, #f87171);
  --ui-mpu-red-fill: var(--jk-red, #f44712);
  --ui-mpu-red-tint: var(--jk-pink-tint, #3b2c30);
}
.ui-mpu {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 12px 12px;
  border: 1px solid var(--ui-mpu-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-mpu-surface);
  color: var(--ui-mpu-ink);
  font-family: var(--jk-font, ui-sans-serif, system-ui, sans-serif);
  font-size: var(--jk-text-small, 12.5px);
}

.ui-mpu__head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ui-mpu__icon {
  display: inline-flex;
  color: var(--ui-mpu-muted);
}

.ui-mpu__head-main {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.ui-mpu__name {
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap; font-size: var(--jk-text-ui, 13.5px); }

.ui-mpu__sub {
  display: flex;
  align-items: baseline;
  gap: 5px;
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mpu__detail {
  padding: 0 5px;
  border: 1px solid var(--ui-mpu-border);
  border-radius: var(--jk-radius-pill, 999px);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mpu__badge {
  flex-shrink: 0;
  padding: 2px 7px;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-mpu-muted) 12%, transparent);
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
}

.ui-mpu__badge--pulling {
  background: var(--ui-mpu-blue-tint);
  color: var(--ui-mpu-blue);
}

.ui-mpu__badge--verifying {
  background: var(--ui-mpu-amber-tint);
  color: var(--ui-mpu-amber);
}

.ui-mpu__badge--loading {
  background: var(--ui-mpu-blue-tint);
  color: var(--ui-mpu-blue);
}

.ui-mpu__badge--ready {
  background: var(--ui-mpu-green-tint);
  color: var(--ui-mpu-green);
}

.ui-mpu__badge--failed {
  background: var(--ui-mpu-red-tint);
  color: var(--ui-mpu-red);
}

.ui-mpu__steps {
  display: flex;
  gap: 4px;
  margin: 0;
  padding: 0 0;
  list-style: none;
}

.ui-mpu__step {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mpu__step-dot {
  width: 7px;
  height: 7px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
}

.ui-mpu__step--done {
  color: var(--ui-mpu-green);
}

.ui-mpu__step--done .ui-mpu__step-dot {
  background: var(--ui-mpu-green-fill);
  border-color: var(--ui-mpu-green-fill);
}

.ui-mpu__step--now,
.ui-mpu__step--failed {
  color: var(--ui-mpu-ink);
  font-weight: 600;
}

.ui-mpu__step--now .ui-mpu__step-dot {
  border-color: var(--ui-mpu-blue);
  background: var(--ui-mpu-blue);
}

.ui-mpu__step--failed {
  color: var(--ui-mpu-red);
}

.ui-mpu__step--failed .ui-mpu__step-dot {
  border-color: var(--ui-mpu-red-fill);
  background: var(--ui-mpu-red-fill);
}

.ui-mpu__layers {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0 0;
  list-style: none;
}

.ui-mpu__layer {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ui-mpu__layer-icon {
  display: inline-flex;
  color: var(--ui-mpu-muted);
}

.ui-mpu__layer-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.ui-mpu__layer-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.ui-mpu__layer-name {
  display: flex;
  align-items: baseline;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-mpu__layer-part {
  flex-shrink: 0;
  padding: 0 5px;
  border: 1px solid var(--ui-mpu-border);
  border-radius: var(--jk-radius-pill, 999px);
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mpu__layer-digest {
  overflow: hidden;
  color: var(--ui-mpu-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", var(--jk-font, sans-serif), monospace;
  font-size: var(--jk-text-caption, 11px);
  text-overflow: ellipsis;
}

.ui-mpu__layer-size {
  flex-shrink: 0;
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
  font-variant-numeric: tabular-nums;
}

.ui-mpu__bar {
  height: 4px;
  overflow: hidden;
  border-radius: var(--jk-radius-pill, 999px);
  background: color-mix(in srgb, var(--ui-mpu-ink) 9%, transparent);
}

.ui-mpu__bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ui-mpu-blue);
  transition: width 300ms ease;
}

.ui-mpu__layer--done .ui-mpu__bar-fill {
  background: var(--ui-mpu-green-fill);
}

.ui-mpu__layer--pending .ui-mpu__bar-fill,
.ui-mpu__layer--pulling .ui-mpu__bar-fill {
  background: var(--ui-mpu-blue);
}

.ui-mpu__layer--pulling .ui-mpu__bar-fill {
  background-image: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ui-mpu-blue) 70%, transparent),
    var(--ui-mpu-blue)
  );
}

.ui-mpu__layer-mark {
  width: 14px;
  flex-shrink: 0;
  display: inline-flex;
  color: var(--ui-mpu-green);
}

.ui-mpu__layer--pulling .ui-mpu__layer-mark {
  color: var(--ui-mpu-blue);
}

.ui-mpu__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
  padding-top: 10px;
  border-top: 1px solid var(--ui-mpu-border);
}

.ui-mpu__stat {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
  font-variant-numeric: tabular-nums;
}

.ui-mpu__stat--ready {
  color: var(--ui-mpu-green);
  font-weight: 500;
}

.ui-mpu__load {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  color: var(--ui-mpu-muted);
  font-size: var(--jk-text-caption, 11px);
  font-variant-numeric: tabular-nums;
}

.ui-mpu__bar--load {
  width: 90px;
  flex-shrink: 0;
}

.ui-mpu__error {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 1;
  min-width: 0;
  color: var(--ui-mpu-red);
  font-size: var(--jk-text-caption, 11px);
}

.ui-mpu .ui-mpu__btn {
  flex-shrink: 0;
  min-height: 24px; padding: 0 12px;
  border: 0;
  border-radius: var(--jk-radius-xs, 6px);
  background: var(--ui-mpu-primary);
  color: var(--ui-mpu-on-primary);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  font-weight: 600;
  cursor: pointer;
  transition: opacity 150ms ease;
}

.ui-mpu .ui-mpu__btn:hover {
  opacity: 0.88;
}

.ui-mpu .ui-mpu__btn:focus-visible {
  outline: 2px solid var(--ui-mpu-focus);
  outline-offset: 2px;
}

.ui-mpu .ui-mpu__btn--retrying {
  animation: ui-mpu-pulse 400ms ease;
}

@keyframes ui-mpu-pulse {
  50% {
    opacity: 0.5;
  }
}

@media (max-width: 600px) {
  .ui-mpu__layer-digest {
    display: none;
  }
}

@media (max-width: 460px) {
  .ui-mpu__layer-top {
    flex-direction: column;
    align-items: flex-start;
    gap: 1px;
  }
}

@media (max-width: 380px) {
  .ui-mpu__step:not([aria-current="step"]) .ui-mpu__step-name {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-mpu__bar-fill {
    transition: none;
  }

  .ui-mpu .ui-mpu__btn--retrying {
    animation: none;
  }
}
`;
