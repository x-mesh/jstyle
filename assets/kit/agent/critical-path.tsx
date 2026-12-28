import { CriticalPath, type CriticalLane, type CriticalPathLabels, type CriticalSpan } from "../../react/critical-path";

const labels: Partial<CriticalPathLabels> = { title: "전체 시간을 정하는 작업", time: (ms) => `${Math.round(ms / 100) / 10}초`, end: (time) => `${time} 뒤 끝남`, reset: "되돌리기", kind: { llm: "모델", tool: "도구", agent: "에이전트" }, slack: "여유 있음" };
const lanes: CriticalLane[] = [{ id: "lead", name: "주 담당", color: "#7c3aed" }, { id: "coder", name: "구현", color: "#2563eb" }, { id: "tester", name: "검사", color: "#0d9488" }];
const spans: CriticalSpan[] = [
  { id: "plan", name: "계획", lane: "lead", kind: "llm", duration: 8_000 },
  { id: "patch", name: "코드 수정", lane: "coder", kind: "agent", duration: 26_000, deps: ["plan"] },
  { id: "data", name: "검사 자료 준비", lane: "tester", kind: "tool", duration: 12_000, deps: ["plan"] },
  { id: "test", name: "전체 검사", lane: "tester", kind: "tool", duration: 18_000, deps: ["patch", "data"] },
  { id: "review", name: "검토", lane: "lead", kind: "llm", duration: 9_000, deps: ["test"] },
];

export default function Demo() {
  return <CriticalPath lanes={lanes} spans={spans} step={1_000} hint="막대 끝을 끌거나 좌우 방향키로 시간을 바꾸고, 위아래로 담당을 바꿉니다." labels={labels} />;
}
