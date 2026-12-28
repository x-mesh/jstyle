import { useState } from "react";
import { AgentTaskQueue, type AgentTaskQueueLabels, type QueueJob } from "../../react/agent-task-queue";

const labels: Partial<AgentTaskQueueLabels> = {
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  queue: "다음 작업", stack: "접기", showAll: "모두 보기", tools: (n) => `도구 ${n}개`, moveUp: (title) => `${title} 위로 옮기기`, remove: (title) => `${title} 빼기`, doneToday: (n) => `오늘 ${n}건 완료`, paused: "보는 동안 멈춤",
};

export default function Demo() {
  const [jobs, setJobs] = useState<QueueJob[]>([
    { id: "teardown", title: "요금 페이지 분석", text: "경쟁사 3곳의 요금 페이지를 비교합니다.", eta: 360, tools: 2 },
    { id: "digest", title: "이탈 고객 인터뷰 요약", eta: 720 },
    { id: "diff", title: "변경 이력 비교", eta: 240, tools: 1 },
  ]);
  return <AgentTaskQueue agent={{ name: "조사 담당" }} jobs={jobs} onJobsChange={setJobs} progress={0.4} elapsed={144} done={6} defaultOpen labels={labels} />;
}
