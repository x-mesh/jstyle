import { AgentRoadmap, type AgentRoadmapLabels, type RoadmapLane } from "../../react/agent-roadmap";

const labels: Partial<AgentRoadmapLabels> = {
  summary: (lanes, late, needs) => [`일 ${lanes}개`, late > 0 && `늦어짐 ${late}`, needs > 0 && `확인 필요 ${needs}`].filter(Boolean).join(" · "),
  health: { "on-track": "순조로움", "at-risk": "늦어질 수 있음", "off-track": "늦음", waiting: "답을 기다림", done: "완료" },
  healthTitle: "상태", progress: "진행", milestones: "중간 목표", needs: "확인할 것", after: "먼저 끝나야 할 일", act: "답하기", today: "오늘",
  day: (ms) => `${new Date(ms).getMonth() + 1}월 ${new Date(ms).getDate()}일`, month: (ms) => `${new Date(ms).getMonth() + 1}월`,
};
const lanes: RoadmapLane[] = [
  { id: "pay", name: "결제 화면 교체", agent: { id: "dev", name: "개발", color: "#2563eb" }, start: "2026-09-01", target: "2026-10-05", progress: 0.6, working: true, history: [0.1, 0.25, 0.45, 0.6], milestones: [{ id: "m1", name: "시험 결제", at: "2026-09-28" }] },
  { id: "search", name: "검색 개선", agent: { id: "find", name: "검색", color: "#7c3aed" }, start: "2026-09-08", target: "2026-10-10", projected: "2026-10-22", progress: 0.35, status: "검색어 분류가 예상보다 오래 걸립니다." },
  { id: "guide", name: "도움말 정리", agent: { id: "docs", name: "문서", color: "#c2410c" }, start: "2026-10-06", target: "2026-10-28", progress: 0, after: "pay", needs: "새 결제 화면의 이름을 정해 주세요." },
  { id: "data", name: "주문 자료 옮기기", agent: { id: "data", name: "자료", color: "#0f766e" }, start: "2026-08-28", target: "2026-09-18", progress: 1 },
];

export default function Demo() {
  return <AgentRoadmap title="가을 개편 일정" lanes={lanes} today="2026-09-24" labels={labels} onAction={() => {}} />;
}
