import { RewindBranches, type RewindBranch, type RewindBranchesLabels } from "../../react/rewind-branches";

const labels: Partial<RewindBranchesLabels> = { tokens: (n) => `${n} 토큰`, context: "사용한 컨텍스트", play: "재생", pause: "멈춤" };
const branches: RewindBranch[] = [
  {
    id: "main", name: "처음 시도", checkpoints: [{ id: "read", at: 40, label: "자료를 읽은 뒤" }], result: { ok: false, label: "검사 실패" },
    tasks: [{ id: "1", label: "자료 읽기", start: 0, end: 40, tokens: 18_000 }, { id: "2", label: "시간 고정", start: 40, end: 74, tokens: 9_000 }, { id: "3", label: "검사", start: 74, end: 96, failed: true, tokens: 3_000 }],
  },
  {
    id: "retry", name: "다시 시도", parent: "main", checkpoint: "read", tone: "#16a34a", result: { ok: true, label: "통과" },
    tasks: [{ id: "4", label: "난수 고정", start: 100, end: 138, tokens: 11_000 }, { id: "5", label: "500번 검사", start: 138, end: 176, tokens: 4_000 }],
  },
];

export default function Demo() {
  return <RewindBranches title="검사 고치기" agentId="fixer" branches={branches} contextLimit={128_000} speed={20} autoPlay={false} labels={labels} />;
}
