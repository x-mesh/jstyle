import { useState } from "react";

import { AgentTrail, type AgentTrailLabels, type TrailStep } from "../../react/agent-trail";

const labels: Partial<AgentTrailLabels> = {
  running: "진행 중", approval: "허락 필요", waiting: "확인 필요", failed: "실패", declined: "거절함", done: "완료", pending: "대기", empty: "아직 단계가 없습니다", untitled: "이름 없는 단계",
  earlier: (count) => `이전 단계 ${count}개`, recent: "최근 단계만 보기", more: "하위 단계 보기", fewer: "하위 단계 접기", approve: "허락", decline: "거절",
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분 ${Math.round((ms % 60_000) / 1000)}초`),
};
const steps: TrailStep[] = [
  { id: "1", title: "주문 자료 백업", state: "done", duration: 42_000 },
  { id: "2", title: "빈 주소 찾기", state: "done", duration: 18_000 },
  { id: "3", title: "주소 형식 통일", state: "done", duration: 74_000 },
  { id: "4", title: "중복 주문 합치기", state: "done", duration: 118_000, substeps: [{ title: "같은 주문 번호 찾기" }, { title: "최근 주문만 남기기", detail: "312건" }] },
  { id: "5", title: "오래된 열 지우기", state: "waiting", gate: true, ask: "예전 합계 열을 지울까요? 되돌릴 수 없습니다." },
  { id: "6", title: "검색 목록 다시 만들기" },
];

export default function Demo() {
  const [answer, setAnswer] = useState<"waiting" | "done" | "declined">("waiting");
  return (
    <AgentTrail
      title="주문 자료 정리"
      agent={{ name: "자료 담당" }}
      steps={steps.map((step) => (step.id === "5" ? { ...step, state: answer, duration: 3_000 } : step))}
      labels={labels}
      onApprove={() => setAnswer("done")}
      onDecline={() => setAnswer("declined")}
    />
  );
}
