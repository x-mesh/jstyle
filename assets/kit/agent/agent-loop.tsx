import { AgentLoop, type AgentLoopLabels, type LoopArtifact, type LoopBack, type LoopStep } from "../../react/agent-loop";

const labels: Partial<AgentLoopLabels> = {
  iteration: (n) => `${n}번째 시도`, status: { queued: "대기", running: "진행 중", done: "완료", failed: "실패" }, time: (ms) => `${Math.round(ms / 60_000)}분`, tokens: (n) => `${n} 토큰`, times: (n) => `${n}번`, result: { pass: "통과", fail: "실패" },
};
const steps: LoopStep[] = [
  { id: "plan", label: "계획", status: "done", summary: "바꿀 파일 4개를 정했습니다", time: 180_000, tokens: 8_400 },
  { id: "edit", label: "수정", status: "running", summary: "환율 계산을 고치는 중", time: 720_000, tokens: 41_800, progress: 0.6 },
  { id: "test", label: "검사", status: "queued", tools: [{ name: "단위 테스트" }] },
  { id: "ship", label: "검토 요청", status: "queued" },
];
const loops: LoopBack[] = [
  { from: "test", to: "edit", count: 2, label: "검사 실패", reasons: ["반올림 자리가 다름", "빈 통화 코드"] },
  { from: "edit", to: "plan", count: 1, label: "범위 다시 정하기" },
];
const artifacts: LoopArtifact[] = [{ id: "log", title: "실패한 검사 기록", kind: "log", step: "test", status: "fail", lines: ["환율 계산 > 원화는 소수점이 없다", "기대한 값 12,300", "받은 값 12,300.4"] }];

export default function Demo() {
  return <AgentLoop title="결제 금액 오류 수정" iteration={3} steps={steps} loops={loops} artifacts={artifacts} labels={labels} />;
}
