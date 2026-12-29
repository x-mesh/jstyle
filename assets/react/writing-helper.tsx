"use client";

/**
 * WritingHelper — an AI chat card with suggestions, answers that write
 * themselves out and voice typing. Part of AgentComponent: one file, no dependencies.
 */
import { useEffect, useRef, useState, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const Icon = ({ size, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const ArrowUp = (props: IconProps) => <Icon {...props}><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></Icon>;
const Feather = (props: IconProps) => <Icon {...props}><path d="M14.086 18.412A2 2 0 0 1 12.67 19H5v-7.672a2 2 0 0 1 .586-1.414L11.75 3.75a6 6 0 1 1 8.49 8.49z" /><path d="M16 8 2 22" /><path d="M17.488 15H9" /></Icon>;
const Mic = (props: IconProps) => <Icon {...props}><path d="M12 19v3" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><rect x="9" y="2" width="6" height="13" rx="3" /></Icon>;
const Square = (props: IconProps) => <Icon {...props}><rect width="18" height="18" x="3" y="3" rx="2" /></Icon>;
const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export type WritingHelperProps = {
  /** Answers a message. When it rejects, the message stays and can be sent again. */
  respond: (message: string) => Promise<string>;
  /** Assistant name on top. */
  name?: string;
  /** Line under the name. */
  tagline?: string;
  /** Big line on the welcome screen. */
  greeting?: string;
  /** Chips that send themselves as a message. */
  suggestions?: string[];
  /** Placeholder of the prompt field. */
  placeholder?: string;
  /** The language voice typing listens for, e.g. "ko-KR" — defaults to the page's. The button shows only in browsers that can listen. */
  lang?: string;
  labels?: Partial<WritingHelperLabels>;
  className?: string;
};

/** Every text the component writes itself. */
export type WritingHelperLabels = {
  name: string;
  tagline: string;
  greeting: string;
  placeholder: string;
  listening: string;
  dictate: string;
  stop: string;
  send: string;
  thinking: string;
  failed: string;
  retry: string;
};

const LABELS: WritingHelperLabels = {
  name: "Writing assistant",
  tagline: "Your writing companion",
  greeting: "What should we write?",
  placeholder: "Ask anything…",
  listening: "Listening…",
  dictate: "Type by voice",
  stop: "Stop listening",
  send: "Send message",
  thinking: "Thinking",
  failed: "The answer didn't arrive.",
  retry: "Try again",
};

type Message = { id: number; role: "user" | "assistant"; text: string };

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const recognizer = () => {
  if (typeof window === "undefined") return undefined;
  const scope = window as unknown as SpeechWindow;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

const WA_CSS = `
.ui-wa, .ui-wa * { box-sizing: border-box; }
:where(.ui-wa :is(button, input, textarea, select)) { margin: 0; border: 0; padding: 0 0; background: none; color: inherit; font: inherit; }
/* Buttons and fields repeat the root class: kit.css loads later and its .jk :where(button) reset would win a tie. */
.ui-wa {
  width: 100%;
  --ui-wa-surface: var(--jk-surface, #ffffff);
  --ui-wa-border: var(--jk-line-strong, #e4e4e7);
  --ui-wa-ink: var(--jk-ink, #18181b);
  --ui-wa-muted: var(--jk-sub, #71717a);
  --ui-wa-focus: var(--jk-focus, #2563eb);
  --ui-wa-red: var(--jk-red-text, #c81e1e);
  --ui-wa-primary: var(--jk-primary, #18181b);
  --ui-wa-on-primary: var(--jk-on-primary, #ffffff);
  --ui-wa-red-fill: var(--jk-red, #f44712);
}
:where(.dark, [data-theme="dark"], [data-jk-scheme="dark"]) .ui-wa {
  --ui-wa-surface: var(--jk-surface, #18181b);
  --ui-wa-border: var(--jk-line-strong, #3f3f46);
  --ui-wa-ink: var(--jk-ink, #fafafa);
  --ui-wa-muted: var(--jk-sub, #a1a1aa);
  --ui-wa-focus: var(--jk-focus, #60a5fa);
  --ui-wa-red: var(--jk-red-text, #f87171);
  --ui-wa-primary: var(--jk-primary, #fafafa);
  --ui-wa-on-primary: var(--jk-on-primary, #18181b);
  --ui-wa-red-fill: var(--jk-red, #f44712);
}
.ui-wa {
  max-width: 420px;
  color: var(--ui-wa-ink);
}

.ui-wa__card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--ui-wa-border);
  border-radius: var(--jk-radius-l, 12px);
  background: var(--ui-wa-surface);
  overflow: hidden;
}

.ui-wa__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px 8px;
  border-bottom: 1px solid var(--ui-wa-border);
}

.ui-wa__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: var(--jk-radius-s, 8px);
  background: color-mix(in srgb, var(--ui-wa-ink) 8%, var(--ui-wa-surface));
  color: var(--ui-wa-ink);
  flex-shrink: 0;
}

.ui-wa__head-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.ui-wa__name {
  font-size: var(--jk-text-ui, 13.5px);
  font-weight: 700;
  letter-spacing: -0.01em;
}

.ui-wa__tagline {
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-wa-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui-wa__feed {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 220px;
  max-height: 320px;
  overflow-y: auto;
  padding: 10px 12px;
  scrollbar-width: thin;
}

.ui-wa__welcome {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  padding: 6px 4px;
}

.ui-wa__greeting {
  margin: 0;
  font-size: var(--jk-text-body, 15px);
  font-weight: 640;
  letter-spacing: -0.015em;
}

.ui-wa__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ui-wa .ui-wa__chip {
  border: 1px solid var(--ui-wa-border);
  border-radius: var(--jk-radius-pill, 999px);
  background: var(--ui-wa-surface);
  color: var(--ui-wa-ink);
  font: inherit;
  font-size: var(--jk-text-caption, 11px);
  padding: 4px 10px;
  cursor: pointer;
  transition: border-color 140ms ease, background 140ms ease;
}

.ui-wa .ui-wa__chip:hover {
  border-color: var(--ui-wa-primary);
  background: color-mix(in srgb, var(--ui-wa-primary) 7%, var(--ui-wa-surface));
}

.ui-wa__msg {
  display: flex;
  gap: 6px;
  align-items: flex-start;
  max-width: 92%;
}

.ui-wa__msg--user {
  align-self: flex-end;
  max-width: 82%;
}

.ui-wa__msg--assistant {
  align-self: flex-start;
}

.ui-wa__msg-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--jk-radius-xs, 6px);
  background: color-mix(in srgb, var(--ui-wa-ink) 8%, var(--ui-wa-surface));
  color: var(--ui-wa-ink);
  flex-shrink: 0;
  margin-top: 2px;
}

.ui-wa__msg-text {
  margin: 0;
  border-radius: var(--jk-radius-l, 12px);
  padding: 6px 10px;
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ui-wa__msg--user .ui-wa__msg-text {
  background: var(--ui-wa-ink);
  color: var(--ui-wa-surface);
  border-bottom-right-radius: 4px;
}

.ui-wa__msg--assistant .ui-wa__msg-text {
  border: 1px solid var(--ui-wa-border);
  background: color-mix(in srgb, var(--ui-wa-muted) 6%, var(--ui-wa-surface));
  border-bottom-left-radius: 4px;
}

.ui-wa__caret {
  display: inline-block;
  width: 7px;
  height: 13px;
  margin-left: 2px;
  border-radius: 1.5px;
  background: currentColor;
  vertical-align: text-bottom;
  animation: ui-wa-caret 900ms steps(1) infinite;
}

@keyframes ui-wa-caret {
  50% { opacity: 0; }
}

.ui-wa__dots {
  display: inline-flex;
  gap: 4px;
  padding: 7px 10px;
  border: 1px solid var(--ui-wa-border);
  border-radius: var(--jk-radius-l, 12px);
  border-bottom-left-radius: 4px;
  background: color-mix(in srgb, var(--ui-wa-muted) 6%, var(--ui-wa-surface));
}

.ui-wa__dots span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ui-wa-muted);
  animation: ui-wa-dot 1.1s ease-in-out infinite;
}

.ui-wa__dots span:nth-child(2) { animation-delay: 0.15s; }
.ui-wa__dots span:nth-child(3) { animation-delay: 0.3s; }

@keyframes ui-wa-dot {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.55; }
  30% { transform: translateY(-3px); opacity: 1; }
}

.ui-wa__composer {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  padding: 7px 10px 8px;
  border-top: 1px solid var(--ui-wa-border);
}

.ui-wa .ui-wa__input {
  flex: 1;
  min-width: 0;
  resize: none;
  border: 1px solid var(--ui-wa-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-wa-surface);
  color: inherit;
  font: inherit;
  font-size: var(--jk-text-small, 12.5px);
  line-height: 1.5;
  padding: 6px 8px;
  max-height: 96px;
  field-sizing: content;
}

.ui-wa .ui-wa__input:focus-visible {
  outline: 2px solid var(--ui-wa-focus);
  outline-offset: 1px;
}

.ui-wa .ui-wa__input::placeholder {
  color: var(--ui-wa-muted);
}

.ui-wa .ui-wa__mic,
.ui-wa .ui-wa__send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--ui-wa-border);
  border-radius: var(--jk-radius, 10px);
  background: var(--ui-wa-surface);
  color: var(--ui-wa-muted);
  cursor: pointer;
  flex-shrink: 0;
  transition: color 140ms ease, border-color 140ms ease, background 140ms ease;
}

.ui-wa .ui-wa__mic:hover,
.ui-wa .ui-wa__send:hover:not(:disabled) {
  color: var(--ui-wa-ink);
  border-color: var(--ui-wa-primary);
}

.ui-wa .ui-wa__mic--on {
  color: var(--ui-wa-red);
  border-color: var(--ui-wa-red-fill);
  animation: ui-wa-mic 1.4s ease-in-out infinite;
}

@keyframes ui-wa-mic {
  0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ui-wa-red-fill) 28%, transparent); }
  50% { box-shadow: 0 0 0 4px transparent; }
}

.ui-wa .ui-wa__send {
  background: var(--ui-wa-ink);
  border-color: var(--ui-wa-ink);
  color: var(--ui-wa-surface);
}

.ui-wa .ui-wa__send:hover:not(:disabled) {
  color: var(--ui-wa-surface);
  opacity: 0.88;
}

.ui-wa .ui-wa__send:disabled {
  opacity: 0.45;
  cursor: default;
}

.ui-wa .ui-wa__mic:focus-visible,
.ui-wa .ui-wa__send:focus-visible,
.ui-wa .ui-wa__chip:focus-visible {
  outline: 2px solid var(--ui-wa-focus);
  outline-offset: 1px;
}

.ui-wa__error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: var(--jk-text-caption, 11px);
  color: var(--ui-wa-red);
}

@media (prefers-reduced-motion: reduce) {
  .ui-wa__caret,
  .ui-wa__dots span,
  .ui-wa .ui-wa__mic--on {
    animation: none;
  }
}
`;

export function WritingHelper({
  respond,
  name,
  tagline,
  greeting,
  suggestions = [],
  placeholder,
  lang,
  labels,
  className,
}: WritingHelperProps) {
  const words = { ...LABELS, ...labels };
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [state, setState] = useState<"idle" | "thinking" | "failed">("idle");
  const [shown, setShown] = useState(0);
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  const last = messages.at(-1);
  const writing = last?.role === "assistant" && shown < last.text.length;
  const busy = state === "thinking" || writing;

  useEffect(() => {
    alive.current = true;
    setCanListen(recognizer() !== undefined);
    return () => {
      alive.current = false;
      recognition.current?.stop();
    };
  }, []);
  useEffect(() => {
    if (!writing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShown((n) => (still ? last.text.length : n + Math.max(2, Math.ceil(last.text.length / 90)))), still ? 0 : 36);
    return () => window.clearTimeout(timer);
  }, [writing, shown, last]);
  useEffect(() => {
    const feed = feedRef.current;
    if (feed) feed.scrollTop = feed.scrollHeight;
  }, [messages, shown, state]);

  const ask = async (message: string) => {
    setState("thinking");
    try {
      const answer = await respond(message);
      if (!alive.current) return;
      setShown(0);
      setMessages((now) => [...now, { id: now.length, role: "assistant", text: answer }]);
      setState("idle");
    } catch {
      if (alive.current) setState("failed");
    }
  };
  const send = (raw: string, typed = false) => {
    const message = raw.trim();
    if (!message || busy) return;
    if (typed) {
      recognition.current?.stop();
      recognition.current = null;
      setListening(false);
      setInput("");
    }
    setMessages((now) => [...now, { id: now.length, role: "user", text: message }]);
    void ask(message);
  };

  const listen = () => {
    if (recognition.current) return recognition.current.stop();
    const Recognizer = recognizer();
    if (!Recognizer) return;
    const heard = new Recognizer();
    const before = input.trim();
    heard.lang = lang ?? (document.documentElement.lang || navigator.language);
    heard.continuous = true;
    heard.interimResults = true;
    heard.onresult = (event) => {
      if (recognition.current !== heard) return;
      const said = Array.from(event.results, (result) => result[0]?.transcript.trim() ?? "");
      setInput([before, ...said].filter(Boolean).join(" "));
    };
    heard.onend = () => {
      if (recognition.current !== heard) return;
      recognition.current = null;
      setListening(false);
    };
    recognition.current = heard;
    setListening(true);
    heard.start();
  };

  return (
    <div className={cn("ui-wa", className)}>
      <style href="ui-wa" precedence="default">{WA_CSS}</style>
      <div className="ui-wa__card">
        <header className="ui-wa__head">
          <span className="ui-wa__logo" aria-hidden="true">
            <Feather size={15} />
          </span>
          <div className="ui-wa__head-text">
            <span className="ui-wa__name">{name ?? words.name}</span>
            <span className="ui-wa__tagline">{tagline ?? words.tagline}</span>
          </div>
        </header>
        <div ref={feedRef} className="ui-wa__feed" role="log" aria-label={name ?? words.name} aria-busy={busy} tabIndex={0}>
          {messages.length === 0 ? (
            <div className="ui-wa__welcome">
              <p className="ui-wa__greeting">{greeting ?? words.greeting}</p>
              <div className="ui-wa__chips">
                {suggestions.map((chip) => (
                  <button key={chip} type="button" className="ui-wa__chip" onClick={() => send(chip)}>
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {messages.map((message) => {
            const typing = writing && message === last;
            return (
              <div key={message.id} className={cn("ui-wa__msg", `ui-wa__msg--${message.role}`)}>
                {message.role === "assistant" ? (
                  <span className="ui-wa__msg-icon" aria-hidden="true">
                    <Feather size={12} />
                  </span>
                ) : null}
                <p className="ui-wa__msg-text">
                  {typing ? message.text.slice(0, shown) : message.text}
                  {typing ? <span className="ui-wa__caret" aria-hidden="true" /> : null}
                </p>
              </div>
            );
          })}
          {state === "thinking" ? (
            <div className="ui-wa__msg ui-wa__msg--assistant">
              <span className="ui-wa__msg-icon" aria-hidden="true">
                <Feather size={12} />
              </span>
              <span className="ui-wa__dots" role="img" aria-label={words.thinking}>
                <span /><span /><span />
              </span>
            </div>
          ) : null}
          {state === "failed" ? (
            <div className="ui-wa__error" role="alert">
              {words.failed}
              <button type="button" className="ui-wa__chip" onClick={() => void ask(messages.findLast((one) => one.role === "user")?.text ?? "")}>
                {words.retry}
              </button>
            </div>
          ) : null}
        </div>
        <div className="ui-wa__composer">
          <textarea
            className="ui-wa__input"
            rows={1}
            aria-label={placeholder ?? words.placeholder}
            placeholder={listening ? words.listening : (placeholder ?? words.placeholder)}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send(input, true);
              }
            }}
          />
          {canListen ? (
            <button type="button" className={cn("ui-wa__mic", listening && "ui-wa__mic--on")} aria-label={listening ? words.stop : words.dictate} aria-pressed={listening} onClick={listen}>
              {listening ? <Square size={12} /> : <Mic size={14} />}
            </button>
          ) : null}
          <button type="button" className="ui-wa__send" aria-label={words.send} disabled={!input.trim() || busy} onClick={() => send(input, true)}>
            <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
