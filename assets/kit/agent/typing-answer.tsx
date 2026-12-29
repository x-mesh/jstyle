import { useEffect, useState } from "react";
import { TypingAnswer, type ResponseStatus, type TypingAnswerLabels } from "../../react/typing-answer";

const labels: Partial<TypingAnswerLabels> = {
  steer: "지시", next: "다음", steered: "방향을 바꿨습니다", remove: (note) => `지시 지우기: ${note}`, more: (n) => `${n}개 더 보기`, streaming: "작성 중", stopped: "멈춤", failed: "오류로 답변이 끊겼습니다.",
  time: (ms) => `${(ms / 1000).toFixed(1)}초`, tokens: (n) => `${n.toLocaleString("ko")}토큰`, stop: "멈추기", resume: "이어서 쓰기", dismiss: "답변 닫기", retry: "다시 시도", copy: "복사", copied: "복사됨", copyFailed: "복사하지 못했습니다", regenerate: "다시 답하기",
};
const before = "## 원인\n재시도할 때 **중복 방지 키**가 빠집니다. 세 번째 요청이 새 결제로 처리됩니다.\n\n";
const text = `${before}## 고칠 곳\n요청을 보내기 전에 키를 다시 넣습니다.\n\n\`\`\`ts\nconst headers = { ...base, key: order.key };\nawait send(order, headers);\n\`\`\`\n\n같은 주문은 한 번만 결제됩니다.`;

export default function Demo() {
  const [length, setLength] = useState(before.length + 40);
  const [status, setStatus] = useState<ResponseStatus>("stopped");
  const [steer, setSteer] = useState([{ id: "s", text: "고칠 코드도 보여 줘", kind: "steer" as const }]);
  useEffect(() => {
    if (status !== "streaming") return;
    if (length >= text.length) return setStatus("done");
    const timer = setTimeout(() => setLength((n) => n + 3), 40);
    return () => clearTimeout(timer);
  }, [length, status]);
  const restart = () => {
    setLength(0);
    setStatus("streaming");
  };
  return (
    <TypingAnswer
      text={text.slice(0, length)}
      status={status}
      agent={{ id: "code", name: "코드 도우미" }}
      steer={steer}
      bends={[{ at: before.length, text: "고칠 코드를 추가합니다" }]}
      meta={{ tokens: 412, ms: 6_800 }}
      onStop={() => setStatus("stopped")}
      onContinue={() => setStatus("streaming")}
      onRegenerate={restart}
      onRemoveSteer={(id) => setSteer((all) => all.filter((note) => note.id !== id))}
      labels={labels}
    />
  );
}
