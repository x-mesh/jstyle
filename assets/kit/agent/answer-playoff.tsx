import { useState } from "react";

import { AnswerPlayoff, type Contender } from "../../react/answer-playoff";

const contenders: Contender[] = [
  { id: "a", name: "답변 1", meta: "큰 모델", output: "결론부터 말하고 이유 세 가지를 영향이 큰 순서로 적은 뒤 반례로 마무리합니다." },
  { id: "b", name: "답변 2", meta: "작은 모델", output: "일어난 일을 순서대로 적고 다음에 할 일을 제안하지만 결론이 없습니다." },
  { id: "c", name: "답변 3", meta: "큰 모델", output: "결론부터 말하고 출처와 확신 정도를 붙였습니다." },
];

export default function Demo() {
  const [used, setUsed] = useState("장애 요약");
  return (
    <AnswerPlayoff
      title="심사"
      task={used}
      judge="심사 모델"
      contenders={contenders}
      verdicts={{ "0:0": { winner: "a", reason: "근거를 확인할 수 있고 결론이 분명합니다.", scores: [4.5, 3] }, "1:0": { winner: "a", reason: "반례가 설득력 있습니다.", scores: [4.5, 4] } }}
      onPick={(winner) => setUsed(`${winner.name}을 골랐습니다`)}
      labels={{ round: (round, total) => (round === total - 1 ? "결승" : round === total - 2 ? "준결승" : `${round + 1}회전`), open: "아직 정해지지 않음", bye: "상대가 없어 바로 올라갑니다", use: (name) => `${name} 쓰기` }}
    />
  );
}
