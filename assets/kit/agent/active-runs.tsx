import { useState } from "react";
import { ActiveRuns, type ActiveRunsLabels, type RunningTask } from "../../react/active-runs";

const labels: Partial<ActiveRunsLabels> = {
  title: "실행 중인 작업", running: (n) => `${n}건 실행 중`, needsYou: (n) => `${n}건 확인 필요`, needsYouBadge: "확인 필요", paused: (n) => `${n}건 멈춤`, done: (n) => `${n}건 완료`,
  pause: "멈춤", resume: "재개", open: "열기", openAll: "작업 모두 보기", empty: "작업이 없습니다", idle: "실행 중인 작업 없음",
};

export default function Demo() {
  const [tasks, setTasks] = useState<RunningTask[]>([
    { id: "billing", title: "결제 모듈 옮기기", step: "조회 코드 수정", done: 3, total: 5, state: "running" },
    { id: "docs", title: "도움말 갱신", step: "게시해도 될까요?", done: 4, total: 5, state: "needs-you" },
    { id: "scan", title: "경쟁사 요금 조사", step: "멈춤", done: 1, total: 4, state: "paused" },
    { id: "report", title: "주간 보고서", step: "공유 완료", done: 3, total: 3, state: "done" },
  ]);
  const [opened, setOpened] = useState("");
  const set = (id: string, state: RunningTask["state"]) => setTasks((all) => all.map((task) => (task.id === id ? { ...task, state } : task)));
  return (
    <div style={{ minHeight: 330 }}>
      <ActiveRuns tasks={tasks} defaultOpen align="start" onPause={(id) => set(id, "paused")} onResume={(id) => set(id, "running")} onOpen={(id) => setOpened(tasks.find((task) => task.id === id)?.title ?? "")} labels={labels} />
      <span role="status" style={{ marginLeft: 10, fontSize: 13 }}>{opened && `열림: ${opened}`}</span>
    </div>
  );
}
