import { AgentConsensus, type AgentConsensusLabels } from "../../react/agent-consensus";

const labels: Partial<AgentConsensusLabels> = { title: "의견 모으기", round: (n) => `${n}번째 논의`, thinking: "생각 중", dissenting: "다른 의견", consensus: "합의", votes: (n, total) => `${total}명 중 ${n}명` };

export default function Demo() {
  return (
    <AgentConsensus
      question="배포를 언제 할까요?"
      round={2}
      agents={[{ id: "dev", name: "개발" }, { id: "ops", name: "운영" }, { id: "qa", name: "검수" }, { id: "pm", name: "기획" }]}
      options={[{ id: "today", label: "오늘 오후", detail: "검사를 모두 통과했습니다" }, { id: "monday", label: "월요일 오전", detail: "주말 전 배포를 피합니다" }]}
      votes={[{ agent: "dev", option: "monday" }, { agent: "ops", option: "monday" }, { agent: "qa", option: "monday" }, { agent: "pm", option: "today", reason: "행사 안내가 이미 나갔습니다" }]}
      labels={labels}
    />
  );
}
