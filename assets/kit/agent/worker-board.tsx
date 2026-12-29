import { useState } from "react";
import { WorkerBoard, type WorkerBoardLabels, type QueueJob } from "../../react/worker-board";

const labels: Partial<WorkerBoardLabels> = {
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  queued: (n) => `대기 ${n}건`, running: (n) => `실행 ${n}건`, finished: (n) => `완료 ${n}건`, idle: "비어 있음", rateLimited: "호출 한도", left: (time) => `${time} 남음`, jobs: "작업 목록",
  kind: { llm: "모델", tool: "도구", agent: "에이전트", human: "사람" }, status: { queued: "대기", running: "실행 중", done: "완료", failed: "실패" },
  priority: { high: "우선순위 높음", normal: "우선순위 보통", low: "우선순위 낮음" },
  waited: "기다린 시간", started: "시작한 지", estimate: "예상", worker: "작업자", attempt: "시도", promote: "맨 앞으로", cancel: "취소", pause: "멈춤", resume: "재개", fewer: "작업자 줄이기", more: "작업자 늘리기",
};
const now = Date.now();
const ago = (minutes: number) => now - minutes * 60_000;

export default function Demo() {
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(2);
  const [jobs, setJobs] = useState<QueueJob[]>([
    { id: "docs", name: "도움말 색인", kind: "tool", status: "done", enqueuedAt: ago(9.5), startedAt: ago(7), endedAt: ago(5) },
    { id: "port", name: "결제 모듈 옮기기", kind: "agent", status: "running", enqueuedAt: ago(8), startedAt: ago(4), worker: "w1", progress: 0.62, estimate: 480_000 },
    { id: "scan", name: "요금 조사", kind: "llm", status: "queued", enqueuedAt: ago(5.5) },
    { id: "check", name: "이전 결과 확인", kind: "human", status: "queued", enqueuedAt: ago(3), priority: "high" },
    { id: "embed", name: "문서 임베딩", kind: "tool", status: "failed", enqueuedAt: ago(7), startedAt: ago(6), endedAt: ago(4), error: "작업자 연결이 끊겼습니다" },
  ]);
  return (
    <WorkerBoard
      title="배포 준비"
      jobs={jobs}
      workers={Array.from({ length: count }, (_, i) => ({ id: `w${i + 1}`, name: `작업자 ${i + 1}` }))}
      backpressure={4}
      totals={{ done: 14, failed: 1 }}
      paused={paused}
      onPausedChange={setPaused}
      onConcurrencyChange={setCount}
      onPromote={(job) => setJobs((all) => all.map((item) => (item.id === job.id ? { ...item, priority: "high" } : item)))}
      onCancel={(job) => setJobs((all) => all.filter((item) => item.id !== job.id))}
      labels={labels}
    />
  );
}
