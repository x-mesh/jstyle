import { useState } from "react";
import { MemoryPanel, type MemoryItem, type MemoryPanelLabels } from "../../react/memory-panel";

const labels: Partial<MemoryPanelLabels> = {
  title: "에이전트의 기억", count: (n) => `${n}개`, use: "기억 사용", filter: "종류로 거르기", all: "전체", general: "일반", text: "기억 내용 수정", save: "저장", cancel: "취소", pause: "잠시 쓰지 않기", resume: "다시 쓰기", forget: "지우기", empty: "아직 기억한 것이 없습니다.",
  add: "새 기억", placeholder: "무엇을 기억할까요?", category: "종류", submit: "추가", source: "직접 추가", today: () => new Date().toLocaleDateString("ko", { month: "long", day: "numeric" }), forgotten: (text) => `지웠습니다: ${text}`, undo: "되돌리기",
};
const first: MemoryItem[] = [
  { id: "1", text: "답변은 결론부터 짧게 씁니다", category: "말투", source: "대화에서", date: "11월 2일" },
  { id: "2", text: "금요일 오후 네 시 이후에는 배포하지 않습니다", category: "규칙", source: "팀 문서", date: "11월 18일" },
  { id: "3", text: "로그인 기능은 플랫폼 팀이 맡고 있습니다", category: "프로젝트", source: "저장소", date: "12월 1일", paused: true },
];

export default function Demo() {
  const [memories, setMemories] = useState(first);
  return <MemoryPanel memories={memories} onChange={setMemories} categories={["말투", "규칙", "프로젝트"]} labels={labels} />;
}
