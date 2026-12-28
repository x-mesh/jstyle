import { useState } from "react";
import { PromptHistory, type PromptHistoryLabels, type PromptTurn } from "../../react/prompt-history";

const labels: Partial<PromptHistoryLabels> = {
  title: "질문 기록", total: (cost) => `모두 ${cost}`, states: { writing: "답변 중", failed: "실패", stopped: "멈춤" }, open: "이 질문으로 이동", edit: "고쳐서 다시 묻기", editPrompt: "질문 고치기", send: "보내기", cancel: "취소",
};
const first: PromptTurn[] = [
  { id: "1", prompt: "결제 재시도 과정을 점검해 줘", files: ["결제/"], cost: 420 },
  { id: "2", parent: "1", prompt: "세 번째 재시도에서 키가 빠지는 이유는?", files: ["결제/retry.ts"], cost: 1_180 },
  { id: "3", parent: "2", prompt: "키를 유지하도록 고쳐 줘", files: ["결제/retry.ts", "결제/retry.test.ts"], cost: 930 },
  { id: "4", parent: "2", prompt: "재시도 횟수를 줄이는 방법은 어때?", status: "stopped", cost: 210 },
];

export default function Demo() {
  const [turns, setTurns] = useState(first);
  const [head, setHead] = useState("3");
  const resend = (turn: PromptTurn, prompt: string) => {
    const id = String(turns.length + 1);
    setTurns((all) => [...all, { id, parent: turn.parent, prompt, cost: 300 }]);
    setHead(id);
  };
  return <PromptHistory turns={turns} head={head} chat="결제 점검" agent={{ id: "code", name: "코드 도우미" }} onEdit={resend} onOpen={(turn) => setHead(turn.id)} formatCost={(won) => `${won.toLocaleString("ko")}원`} labels={labels} />;
}
