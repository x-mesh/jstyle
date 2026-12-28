import { useEffect, useState, type ReactNode } from "react";
import { TraceWaterfall, type TraceLabels, type TraceSpan } from "../../react/trace-waterfall";

const labels: Partial<TraceLabels> = {
  time: (ms) => (ms < 10_000 ? `${(ms / 1000).toFixed(1)}초` : `${Math.floor(ms / 1000)}초`),
  title: "실행 추적", live: "실행 중", span: "구간", duration: "걸린 시간", cost: "비용", tokens: "토큰", llmCalls: "모델 호출", toolCalls: "도구 호출", errors: "오류", slowest: "최장",
  close: "상세 닫기", toggle: (name) => `${name}의 하위 구간`, kind: "종류", status: "상태", start: "시작", tokensIn: "입력 토큰", tokensOut: "출력 토큰", input: "입력", output: "출력", error: "오류",
  kinds: { agent: "에이전트", subagent: "하위 에이전트", llm: "모델", tool: "도구" }, statuses: { running: "실행 중", done: "완료", failed: "실패" },
};

const traceIcons: Record<string, ReactNode> = {
  burst: <svg viewBox="0 0 24 24" fill="none" stroke="#d97757" strokeWidth="2.6" strokeLinecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" /></svg>,
  hex: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="m12 2.5 8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5zM12 12l8.2-4.75M12 12v9.5M12 12 3.8 7.25" /></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M15.3 15.3 20 20" /></svg>,
  db: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4.5 6c0-4 15-4 15 0s-15 4-15 0v12c0 4 15 4 15 0V6M4.5 12c0 4 15 4 15 0" /></svg>,
  web: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" /></svg>,
  code: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6" /></svg>,
};

const traceScript = [
  { id: "root", parent: "", name: "총괄", kind: "agent", start: 0, end: 44000, detail: "Opus 5.6", icon: "burst" },
  { id: "plan", parent: "root", name: "출시 계획", kind: "llm", start: 900, end: 7800, cost: 0.12, tokens: 21000, detail: "Opus 5.6", icon: "burst" },
  { id: "research", parent: "root", name: "조사 담당", kind: "subagent", start: 8000, end: 31000, detail: "Sonnet 5.6", icon: "burst" },
  { id: "s1", parent: "research", name: "경쟁사 가격 검색", kind: "tool", start: 9000, end: 14400, cost: 0.005, detail: "웹", icon: "search" },
  { id: "s2", parent: "research", name: "할인 안내 검색", kind: "tool", start: 9300, end: 16500, cost: 0.005, detail: "웹", icon: "search" },
  { id: "db", parent: "research", name: "요금제 사용량 조회", kind: "tool", start: 9700, end: 13200, detail: "자료실", icon: "db" },
  { id: "rev", parent: "research", name: "이용 후기 읽기", kind: "tool", start: 14800, end: 27600, cost: 0.02, detail: "120쪽", icon: "web" },
  { id: "sum", parent: "research", name: "조사 내용 요약", kind: "llm", start: 27800, end: 30800, cost: 0.01, tokens: 9000, detail: "Sonnet 5.6" },
  { id: "writer", parent: "root", name: "글쓰기 담당", kind: "subagent", start: 11400, end: 37000, detail: "Sonnet 5.6", icon: "burst" },
  { id: "voice", parent: "writer", name: "말투 안내 읽기", kind: "tool", start: 12000, end: 15600, detail: "문서함" },
  { id: "frames", parent: "writer", name: "가격 화면 시안 읽기", kind: "tool", start: 12300, end: 17400, detail: "디자인 도구" },
  { id: "copy", parent: "writer", name: "요금제 문구 작성", kind: "llm", start: 18000, end: 36600, cost: 0.09, tokens: 26000, detail: "Sonnet 5.6" },
  { id: "coder", parent: "root", name: "개발 담당", kind: "subagent", start: 15600, end: 43500, detail: "Opus 5.6", icon: "hex" },
  { id: "branch", parent: "coder", name: "작업 브랜치 만들기", kind: "tool", start: 16200, end: 18300, detail: "저장소", icon: "code" },
  { id: "page", parent: "coder", name: "가격 페이지 작성", kind: "llm", start: 18600, end: 43000, cost: 0.2, tokens: 48000, detail: "Opus 5.6" },
] satisfies { id: string; parent: string; name: string; kind: TraceSpan["kind"]; start: number; end: number; cost?: number; tokens?: number; detail: string; icon?: string }[];

function traceAt(now: number, parent = ""): TraceSpan[] {
  return traceScript.filter((step) => step.parent === parent && step.start <= now).map(({ id, name, kind, start, end, cost, tokens, detail, icon }) => {
    const part = Math.min(1, (now - start) / (end - start));
    return {
      id, name, kind, start, detail,
      icon: icon ? traceIcons[icon] : undefined,
      status: now < end ? "running" : "done",
      end: now < end ? undefined : end,
      cost: cost && cost * part,
      tokensOut: tokens && Math.round(tokens * part),
      children: traceAt(now, id),
    };
  });
}

function useTraceClock() {
  const [now, setNow] = useState(12_000);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((t) => (t < 52_000 ? t + 160 : 9000)), 100);
    return () => clearInterval(timer);
  }, []);
  return Math.min(now, 44_000);
}

export default function Demo() {
  const now = useTraceClock();
  return (
    <div style={{ width: "100%", minHeight: 660 }}>
      <TraceWaterfall root={{ ...traceAt(now)[0], input: "금요일까지 새 가격 페이지 출시" }} now={now} labels={labels} />
    </div>
  );
}
