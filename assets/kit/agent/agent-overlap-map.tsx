import { AgentOverlapMap, type AgentOverlapMapLabels } from "../../react/agent-overlap-map";

const labels: Partial<AgentOverlapMapLabels> = {
  count: (conflicts, people) => `겹침 ${conflicts}건 · ${people}명`, inSync: "겹치지 않음", close: "닫기",
  agent: (name, harness) => (harness ? `에이전트: ${name} (${harness})` : `에이전트: ${name}`), of: (agent, person) => `${person}의 ${agent}`,
};

export default function Demo() {
  return (
    <AgentOverlapMap
      title="겹치는 작업"
      people={[
        { id: "kim", name: "김서연", note: "결제 화면을 바꾸는 중입니다." },
        { id: "park", name: "박지훈", note: "주문 내역을 정리하는 중입니다." },
        { id: "lee", name: "이하늘", note: "도움말만 고칩니다." },
      ]}
      conflicts={[
        { id: "1", label: "결제 금액", title: "두 에이전트가 할인 계산을 서로 다르게 고쳤습니다.", severity: "high", sides: [{ personId: "kim", agentName: "결제" }, { personId: "park", agentName: "주문" }] },
        { id: "2", label: "주소 입력", title: "같은 입력란의 순서를 함께 바꾸고 있습니다.", severity: "medium", sides: [{ personId: "park", agentName: "배송" }, { personId: "kim", agentName: "화면" }] },
      ]}
      labels={labels}
    />
  );
}
