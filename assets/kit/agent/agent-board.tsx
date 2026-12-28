import { useState } from "react";
import { AgentBoard, type AgentBoardLabels } from "../../react/agent-board";

const labels: Partial<AgentBoardLabels> = { title: "에이전트와 프로젝트", needsYou: "확인 필요", review: "검토", active: "작업 중", updates: (n) => `새 소식 ${n}건` };

export default function Demo() {
  const [reviewed, setReviewed] = useState(false);
  return (
    <AgentBoard
      agents={[{ id: "research", name: "조사", tone: "teal", status: "active" }, { id: "build", name: "구현", tone: "purple", status: "active" }, { id: "review", name: "검토", tone: "orange" }]}
      projects={[{ id: "pricing", name: "요금제 개편" }, { id: "billing", name: "결제 이전", needs: reviewed ? undefined : { agent: "build", text: "변경 검토 필요" } }]}
      outputs={[{ id: "report", name: "비교 보고서" }, { id: "patch", name: "수정 코드" }]}
      destinations={[{ id: "wiki", name: "사내 문서", from: "report" }]}
      updates={[
        { id: "1", agent: "research", project: "pricing", text: "경쟁사 6곳 비교", output: "report" },
        { id: "2", agent: "build", project: "billing", text: "조회 코드 수정", output: "patch" },
        { id: "3", agent: "build", project: "billing", text: "테스트 추가", output: "patch" },
        { id: "4", agent: "review", project: "pricing", text: "표현 다듬기" },
      ]}
      onReview={() => setReviewed(true)}
      labels={labels}
    />
  );
}
