import { AgentStack, type AgentStackLabels } from "../../react/agent-stack";

const labels: Partial<AgentStackLabels> = { state: { queued: "대기", working: "실행 중", done: "완료" }, lead: "총괄", fold: "접기" };

export default function Demo() {
  return (
    <AgentStack
      title="출시 자료 준비"
      lead={{ id: "lead", name: "기획", color: "#7c3aed" }}
      agents={[
        { id: "research", name: "조사", color: "#2563eb", task: "비슷한 제품 다섯 개 비교", state: "done" },
        { id: "write", name: "작성", color: "#c2410c", task: "소개 글 초안 쓰기", state: "working" },
        { id: "check", name: "검수", color: "#0f766e", task: "숫자와 출처 확인" },
      ]}
      message={{ from: "research", to: "write", text: "비교표를 넘겼습니다. 가격은 어제 기준입니다." }}
      labels={labels}
      defaultOpen
    />
  );
}
