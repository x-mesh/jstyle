import { useState } from "react";

import { WaitingForYou, type WaitingForYouLabels, type BlockedSpan } from "../../react/waiting-for-you";

const labels: Partial<WaitingForYouLabels> = { title: "내 답을 기다리는 일", waiting: (n) => `${n}건 기다리는 중`, since: (from, now) => `${from}부터 기다리는 중 · 지금 ${now}`, between: (from, to) => `${from}부터 ${to}까지`, resolve: "답하기", close: "닫기" };
const minute = 60_000;
const now = Date.now();
const start: BlockedSpan[] = [
  { id: "1", agent: "code", kind: "work", title: "데이터 옮기기", start: now - 90 * minute, end: now - 52 * minute },
  { id: "2", agent: "code", kind: "wait", title: "삭제 확인", start: now - 52 * minute, ask: "예전 접속 기록 표를 지워도 될까요?" },
  { id: "3", agent: "write", kind: "work", title: "공지 쓰기", start: now - 80 * minute, end: now - 48 * minute },
  { id: "4", agent: "write", kind: "wait", title: "말투 확인", start: now - 48 * minute, end: now - 30 * minute, ask: "격식을 갖춘 말투로 쓸까요?" },
  { id: "5", agent: "write", kind: "work", title: "공지 마무리", start: now - 30 * minute },
  { id: "6", agent: "sort", kind: "work", title: "문의 분류", start: now - 60 * minute },
];

export default function Demo() {
  const [spans, setSpans] = useState(start);
  return (
    <WaitingForYou
      agents={[{ id: "code", name: "개발" }, { id: "write", name: "작성" }, { id: "sort", name: "접수" }]}
      spans={spans}
      labels={labels}
      onResolve={(span) => setSpans((list) => [...list.map((s) => (s.id === span.id ? { ...s, end: Date.now() } : s)), { id: `${span.id}-next`, agent: span.agent, kind: "work", title: "이어서 진행", start: Date.now() }])}
    />
  );
}
