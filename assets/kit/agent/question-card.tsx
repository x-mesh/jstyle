import { useState } from "react";
import { QuestionCard, type Decision, type QuestionCardLabels } from "../../react/question-card";

const labels: Partial<QuestionCardLabels> = {
  needsYou: "결정 필요", later: "나중에", show: "보기", recommended: "추천", approve: "승인", decline: "거절", own: "직접 답하기", blocks: "작업 멈춤",
  previous: "이전 질문", next: "다음 질문", waiting: (n) => `기다리는 결정 ${n}건`, of: (i, n) => `${i + 1}/${n}`,
};
const first: Decision[] = [
  { id: "retry", question: "결제가 두 번 요청되면 어떻게 할까요?", task: "결제 재시도", options: [{ id: "reject", title: "두 번째 요청 거절", summary: "중복 결제가 생기지 않습니다", recommended: true }, { id: "merge", title: "첫 요청의 결과 돌려주기", summary: "화면은 자연스럽지만 응답이 늦어집니다" }] },
  { id: "expire", question: "초대 링크를 며칠 뒤에 만료할까요?", task: "팀 초대", kind: "pick", options: [{ id: "3", title: "3일" }, { id: "7", title: "7일", recommended: true }, { id: "30", title: "30일" }] },
];

export default function Demo() {
  const [decisions, setDecisions] = useState(first);
  return (
    <>
      <QuestionCard decisions={decisions} onDecide={(id) => setDecisions((all) => all.filter((item) => item.id !== id))} labels={labels} />
      {decisions.length === 0 && <button type="button" className="jk-btn" onClick={() => setDecisions(first)}>질문 다시 보기</button>}
    </>
  );
}
