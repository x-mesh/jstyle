import { useState } from "react";
import { RateLimitPlanner, type PlannedRun, type RateLimitPlannerLabels } from "../../react/rate-limit-planner";

const labels: Partial<RateLimitPlannerLabels> = {
  title: "오늘 실행 계획", limit: (n) => `분당 한도 ${n}`, perMinute: (n) => `분당 ${n}`, peak: (n) => `최고 ${n}`, close: "한도에 가까움", over: "한도를 넘음", chart: (title) => `${title} 부하 그래프`, start: (name) => `${name} 시작 시각`, name: (name) => `${name} 이름`, daysOf: (name) => `${name} 실행 요일`, days: { daily: "매일", weekdays: "평일", weekend: "주말" },
  rename: (name) => `${name} 이름 바꾸기`, remove: (name) => `${name} 지우기`, running: (names) => `아직 실행 중: ${names}`, clear: (label) => `${label}: 실행 중인 작업 없음`, add: "작업 추가", added: "새 작업", spread: "시간 나누기",
};
const first: PlannedRun[] = [
  { id: "index", name: "문서 색인", at: 540, peak: 260_000, color: "#38bdf8" },
  { id: "eval", name: "답변 평가", at: 560, peak: 310_000, rise: 45, halfLife: 60, color: "#a78bfa" },
  { id: "report", name: "보고서 작성", at: 960, peak: 140_000, days: "weekdays", color: "#34d399" },
];

export default function Demo() {
  const [runs, setRuns] = useState(first);
  return <RateLimitPlanner runs={runs} onRunsChange={setRuns} limit={480_000} buffer={0.85} today="weekdays" checkpoint={{ at: 1_080, label: "저녁 배포" }} labels={labels} />;
}
