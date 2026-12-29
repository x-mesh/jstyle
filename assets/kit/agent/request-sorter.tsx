import { useState } from "react";
import { RequestSorter, type RequestSorterLabels, type RouterAgent, type RouterRequest } from "../../react/request-sorter";

const labels: Partial<RequestSorterLabels> = {
  summary: (routing, needYou, routed) => `나누는 중 ${routing} · 확인 필요 ${needYou} · 전달 ${routed}`, empty: "들어온 요청이 없습니다.",
  request: { new: "새 요청", routing: "나누는 중", routed: "전달함", escalated: "확인 필요", done: "완료" }, agent: { active: "일하는 중", idle: "대기", busy: "바쁨", offline: "꺼짐" }, waiting: (n) => `${n}건 대기`, more: (n) => `외 ${n}건`,
};
const agents: RouterAgent[] = [
  { id: "billing", name: "결제 담당", status: "busy", load: 0.85, queue: 4 },
  { id: "support", name: "문의 담당", status: "active", load: 0.4 },
  { id: "human", name: "이하늘", human: true },
];
const first: RouterRequest[] = [
  { id: "1", title: "청구서의 부가세가 다릅니다", from: "고객 문의", channel: "email", status: "routed", to: "billing", confidence: 0.93, reason: "청구서와 세금 이야기가 함께 나옵니다", scores: { billing: 0.93, support: 0.31 } },
  { id: "2", title: "요금제를 해지하고 환불받고 싶어요", from: "채팅", channel: "chat", status: "escalated", to: "human", confidence: 0.52, reason: "환불 금액은 사람이 정합니다" },
];

export default function Demo() {
  const [requests, setRequests] = useState(first);
  const move = (request: RouterRequest, to: string) => setRequests((all) => all.map((r) => (r.id === request.id ? { ...r, to, status: "routed" } : r)));
  return <RequestSorter title="들어온 요청 나누기" router={{ id: "router", name: "분류 도우미", status: "active" }} agents={agents} requests={requests} onReroute={move} labels={labels} />;
}
