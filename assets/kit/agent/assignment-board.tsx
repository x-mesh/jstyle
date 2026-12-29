import { useState } from "react";

import { AssignmentBoard, type AssignmentBoardLabels, type DelegateTask } from "../../react/assignment-board";

const labels: Partial<AssignmentBoardLabels> = {
  title: "일 나누기", auto: "자동으로 나누기", unassigned: "담당 없음", minutes: (n) => `${n}분`, cost: (won) => `${Math.round(won).toLocaleString("ko-KR")}원`, rate: (cost) => `분당 ${cost}`, until: (at) => `${new Date(at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}까지`,
  current: "지금 하는 일", left: (minutes) => `${minutes} 남음`, running: "실행 중", suggested: (name) => `추천: ${name}`, moveHere: "여기로 옮기기", more: (n) => `${n}개 더 보기`, less: "접기", empty: "맡은 일 없음", tasks: (n) => `${n}개`,
};
const start: DelegateTask[] = [
  { id: "1", title: "가격표 고치기", estimate: 12, tools: ["파일 편집"] },
  { id: "2", title: "환불 문의 답변", estimate: 8, tools: ["메일"] },
  { id: "3", title: "오류 기록 살펴보기", estimate: 20, agentId: "code" },
];

const fit: Record<string, string> = { 1: "code", 2: "help" };
const route = (list: DelegateTask[]) => list.map((task) => (task.agentId ? task : { ...task, agentId: fit[task.id] ?? "code" }));

export default function Demo() {
  const [tasks, setTasks] = useState(start);
  return (
    <AssignmentBoard
      agents={[{ id: "code", name: "개발", model: "큰 모델", rate: 40, current: 6 }, { id: "help", name: "상담", model: "작은 모델", rate: 8 }]}
      tasks={tasks}
      suggestion={{ taskId: "2", agentId: "help" }}
      labels={labels}
      onModeChange={(mode) => mode === "auto" && setTasks(route)}
      onAssign={(taskId, agentId) => setTasks((list) => list.map((task) => (task.id === taskId ? { ...task, agentId: agentId ?? undefined } : task)))}
    />
  );
}
