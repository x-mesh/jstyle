import { AgentTaskCard, type AgentTaskCardLabels } from "../../react/agent-task-card";

const labels: Partial<AgentTaskCardLabels> = {
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  menu: "작업 메뉴", priority: "우선순위", runtime: "걸린 시간", agents: "담당",
  priorities: { urgent: "긴급", high: "높음", medium: "보통", low: "낮음" },
  statuses: { todo: "할 일", "in-progress": "진행 중", "in-review": "검토 중", done: "완료" },
};
const agents = [{ id: "build", name: "구현", color: "#7c3aed" }, { id: "review", name: "검토", color: "#0f766e" }];
const menu = [{ id: "open", label: "작업 열기" }, { id: "stop", label: "작업 중지", danger: true }];

export default function Demo() {
  return (
    <>
      <AgentTaskCard
        title="결제 모듈 옮기기"
        priority="high"
        status="in-progress"
        runtime={1440}
        defaultOpen
        agents={agents}
        menu={menu}
        subtasks={[
          { id: "1", label: "기존 스키마 읽기", done: true, agent: "build" },
          { id: "2", label: "이전 파일 만들기", done: true, agent: "build", retries: 1 },
          { id: "3", label: "조회 코드 수정", agent: "build", working: true, activity: ["checkout.ts 수정 중"] },
          { id: "4", label: "변경 검토", agent: "review" },
        ]}
        labels={labels}
      />
      <AgentTaskCard title="도움말 갱신" status="in-review" runtime={312} agents={agents.slice(1)} menu={menu} subtasks={[{ id: "1", label: "문서 고치기", done: true }]} labels={labels} />
    </>
  );
}
