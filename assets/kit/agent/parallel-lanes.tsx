import { useEffect, useState } from "react";
import { ParallelLanes, type ParallelLanesLabels, type LaneTask } from "../../react/parallel-lanes";

const labels: Partial<ParallelLanesLabels> = {
  title: "에이전트", running: (count) => `${count}개 실행 중`, last: (minutes) => `최근 ${minutes}분`, ago: (minutes) => `${minutes}분 전`, now: "지금", idle: "쉬는 중", you: "확인 필요", approve: "승인", reject: "거절",
  status: { done: "완료", running: "실행 중", waiting: "대기", failed: "실패" },
  tools: (names) => `도구: ${names}`, handsOff: (name) => `다음 담당: ${name}`, asks: (question) => `질문: ${question}`,
};

const laneIcon = (color: string, d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const laneTools = {
  notes: { name: "문서함", icon: laneIcon("currentColor", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3") },
  chat: { name: "메신저", icon: laneIcon("#16a34a", "M21 12a8 8 0 0 1-11.5 7.2L4 20.5l1.3-4.5A8 8 0 1 1 21 12") },
  design: { name: "디자인 도구", icon: laneIcon("#e4572e", "M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3") },
  payments: { name: "결제", icon: laneIcon("#7c5cff", "M3 6h18v12H3zM3 10.5h18M7 14.5h3") },
  code: { name: "저장소", icon: laneIcon("currentColor", "m8 6-6 6 6 6M16 6l6 6-6 6") },
};
const laneBurst = laneIcon("#d97757", "M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4");
const laneAgents = [
  { id: "research", name: "조사 담당", model: "Opus 5.6", avatar: laneBurst },
  { id: "write", name: "글쓰기 담당", model: "Sonnet 5.6", avatar: laneBurst },
  { id: "review", name: "검토 담당", model: "Opus 5.6", avatar: laneIcon("currentColor", "m12 2.5 8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5zM12 12l8.2-4.75M12 12v9.5M12 12 3.8 7.25") },
  { id: "ops", name: "운영 담당", model: "Haiku 5.5", avatar: laneIcon("#2563eb", "M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z") },
];

const LANE_MINUTE = 60_000;
const LANE_CYCLE = 40;
const lanePlan: (Omit<LaneTask, "status" | "start"> & { from: number; to: number; asks?: number })[] = [
  { id: "interviews", agentId: "research", title: "고객 인터뷰 정리", from: 6, to: 28, tools: [laneTools.notes, laneTools.chat], handoffTo: "write" },
  { id: "draft", agentId: "write", title: "가격 페이지 초안", from: 0, to: 19, tools: [laneTools.design, laneTools.notes], handoffTo: "review", summary: "요금제 3개를 한 화면에 정리" },
  { id: "news", agentId: "write", title: "출시 안내문", from: 29.5, to: 38, tools: [laneTools.notes] },
  { id: "copy", agentId: "review", title: "가격 문구 검토", from: 19.5, to: 36, tools: [laneTools.design] },
  { id: "keys", agentId: "ops", title: "API 키 교체", from: 3, to: 34, tools: [laneTools.payments, laneTools.code], ask: "운영 키를 교체할까요?", asks: 5 },
];

function lanesAt(minute: number, start: number, approved: string[]): LaneTask[] {
  const cycle = Math.floor(minute / LANE_CYCLE);
  return [cycle - 1, cycle].flatMap((turn) =>
    lanePlan.flatMap(({ from, to, asks = 0, ask, ...plan }) => {
      const id = `${plan.id}-${turn}`;
      const [begin, finish] = [turn * LANE_CYCLE + from, turn * LANE_CYCLE + to];
      if (begin > minute) return [];
      const waiting = minute < begin + asks && !approved.includes(id);
      return [{ ...plan, id, start: start + begin * LANE_MINUTE, end: minute < finish ? undefined : start + finish * LANE_MINUTE, status: waiting ? "waiting" : minute < finish ? "running" : "done", ask: waiting ? ask : undefined } satisfies LaneTask];
    }),
  );
}

export default function Demo() {
  const [start] = useState(() => Date.now() - 31 * LANE_MINUTE);
  const [minute, setMinute] = useState(31);
  const [approved, setApproved] = useState<string[]>([]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setMinute((m) => m + 0.05), 100);
    return () => clearInterval(timer);
  }, []);
  return (
    <ParallelLanes
      agents={laneAgents}
      tasks={lanesAt(minute, start, approved)}
      now={start + minute * LANE_MINUTE}
      onApprove={(task) => setApproved((ids) => [...ids, task.id])}
      labels={labels}
    />
  );
}
