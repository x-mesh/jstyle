import { AgentFlameGraph, type AgentFlameGraphLabels, type FlameNode } from "../../react/agent-flame-graph";

const labels: Partial<AgentFlameGraphLabels> = {
  run: "전체", measure: "기준", metric: { time: "시간", tokens: "토큰", cost: "비용" }, kind: { agent: "에이전트", llm: "모델", tool: "도구" },
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분 ${Math.round((ms % 60_000) / 1000)}초`), cost: (amount) => `${Math.round(amount).toLocaleString("ko-KR")}원`,
  search: "찾기", clear: "지우기", found: (n, share) => `${n}개 · 전체 시간의 ${share}%`, start: "시작", end: "끝", took: "걸린 시간", tokens: "토큰", spent: "비용", model: "모델", tool: "도구", failed: "실패", zoomIn: "확대", zoomOut: "축소", retry: "다시 실행", close: "닫기",
};
const root: FlameNode = {
  id: "run", name: "환불 문의 처리", kind: "agent", start: 0, end: 240_000,
  children: [
    { id: "plan", name: "계획 세우기", kind: "llm", start: 0, end: 34_000, tokens: 8_200, cost: 120, model: "큰 모델" },
    {
      id: "look", name: "주문 조사", kind: "agent", start: 34_000, end: 150_000,
      children: [
        { id: "order", name: "주문 조회", kind: "tool", start: 34_000, end: 72_000, tool: "주문 서버" },
        { id: "policy", name: "환불 규정 읽기", kind: "llm", start: 40_000, end: 104_000, tokens: 21_400, cost: 210, model: "작은 모델" },
        { id: "pay", name: "결제 확인", kind: "tool", start: 104_000, end: 150_000, status: "failed", tool: "결제 서버", error: "30초 안에 답이 오지 않았습니다" },
      ],
    },
    { id: "write", name: "답변 쓰기", kind: "llm", start: 150_000, end: 240_000, tokens: 12_600, cost: 180, model: "큰 모델" },
  ],
};

export default function Demo() {
  return <AgentFlameGraph title="실행 구간" root={root} labels={labels} onRetry={() => {}} />;
}
