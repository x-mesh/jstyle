import { useState } from "react";
import { LearnedFeedback, type LearnedFeedbackLabels, type MemoryFeedback, type MemoryRule } from "../../react/learned-feedback";

const labels: Partial<LearnedFeedbackLabels> = { title: "의견에서 배운 규칙", earlier: (n) => `이전 의견 ${n}개 더 보기`, used: (n) => `${n}번 사용`, keep: "남기기", forget: "지우기", rules: "그 밖의 규칙", empty: "아직 받은 의견이 없습니다" };
const feedback: MemoryFeedback[] = [
  { id: "1", text: "표에 단위가 빠져 있어요.", author: "지우", source: { label: "보고서" }, at: "1주 전" },
  { id: "2", text: "좌석 수는 한도가 아니라 주문서에 적힌 수로 써 주세요.", author: "민서", source: { label: "계약 검토" }, at: "2일 전", rule: "seat" },
  { id: "3", text: "회사 이름은 줄이지 말아 주세요.", author: "하린", source: { label: "계약 검토" }, at: "오늘", rule: "name" },
];
const first: MemoryRule[] = [
  { id: "seat", text: "좌석 수는 주문서에 적힌 수를 씁니다.", topic: "계약", color: "#ec4899", used: 34, state: "kept" },
  { id: "name", text: "회사 이름은 등록된 이름 그대로 씁니다.", topic: "표기", color: "#8b5cf6", state: "new" },
  { id: "date", text: "날짜에는 연도를 함께 적습니다.", topic: "표기", color: "#8b5cf6", used: 9, state: "kept" },
];

export default function Demo() {
  const [rules, setRules] = useState(first);
  return (
    <LearnedFeedback
      agent={{ id: "contract", name: "계약 담당" }}
      feedback={feedback}
      rules={rules}
      limit={2}
      onKeep={(id) => setRules((all) => all.map((rule) => (rule.id === id ? { ...rule, state: "kept" } : rule)))}
      onForget={(id) => setRules((all) => all.filter((rule) => rule.id !== id))}
      labels={labels}
    />
  );
}
