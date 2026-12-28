import { useState } from "react";
import { AgentStateMachine, type AgentStateMachineLabels, type MachineState, type MachineTransition } from "../../react/agent-state-machine";

const labels: Partial<AgentStateMachineLabels> = { approve: "승인", reject: "거절", time: (ms) => `${Math.round(ms / 60_000)}분`, visits: (n) => `${n}번`, times: (n) => `${n}번` };
const states: MachineState[] = [
  { id: "idle", label: "대기", description: "배포할 것이 없음" },
  { id: "build", label: "빌드", time: 240_000, visits: 42 },
  { id: "canary", label: "일부 배포", kind: "waiting", description: "사용자 10%에게 적용" },
  { id: "failed", label: "되돌림", kind: "error", description: "오류율 2% 초과" },
  { id: "live", label: "전체 배포", kind: "final", visits: 39 },
];
const transitions: MachineTransition[] = [
  { from: "idle", to: "build", label: "변경 합침", count: 42 },
  { from: "build", to: "canary", label: "빌드 완료" },
  { from: "canary", to: "live", label: "승인", count: 39 },
  { from: "canary", to: "failed", label: "거절", count: 3 },
  { from: "failed", to: "build", label: "고쳐서 다시", count: 3 },
];

export default function Demo() {
  const [current, setCurrent] = useState("canary");
  return <AgentStateMachine title="배포 과정" agent={{ name: "배포 도우미" }} current={current} states={states} transitions={transitions} onApprove={() => setCurrent("live")} onReject={() => setCurrent("failed")} labels={labels} />;
}
