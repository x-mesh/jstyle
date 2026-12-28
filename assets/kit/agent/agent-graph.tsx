import { useState } from "react";
import { AgentGraph, type AgentGraphLabels, type GraphCall, type GraphNode } from "../../react/agent-graph";

const labels: Partial<AgentGraphLabels> = {
  time: (ms) => `${(ms / 1000).toFixed(1)}초`,
  title: "에이전트 연결도", perMinute: (n) => `1분에 ${n}회 호출`, needYou: (n) => `확인 필요 ${n}건`, failed: (n) => `실패 ${n}건`, oneFailed: (name) => `${name} 실패`,
  states: { idle: "대기", working: "작업 중", waiting: "확인 필요", error: "실패", done: "완료" },
  lead: "총괄 에이전트", agent: "에이전트", tool: "도구", you: "사용자", status: "상태", model: "모델", source: "출처", cost: "비용", calls: "호출", close: "카드 닫기",
};
const nodes: GraphNode[] = [
  { id: "lead", name: "총괄", kind: "agent", status: "working", doing: "조사 결과를 정리하는 중", cost: 1.2, lead: true },
  { id: "research", name: "조사", kind: "agent", status: "working", cost: 0.7 },
  { id: "build", name: "구현", kind: "agent", status: "waiting", cost: 0.3 },
  { id: "web", name: "웹 검색", kind: "tool", detail: "검색" },
  { id: "db", name: "데이터베이스", kind: "tool", detail: "조회" },
  { id: "user", name: "김하늘", kind: "user" },
];
const now = Date.now();

export default function Demo() {
  const [calls, setCalls] = useState<GraphCall[]>([
    { id: "1", from: "user", to: "lead", at: now - 50_000, status: "ok", label: "작업 지시", ms: 120 },
    { id: "2", from: "lead", to: "research", at: now - 15_000, status: "ok", label: "요금 조사", ms: 4100 },
    { id: "3", from: "research", to: "web", at: now - 9_000, status: "ok", label: "요금 검색", ms: 820 },
    { id: "4", from: "build", to: "db", at: now - 6_000, status: "error", label: "주문 조회", ms: 300 },
  ]);
  const call = () => {
    const id = String(calls.length + 1);
    setCalls((all) => [...all, { id, from: "research", to: "web", at: Date.now(), status: "pending", label: "추가 검색" }]);
    setTimeout(() => setCalls((all) => all.map((item) => (item.id === id ? { ...item, status: "ok", ms: 1500 } : item))), 1500);
  };
  return (
    <>
      <AgentGraph nodes={nodes} calls={calls} edges={[["lead", "build"]]} labels={labels} />
      <button type="button" className="jk-btn" onClick={call}>호출 보내기</button>
    </>
  );
}
