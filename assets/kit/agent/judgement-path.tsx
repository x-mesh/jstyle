import { JudgementPath, type JudgementPathLabels, type LoopEvent } from "../../react/judgement-path";

const labels: Partial<JudgementPathLabels> = {
  previous: "이전 요청", next: "다음 요청", right: "맞음", wrong: "틀림", details: "모델 정보", threshold: "기준", lower: "기준 낮추기", raise: "기준 높이기", clears: "통과", below: "기준 미달",
  via: (name) => `${name}로 처리`,
};
const events: LoopEvent[] = [
  { id: "1", title: "환불 요청", text: "같은 주문이 두 번 결제됐습니다.", source: { name: "고객 문의함" }, fields: [{ label: "금액", value: "54,000원" }], decision: { choice: "refund", scores: { refund: 0.94, reply: 0.04, ticket: 0.02 } }, outcome: "right" },
  { id: "2", title: "계약 문의", text: "갱신일을 3월로 옮길 수 있나요?", source: { name: "메일" }, decision: { choice: "reply", scores: { reply: 0.61, ticket: 0.35, refund: 0.04 } } },
  { id: "3", title: "큰 금액 환불", text: "연간 요금을 돌려받고 싶습니다.", source: { name: "고객 문의함" }, fields: [{ label: "금액", value: "720,000원" }], decision: { choice: "refund", scores: { refund: 0.91, reply: 0.07, ticket: 0.02 } } },
];

export default function Demo() {
  return (
    <JudgementPath
      events={events}
      model={{ id: "triage", name: "요청 분류", subtitle: "소형 모델", details: [{ label: "학습", value: "문의 2만 건" }] }}
      rules={[{ id: "limit", code: "금액 <= 500,000", why: "큰 환불은 사람이 확인", test: (event) => event.id !== "3" }]}
      actions={[{ id: "refund", label: "환불", via: "결제 서비스", count: 128 }, { id: "reply", label: "답장", via: "메일", count: 342 }, { id: "ticket", label: "문의 등록", count: 37 }]}
      review={{ label: "사람 확인", count: 9 }}
      defaultThreshold={0.8}
      labels={labels}
    />
  );
}
