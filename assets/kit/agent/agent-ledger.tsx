import { AgentLedger, type AgentLedgerLabels, type LedgerEntry } from "../../react/agent-ledger";

const labels: Partial<AgentLedgerLabels> = {
  title: "변경 내역", by: (agent) => `${agent} 에이전트`, changes: (n, undone) => `${n}건${undone > 0 ? `, ${undone}건 되돌림` : ""}`,
  ago: (ms) => (ms < 60_000 ? "방금" : ms < 3_600_000 ? `${Math.round(ms / 60_000)}분 전` : `${Math.round(ms / 3_600_000)}시간 전`),
  undone: "되돌림", cantUndo: "되돌릴 수 없음", undo: "되돌리기", redo: "다시 적용",
  supports: (names, stuck) => `이 변경에 기댄 작업: ${names}${stuck ? " (되돌릴 수 없는 작업 포함)" : ""}`, buildsOn: (names) => `먼저 필요한 작업: ${names}`, alone: "되돌릴 수 없는 작업입니다.",
};
const now = Date.now();
const entries: LedgerEntry[] = [
  { id: "mail", action: "안내 메일 보냄", target: "고객 12명", system: "메일", at: now - 120_000, reversible: false, dependsOn: ["page"] },
  { id: "price", action: "요금 수정", system: "결제", at: now - 480_000, change: ["월 29,000원", "월 25,000원"], dependsOn: ["plan"] },
  { id: "plan", action: "요금제 추가", target: "팀", system: "결제", at: now - 900_000 },
  { id: "page", action: "소개 글 수정", system: "사내 문서", at: now - 5_400_000, detail: "첫 문단의 표현을 바꿨습니다" },
];

export default function Demo() {
  return <AgentLedger entries={entries} agent="출시" onUndo={() => {}} onRedo={() => {}} labels={labels} />;
}
