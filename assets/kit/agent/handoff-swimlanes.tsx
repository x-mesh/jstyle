import { useState } from "react";
import { HandoffSwimlanes, type HandoffSwimlanesLabels, type SwimLane, type SwimTask } from "../../react/handoff-swimlanes";

const labels: Partial<HandoffSwimlanesLabels> = { status: { queued: "대기", active: "진행 중", waiting: "승인 대기", done: "완료", failed: "실패", skipped: "건너뜀" }, approve: "승인", reject: "거절", selected: (title) => `${title} 선택함` };
const lanes: SwimLane[] = [
  { id: "you", name: "나", role: "결정", kind: "person" },
  { id: "lead", name: "주 담당", role: "계획과 정리" },
  { id: "worker", name: "작업자", role: "나눠서 작업" },
];
const first: SwimTask[] = [
  { id: "1", lane: "you", title: "요청", kind: "start", status: "done", after: [] },
  { id: "2", lane: "lead", title: "작업 계획", status: "done", after: ["1"], duration: "4분" },
  { id: "3", lane: "you", title: "계획 승인", kind: "gate", status: "waiting", after: ["2"], detail: "작업을 두 갈래로 나눕니다" },
  { id: "4", lane: "worker", title: "화면 만들기", status: "queued", after: ["3"] },
  { id: "5", lane: "worker", title: "서버 연결", status: "queued", after: ["3"] },
  { id: "6", lane: "lead", title: "합쳐서 검사", status: "queued", after: ["4", "5"] },
];

export default function Demo() {
  const [tasks, setTasks] = useState(first);
  const decide = (ok: boolean) => setTasks((all) => all.map((t) => (t.id === "3" ? { ...t, status: ok ? "done" : "failed" } : ok && (t.id === "4" || t.id === "5") ? { ...t, status: "active" } : t)));
  return <HandoffSwimlanes title="새 기능 만들기" lanes={lanes} tasks={tasks} onApprove={() => decide(true)} onReject={() => decide(false)} labels={labels} />;
}
