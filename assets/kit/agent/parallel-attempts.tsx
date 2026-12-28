import { useState } from "react";

import { ParallelAttempts, type Attempt } from "../../react/parallel-attempts";

const attempts: Attempt[] = [
  { id: "a", name: "다시 시도", approach: "실패하면 간격을 두고 세 번까지 다시 보냅니다", status: "failed", score: 42, note: "40번에 한 번 실패", took: 31_000, cost: 90 },
  { id: "b", name: "시계 고정", approach: "테스트에서 쓰는 시각을 정해 둡니다", status: "done", score: 88, took: 14_000, cost: 110 },
  { id: "c", name: "난수 고정", approach: "테스트마다 같은 난수로 시작합니다", status: "done", score: 96, note: "500번 모두 같은 결과", took: 20_000, cost: 140 },
  { id: "d", name: "기다리기 줄이기", approach: "확인 간격을 5ms로 줄입니다", status: "running", progress: 0.6, step: "테스트 쓰는 중" },
];

export default function Demo() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <ParallelAttempts
      title="같은 문제를 네 가지로"
      task="가끔 실패하는 결제 테스트"
      attempts={attempts}
      picked={picked}
      onPick={(attempt) => setPicked(attempt.id)}
      formatCost={(won) => `${won}원`}
      labels={{ best: "가장 높음", use: "이걸로 쓰기", using: "쓰는 중", failed: "실패", time: (ms) => `${Math.round(ms / 1000)}초` }}
    />
  );
}
