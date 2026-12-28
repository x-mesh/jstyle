import { useEffect, useState } from "react";
import { ThinkingSteps, type ThinkingStepsLabels, type ThinkingStep } from "../../react/thinking-steps";

const labels: Partial<ThinkingStepsLabels> = { thinking: "생각하는 중", done: "생각을 마쳤습니다", starting: "시작하는 중", more: (n) => `+${n}개`, time: (ms) => `${(ms / 1000).toFixed(1)}초` };
const all: ThinkingStep[] = [
  { kind: "step", label: "질문에서 주문 번호 찾기" },
  { kind: "search", label: "환불 정책 확인", sources: [{ label: "환불 정책" }, { label: "좌석 계산 방법" }], moreSources: 3 },
  { kind: "step", label: "돌려줄 금액 계산" },
];

export default function Demo() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count >= all.length) return;
    const timer = setTimeout(() => setCount((n) => n + 1), 1100);
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <>
      <ThinkingSteps steps={all.slice(0, count)} stepMs={300} running={count < all.length} labels={labels} />
      <button type="button" className="jk-btn" style={{ justifySelf: "start" }} disabled={count < all.length} onClick={() => setCount(0)}>다시 보기</button>
    </>
  );
}
