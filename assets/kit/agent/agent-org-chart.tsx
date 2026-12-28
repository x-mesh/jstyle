import { useState } from "react";

import { AgentOrgChart, type AgentOrgChartLabels, type OrgEscalation, type OrgNode } from "../../react/agent-org-chart";

const labels: Partial<AgentOrgChartLabels> = {
  count: (people, agents) => `사람 ${people}명 · 에이전트 ${agents}개`,
  working: "일하는 중", waiting: "답을 기다림", idle: "대기", approve: "허락", reply: "답장", asks: "답이 필요합니다",
};
const nodes: OrgNode[] = [
  { id: "me", kind: "person", name: "김서연", role: "운영 책임자" },
  { id: "lead", kind: "agent", name: "총괄", parent: "me", model: "큰 모델", status: "working", task: "가을 할인 행사 준비" },
  { id: "copy", kind: "agent", name: "문구", parent: "lead", model: "작은 모델", status: "working", task: "상품 소개 글 40개 작성" },
  { id: "price", kind: "agent", name: "가격", parent: "lead", model: "작은 모델", task: "할인율 계산" },
  { id: "check", kind: "agent", name: "검수", parent: "copy", model: "작은 모델", task: "과장된 표현 찾기" },
];

export default function Demo() {
  const [asks, setAsks] = useState<OrgEscalation[]>([{ id: "1", from: "price", label: "할인율을 30%로 올려도 되는지 묻습니다" }]);
  const answer = (ask: OrgEscalation) => setAsks((list) => list.filter((item) => item.id !== ask.id));
  return <AgentOrgChart title="행사 준비팀" nodes={nodes} escalations={asks} labels={labels} onApprove={answer} onReply={answer} />;
}
