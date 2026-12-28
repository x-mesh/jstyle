import { AgentMailroom, type AgentMailroomLabels, type MailroomMail } from "../../react/agent-mailroom";

const labels: Partial<AgentMailroomLabels> = {
  title: "요청 접수함", inbox: "새 요청", sorting: "분류 중", teams: "담당", dispatcher: "접수 담당", role: "요청을 읽고 담당을 정합니다", you: "나", elsewhere: "다른 에이전트", empty: "기다리는 요청 없음", more: (n) => `${n}건 더 보기`, less: "접기",
  state: { new: "새 요청", reading: "읽는 중", routing: "보내는 중", routed: "전달함" }, at: "받은 시각", to: "담당", why: "이유", close: "닫기",
};
const mail: MailroomMail[] = [
  { id: "1", from: "김하늘", subject: "결제가 두 번 됐어요", source: { label: "메일" }, at: "10:21", body: "어제 주문한 건이 카드 내역에 두 번 찍혀 있습니다." },
  { id: "2", from: "박서준", subject: "세금계산서 다시 받고 싶어요", source: { label: "채팅" }, at: "10:20" },
  { id: "3", from: "이도윤", subject: "앱이 자꾸 꺼져요", source: { label: "메일" }, at: "10:18", state: "reading" },
  { id: "4", from: "최지우", subject: "배송지를 바꾸고 싶어요", source: { label: "전화" }, at: "10:15", state: "routing", to: "ship" },
  { id: "5", from: "정유나", subject: "구독을 해지해 주세요", source: { label: "메일" }, at: "10:09", state: "routed", to: "refund", why: "해지와 환불은 결제 담당이 처리합니다" },
  { id: "6", from: "한지민", subject: "제휴를 제안합니다", source: { label: "메일" }, at: "10:01", state: "routed", to: "you", why: "계약은 사람이 정해야 합니다" },
];

export default function Demo() {
  return (
    <AgentMailroom
      mail={mail}
      teams={[
        { id: "pay", name: "결제", count: 4, agents: [{ id: "refund", name: "환불" }, { id: "bill", name: "청구" }] },
        { id: "goods", name: "배송", count: 2, agents: [{ id: "ship", name: "배송지" }] },
      ]}
      limit={2}
      labels={labels}
    />
  );
}
