import { useEffect, useState } from "react";
import { AgentTiming, type AgentTimingLabels, type TimingHandoff, type TimingParticipant, type TimingSegment } from "../../react/agent-timing";

const labels: Partial<AgentTimingLabels> = {
  state: { thinking: "생각", tool: "도구 사용", waiting: "대기" },
  time: (s) => (s < 60 ? `${Math.floor(s)}초` : s % 60 >= 1 ? `${Math.floor(s / 60)}분 ${Math.floor(s % 60)}초` : `${Math.floor(s / 60)}분`),
  worked: (time) => `일 ${time}`,
  waited: (time) => `대기 ${time}`,
};
const timingPeople: TimingParticipant[] = [{ id: "person", name: "김지우", kind: "person" }, { id: "code", name: "구현 담당" }, { id: "review", name: "검토 담당" }];
const timingWork: TimingSegment[] = [
  { who: "person", state: "tool", start: 0, end: 50, label: "요청 작성" },
  { who: "person", state: "waiting", start: 50, end: 400, label: "결과 기다림" },
  { who: "person", state: "thinking", start: 400, end: 440 },
  { who: "code", state: "thinking", start: 50, end: 150, label: "코드 읽기" },
  { who: "code", state: "tool", start: 150, end: 260, label: "수정" },
  { who: "code", state: "waiting", start: 260, end: 440, label: "검토 기다림" },
  { who: "code", state: "tool", start: 440, end: 540, label: "배포" },
  { who: "review", state: "tool", start: 260, end: 325, label: "검사" },
  { who: "review", state: "thinking", start: 325, end: 400, label: "변경 읽기" },
];
const timingPasses: TimingHandoff[] = [
  { from: "person", to: "code", at: 50, label: "요청 전달" },
  { from: "code", to: "review", at: 260, label: "검토 요청" },
  { from: "review", to: "person", at: 400, label: "배포 확인 요청" },
  { from: "person", to: "code", at: 440, label: "승인" },
];

function useTimingClock() {
  const [now, setNow] = useState(300);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((t) => (t < 600 ? t + 1.5 : 20)), 100);
    return () => clearInterval(timer);
  }, []);
  return Math.min(now, 540);
}

export default function Demo() {
  return <AgentTiming title="누가 누구를 기다렸나" participants={timingPeople} segments={timingWork} handoffs={timingPasses} now={useTimingClock()} duration={600} labels={labels} />;
}
