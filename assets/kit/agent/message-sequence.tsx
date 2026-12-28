import { MessageSequence, type MessageSequenceLabels, type SeqMessage, type SeqParticipant } from "../../react/message-sequence";

const labels: Partial<MessageSequenceLabels> = {
  working: (n) => `${n}건 진행 중`, failed: (n) => `실패 ${n}건`, messages: (n) => `주고받은 말 ${n}건`, message: { call: "요청", reply: "응답" }, status: { failed: "실패", waiting: "대기" }, participant: { person: "사람", agent: "에이전트", tool: "도구" },
};
const participants: SeqParticipant[] = [
  { id: "user", name: "고객", kind: "person" },
  { id: "agent", name: "결제 도우미", kind: "agent", description: "결제와 환불을 처리합니다" },
  { id: "api", name: "결제 서버", kind: "tool" },
];
const messages: SeqMessage[] = [
  { id: "1", from: "user", to: "agent", label: "청구서 결제", at: 0 },
  { id: "2", from: "agent", to: "api", label: "결제 요청", at: 2_000, frame: "다시 시도" },
  { id: "3", from: "api", to: "agent", label: "요청이 너무 많음", kind: "reply", replyTo: "2", status: "failed", at: 3_000, frame: "다시 시도" },
  { id: "4", from: "agent", to: "api", label: "2초 뒤 다시 요청", at: 6_000, frame: "다시 시도" },
  { id: "5", from: "api", to: "agent", label: "결제 완료", kind: "reply", replyTo: "4", at: 8_000, detail: "승인된 금액 48,000원" },
  { id: "6", from: "agent", to: "user", label: "영수증 전달", kind: "reply", replyTo: "1", at: 9_000 },
];

export default function Demo() {
  return <MessageSequence title="청구서 결제" running={false} participants={participants} messages={messages} labels={labels} />;
}
