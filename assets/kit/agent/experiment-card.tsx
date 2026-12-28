import { useState } from "react";

import { ExperimentCard, type ExperimentVariant } from "../../react/experiment-card";

const variants: ExperimentVariant[] = [
  { id: "a", key: "가", name: "지금 문구", control: true, visitors: 12_480, values: { order: 3.2, refund: 1.8 }, confidence: { order: 82, refund: 60 } },
  { id: "b", key: "나", name: "남은 수량 표시", visitors: 12_310, values: { order: 4.1, refund: 2.3 }, confidence: { order: 97, refund: 71 } },
];

export default function Demo() {
  const [winner, setWinner] = useState<string | null>("b");
  const [note, setNote] = useState("2주 동안 방문자를 절반씩 나눴습니다.");
  return (
    <ExperimentCard
      title="주문 단추 문구 실험"
      status={{ label: "진행 중", tone: "green" }}
      note={note}
      metrics={[{ id: "order", label: "주문 비율", format: (n) => `${n.toFixed(1)}%` }, { id: "refund", label: "환불 비율", format: (n) => `${n.toFixed(1)}%`, lowerIsBetter: true }]}
      variants={variants}
      winner={winner}
      onWinnerChange={setWinner}
      trigger="click"
      action={{ label: (variant) => `${variant.key} 안 적용`, onClick: (variant) => setNote(`${variant.key} 안을 적용했습니다.`) }}
      labels={{ control: "기준", winner: "고른 안:", visitors: (n) => `방문자 ${n.toLocaleString("ko-KR")}명`, confidence: (n) => `신뢰도 ${n}%`, metric: "지표", expand: "실험 펼치기", collapse: "실험 접기" }}
    />
  );
}
