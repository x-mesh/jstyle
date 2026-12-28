import { useEffect, useState } from "react";
import { AgentGraph, type AgentGraphLabels, type GraphCall, type GraphNode } from "../../react/agent-graph";

const labels: Partial<AgentGraphLabels> = {
  time: (ms) => `${(ms / 1000).toFixed(1)}초`,
  title: "에이전트 연결도",
  agents: (n) => `에이전트 ${n}`,
  tools: (n) => `도구 ${n}`,
  perMinute: (n) => `분당 호출 ${n}`,
  needYou: (n) => `확인 필요 ${n}건`,
  failed: (n) => `실패 ${n}건`,
  oneFailed: (name) => `${name} 실패`,
  legend: { call: "호출", answer: "응답", ask: "확인 필요", failed: "실패" },
  states: { idle: "대기", working: "작업 중", waiting: "확인 필요", error: "실패", done: "완료" },
  lead: "총괄 에이전트", agent: "에이전트", tool: "도구", you: "사용자", status: "상태", model: "모델", source: "출처", cost: "비용", calls: "호출", close: "카드 닫기",
};
const graphIcons = {
  burst: <svg viewBox="0 0 24 24" fill="none" stroke="#d97757" strokeWidth="2.4" strokeLinecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" /></svg>,
  hex: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="m12 2.5 8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5zM12 12l8.2-4.75M12 12v9.5M12 12 3.8 7.25" /></svg>,
  spark: <svg viewBox="0 0 24 24" fill="#3b82f6"><path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10" /></svg>,
  chat: <svg viewBox="0 0 24 24" fill="#8b5cf6"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2" /></svg>,
  note: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="3.5" y="2.5" width="17" height="19" rx="2.5" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="#38a3f1" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" /></svg>,
  code: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6" /></svg>,
  data: <svg viewBox="0 0 24 24" fill="none" stroke="#14b8a6" strokeWidth="2.2"><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>,
  crm: <svg viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2.2"><circle cx="9" cy="8" r="4.5" /><path d="M1.5 21c.5-4.5 3.5-7 7.5-7s7 2.5 7.5 7M16 4.2a4.5 4.5 0 0 1 0 7.6M19 14.6c2 1.1 3.2 3.3 3.5 6.4" /></svg>,
};

const graphNodes: GraphNode[] = [
  { id: "you", name: "나", kind: "user" },
  { id: "lead", name: "총괄", kind: "agent", icon: graphIcons.burst, detail: "Opus", cost: 0.12, lead: true },
  { id: "writer", name: "작성", kind: "agent", icon: graphIcons.burst, detail: "Sonnet", cost: 0.05 },
  { id: "research", name: "조사", kind: "agent", icon: graphIcons.burst, detail: "Sonnet", cost: 0.06 },
  { id: "coder", name: "구현", kind: "agent", icon: graphIcons.hex, detail: "GPT", cost: 0.07 },
  { id: "analyst", name: "분석", kind: "agent", icon: graphIcons.spark, detail: "Gemini", cost: 0.03 },
  { id: "chat", name: "팀 대화", kind: "tool", icon: graphIcons.chat },
  { id: "notes", name: "문서함", kind: "tool", icon: graphIcons.note },
  { id: "search", name: "웹 검색", kind: "tool", icon: graphIcons.search },
  { id: "repo", name: "저장소", kind: "tool", icon: graphIcons.code },
  { id: "data", name: "데이터베이스", kind: "tool", icon: graphIcons.data },
  { id: "crm", name: "고객 관리", kind: "tool", icon: graphIcons.crm },
];

/** One call after another. */
const graphScript = [
  ["you", "lead", "출시 준비 요청"],
  ["lead", "research", "요금 비교"],
  ["research", "search", "요금 페이지 검색"],
  ["lead", "writer", "공지 초안"],
  ["writer", "notes", "문체 안내 읽기"],
  ["lead", "analyst", "수치 확인"],
  ["analyst", "data", "가입자 조회"],
  ["research", "notes", "조사 결과 저장"],
  ["lead", "coder", "배너 수정"],
  ["coder", "repo", "변경 올리기"],
  ["analyst", "crm", "고객 목록 조회"],
  ["writer", "chat", "초안 공유"],
  ["lead", "you", "공지를 올려도 될까요?"],
  ["lead", "chat", "팀에 알리기"],
] as const;
const GRAPH_STEP = 750;

function useTraffic() {
  const [start] = useState(() => Date.now());
  const [step, setStep] = useState<number>(graphScript.length);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setStep((n) => n + 1), GRAPH_STEP);
    return () => clearInterval(timer);
  }, []);
  const first = Math.max(0, step - 80);
  const calls = Array.from({ length: step - first }, (_, i): GraphCall => {
    const n = first + i;
    const [from, to, label] = graphScript[n % graphScript.length];
    const pending = step - n <= 2;
    return { id: String(n), from, to, label, at: start + (n - graphScript.length) * GRAPH_STEP, status: pending ? "pending" : to === "repo" ? "error" : "ok", ms: pending ? undefined : 1500 };
  });
  const busy = new Set(calls.filter((call) => call.status === "pending").flatMap((call) => [call.from, call.to]));
  const nodes = graphNodes.map((node): GraphNode => {
    if (node.kind !== "agent") return node;
    const done = calls.filter((call) => call.from === node.id).length;
    return { ...node, status: node.lead || busy.has(node.id) ? "working" : "idle", cost: (node.cost ?? 0) + done * 0.004 };
  });
  return { nodes, calls };
}

export default function Demo() {
  return <AgentGraph {...useTraffic()} formatCost={(amount) => `$${amount.toFixed(2)}`} labels={labels} />;
}
