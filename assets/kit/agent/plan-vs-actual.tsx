import { PlanVsActual, type PlanStep, type PlanVsActualLabels } from "../../react/plan-vs-actual";

const labels: Partial<PlanVsActualLabels> = { title: "계획과 실제", time: (ms) => `${Math.round(ms / 60_000)}분`, expected: (time, planned) => `예상 ${time} · 계획 ${planned}`, finished: (time, planned) => `완료 ${time} · 계획 ${planned}` };
const steps: PlanStep[] = [
  { id: "schema", title: "표 구조 저장", plan: 300_000, start: 0, end: 240_000 },
  { id: "copy", title: "기록 옮기기", plan: 900_000, deps: ["schema"], start: 240_000, end: 1_560_000 },
  { id: "read", title: "읽기 전환", plan: 600_000, deps: ["copy"], start: 1_560_000 },
  { id: "docs", title: "안내서 수정", plan: 480_000, deps: ["schema"] },
  { id: "drop", title: "옛 표 삭제", plan: 180_000, deps: ["read"] },
];

export default function Demo() {
  return <PlanVsActual task="회원 표 옮기기" steps={steps} now={1_800_000} labels={labels} />;
}
