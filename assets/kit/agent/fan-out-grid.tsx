import { useState } from "react";

import { FanoutGrid, type FanoutTask } from "../../react/fan-out-grid";

const first: FanoutTask[] = Array.from({ length: 36 }, (_, i) => {
  const base = { id: `t${i}`, label: `문서 ${i + 1}`, worker: `작업자 ${(i % 4) + 1}`, cost: 12 };
  if (i === 9 || i === 17) return { ...base, status: "failed" as const, start: i * 300, end: i * 300 + 2_000, attempts: 3, error: "파일을 열 수 없습니다" };
  if (i < 24) return { ...base, status: "done" as const, start: i * 300, end: i * 300 + 2_400, result: "문단 14개로 나눔" };
  if (i < 28) return { ...base, status: "running" as const, start: 7_200 };
  return { id: base.id, label: base.label, status: "queued" as const };
});

export default function Demo() {
  const [tasks, setTasks] = useState(first);
  return (
    <FanoutGrid
      title="나눠서 처리"
      job="도움말 문서 정리"
      tasks={tasks}
      workers={4}
      now={8_600}
      formatCost={(won) => `${won}원`}
      onRetry={(ids) => setTasks((list) => list.map((task) => (ids.includes(task.id) ? { ...task, status: "retrying", error: undefined } : task)))}
      labels={{ status: { queued: "대기", running: "진행 중", retrying: "다시 시도", done: "완료", failed: "실패" }, left: (time) => `${time} 남음`, retry: "실패한 것 다시", attempts: (n) => `${n}번 시도`, tasks: (n) => `일 ${n}개`, time: (ms) => `${(ms / 1000).toFixed(1)}초` }}
    />
  );
}
