import { useState } from "react";
import { ModelLadder, type CascadeItem, type CascadeTier, type ModelLadderLabels } from "../../react/model-ladder";

const labels: Partial<ModelLadderLabels> = {
  summary: (n) => `요청 ${n}건을 단계별로 처리했을 때`, cost: "1,000건당 비용", answerTime: "평균 응답 시간", cascade: "단계별 처리", alone: (tier) => `${tier}이 모두 처리하면`,
  tier: (name, saw, settled) => `${name}: ${saw}건을 보고 ${settled}건을 끝냄`, time: (ms) => (ms < 60_000 ? `${(ms / 1000).toFixed(1)}초` : `${(ms / 60_000).toFixed(1)}분`),
};
const tiers: CascadeTier[] = [
  { id: "small", name: "작은 모델", subtitle: "먼저 답합니다", tone: "blue", latencyMs: 320, costPer1k: 0.4 },
  { id: "large", name: "큰 모델", subtitle: "확신이 낮을 때 넘겨받습니다", tone: "purple", latencyMs: 2_400, costPer1k: 15 },
  { id: "person", name: "담당자", subtitle: "마지막으로 확인합니다", kind: "person", tone: "orange", latencyMs: 30_000, costPer1k: 60 },
];
const first: CascadeItem[] = Array.from({ length: 36 }, (_, i) => ({ id: `문의 ${i + 1}`, tier: i === 20 ? "person" : i % 5 === 3 ? "large" : "small" }));
const next: Omit<CascadeItem, "id">[] = [
  { tier: "large", title: "환불 문의", text: "해외 카드로 결제한 주문을 나눠서 환불할 수 있는지 묻습니다.", source: { name: "고객 문의" }, output: { name: "분류", value: "부분 환불" } },
  { tier: "small", title: "배송 조회", text: "주문한 상품이 어디까지 왔는지 묻습니다.", source: { name: "고객 문의" }, output: { name: "분류", value: "배송" } },
];

export default function Demo() {
  const [count, setCount] = useState(1);
  const items = [...first, ...Array.from({ length: count }, (_, i) => ({ ...next[i % next.length], id: `문의 ${first.length + i + 1}` }))];
  return (
    <>
      <ModelLadder tiers={tiers} items={items} baseline="large" labels={labels} />
      <button type="button" className="jk-btn" style={{ justifySelf: "start" }} onClick={() => setCount((n) => n + 1)}>문의 하나 더 받기</button>
    </>
  );
}
