import { ConfidenceGate, type ConfidenceGateLabels, type GateDecision } from "../../react/confidence-gate";

const labels: Partial<ConfidenceGateLabels> = { threshold: "자동 처리 기준", auto: "자동 처리", review: "사람 확인", caught: "걸러 낸 오답", missed: "확인 없이 나간 오답", newest: "최근 결정", wrong: "오답", right: "정답" };
const wrong = [0.58, 0.64, 0.79, 0.88];
const scores = [0.58, 0.61, 0.64, 0.72, 0.74, 0.79, 0.81, 0.83, 0.86, 0.87, 0.88, 0.9, 0.91, 0.91, 0.92, 0.93, 0.93, 0.94, 0.95, 0.95, 0.96, 0.97, 0.98, 0.86];
const decisions: GateDecision[] = scores.map((score, i) => ({
  id: String(i), score, title: `문의 ${4800 + i}`, correct: !wrong.includes(score),
  ...(i === scores.length - 1 && { title: "결제가 두 번 됐어요", text: "이번 달에 두 번 결제됐습니다. 한 건을 환불해 주세요.", source: { name: "고객 문의함" }, output: { name: "담당", value: "결제" } }),
}));

export default function Demo() {
  return <ConfidenceGate decisions={decisions} model={{ name: "문의 분류", subtitle: "소형 모델" }} auto={{ label: "자동 처리" }} review={{ label: "사람 확인" }} labels={labels} />;
}
