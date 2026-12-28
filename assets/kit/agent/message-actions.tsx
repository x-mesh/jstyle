import { useState } from "react";
import { MessageActions, MessageText, type MessageActionsLabels } from "../../react/message-actions";

const labels: Partial<MessageActionsLabels> = {
  bar: "답변 도구", copy: "복사", copied: "복사됨", copyFailed: "복사하지 못했습니다", regenerate: "다시 답하기", regenerating: "작성 중", versions: "답변 버전", previous: "이전 답변", next: "다음 답변",
  version: (n, total) => `답변 ${total}개 중 ${n}번째`, good: "좋은 답변", bad: "아쉬운 답변", thanks: "의견 고맙습니다", ask: "무엇이 아쉬웠나요?", reasons: ["정확하지 않음", "너무 김", "요청과 다름"],
  other: "기타", otherHint: "자세한 내용 (선택)", send: "보내기", close: "의견 닫기", speak: "소리 내어 읽기", stopSpeaking: "읽기 멈추기",
};
const rewrites = ["배송이 늦어 죄송합니다. 상품은 내일 오전에 도착합니다.", "주문하신 상품은 내일 오전에 도착합니다. 기다리게 해 드려 죄송합니다."];

export default function Demo() {
  const [replies, setReplies] = useState(rewrites);
  const [version, setVersion] = useState(1);
  const [writing, setWriting] = useState(false);
  const regenerate = () => {
    setWriting(true);
    setTimeout(() => {
      setReplies((all) => [...all, rewrites[all.length % 2]]);
      setVersion(replies.length);
      setWriting(false);
    }, 1200);
  };
  return (
    <div>
      <MessageText version={version}>{replies[version]}</MessageText>
      <MessageActions text={replies[version]} versions={replies.length} version={version} onVersionChange={setVersion} regenerating={writing} onRegenerate={regenerate} labels={labels} />
    </div>
  );
}
