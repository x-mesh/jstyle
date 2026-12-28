import { useState } from "react";
import { AgentLanes, type AgentLanesLabels, type LaneTask } from "../../react/agent-lanes";

const labels: Partial<AgentLanesLabels> = {
  title: "에이전트별 작업", you: "확인", approve: "승인", reject: "거절", now: "지금",
  status: { done: "완료", running: "실행 중", waiting: "확인 필요", failed: "실패" },
  tools: (names) => `도구: ${names}`, handsOff: (name) => `${name}에게 넘김`, asks: (question) => `질문: ${question}`,
};
const now = Date.now();
const ago = (minutes: number) => now - minutes * 60_000;

export default function Demo() {
  const [tasks, setTasks] = useState<LaneTask[]>([
    { id: "scan", agentId: "research", title: "요금 조사", status: "done", start: ago(18), end: ago(10), handoffTo: "구현", summary: "경쟁사 6곳 비교", tools: ["웹 검색"] },
    { id: "edit", agentId: "build", title: "결제 화면 수정", status: "running", start: ago(10), tools: ["편집", "셸"] },
    { id: "review", agentId: "review", title: "배포", status: "waiting", start: ago(9), ask: "운영에 배포할까요?" },
  ]);
  const answer = (task: LaneTask, status: LaneTask["status"]) => setTasks((all) => all.map((item) => (item.id === task.id ? { ...item, status, ask: undefined, end: status === "failed" ? Date.now() : undefined } : item)));
  return (
    <AgentLanes
      agents={[{ id: "research", name: "조사", model: "빠른 모델" }, { id: "build", name: "구현", model: "정확한 모델" }, { id: "review", name: "검토" }]}
      tasks={tasks}
      onApprove={(task) => answer(task, "running")}
      labels={labels}
    />
  );
}
