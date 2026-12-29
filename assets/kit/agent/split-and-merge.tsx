import { SplitAndMerge, type SplitAndMergeLabels, type BranchAgent, type BranchTask } from "../../react/split-and-merge";

const labels: Partial<SplitAndMergeLabels> = { time: (seconds) => `${Math.round(seconds)}초`, lead: "주 담당", context: (used, limit) => `컨텍스트 ${limit} 중 ${used} 사용`, tokens: (n) => `${n} 토큰`, play: "재생", pause: "멈춤", clock: "재생 위치" };
const agents: BranchAgent[] = [
  { id: "lead", name: "코드 도우미", base: 62_000, tone: "blue" },
  { id: "research", name: "자료 조사", parent: "lead", start: 8, end: 36, tone: "teal" },
  { id: "docs", name: "문서 작성", parent: "lead", start: 16, end: 48, tone: "amber" },
];
const tasks: BranchTask[] = [
  { id: "1", agent: "lead", label: "코드 읽기", start: 0, end: 8, tokens: 3_200 },
  { id: "2", agent: "lead", label: "합계 계산 고치기", start: 8, end: 26 },
  { id: "3", agent: "research", label: "요금 규칙 찾기", start: 9, end: 22 },
  { id: "4", agent: "research", label: "찾은 내용 정리", start: 22, end: 35 },
  { id: "5", agent: "docs", label: "변경 기록 쓰기", start: 17, end: 46 },
  { id: "6", agent: "lead", label: "합쳐서 검사", start: 50, end: 64, failed: true },
];

export default function Demo() {
  return <SplitAndMerge title="결제 화면 개편" duration={64} startAt={18} autoPlay={false} agents={agents} tasks={tasks} labels={labels} />;
}
