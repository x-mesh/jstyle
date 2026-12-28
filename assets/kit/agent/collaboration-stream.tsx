import { useState } from "react";

import { CollaborationStream, type CollaborationStreamLabels, type StreamMessage } from "../../react/collaboration-stream";

const labels: Partial<CollaborationStreamLabels> = {
  live: "진행 중", you: "나", all: "모두", kind: { ask: "요청", reply: "답변", handoff: "인계", share: "공유", question: "질문", spawn: "시작" }, needsYou: "확인 필요", writing: "쓰는 중…", file: { folder: "폴더", table: "표", file: "파일" },
  reply: "답장", replyingTo: (name) => `${name}에게 답장`, cancelReply: "답장 취소", placeholder: "메시지 쓰기 (@이름으로 한 명 지정)", send: "보내기",
};
const start: StreamMessage[] = [
  { id: "1", from: "lead", to: "code", kind: "ask", text: "결제가 두 번 되는 원인을 찾아 주세요.", at: "10:02" },
  { id: "2", from: "code", to: "lead", kind: "reply", text: "다시 시도할 때 주문 번호가 바뀌고 있었습니다. 고쳤습니다.", at: "10:14", replyTo: "1", attachments: [{ label: "결제 수정.md", kind: "file", meta: "14줄 추가, 3줄 삭제" }] },
  { id: "3", from: "code", to: "check", kind: "handoff", text: "세 번째 시도까지 확인해 주세요.", at: "10:15" },
  { id: "4", from: "check", to: "you", kind: "question", text: "주문 번호가 없으면 결제를 막을까요, 새 번호를 만들까요?", at: "10:21", replyTo: "3", details: { facts: ["지난달 3건 발생"], items: ["막으면 고객이 다시 주문해야 합니다", "새로 만들면 두 번 결제될 수 있습니다"] } },
];

export default function Demo() {
  const [messages, setMessages] = useState(start);
  return (
    <CollaborationStream
      title="결제 오류 대화"
      agents={[{ id: "lead", name: "총괄" }, { id: "code", name: "개발" }, { id: "check", name: "검수" }]}
      messages={messages}
      labels={labels}
      live
      onSend={({ text, to, replyTo }) => setMessages((list) => [...list, { id: String(list.length + 1), from: "you", to: to.length === 1 ? to[0] : "all", kind: replyTo ? "reply" : "share", text, replyTo }])}
    />
  );
}
