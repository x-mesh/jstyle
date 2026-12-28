import { DecisionPipeline, type DecisionPipelineLabels, type PipeRun, type PipeStep } from "../../react/decision-pipeline";

const labels: Partial<DecisionPipelineLabels> = {
  input: "들어온 요청", kinds: { extract: "값 찾기", check: "사실 확인", infer: "추정", route: "결정" },
  asks: "질문", answer: "답", result: "결과", steps: "단계", missing: "값 없음", skipped: "건너뜀", running: "진행 중", done: "완료",
  pause: "멈춤", play: "이어서 재생", replay: "다시 재생", previous: "이전 요청", next: "다음 요청",
  time: (ms) => `${(ms / 1000).toFixed(2)}초`, total: (time) => `모두 ${time}`, via: (name) => name,
};
const inbox = <svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#2f8bf0" /><path d="M6 7v7M10 6v9M14 6v9M18 7v7M6 18c3.5 2 8.5 2 12 0" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const pay = <svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#6457f0" /><path d="M5.5 9.5h13M5.5 7.5h13v9h-13zM8 14h3" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const steps: PipeStep[] = [
  { id: "amount", label: "금액 찾기", kind: "extract", ask: "금액과 요금제" },
  { id: "twice", label: "결제 확인", kind: "check", ask: "두 번 결제됐나?" },
  { id: "policy", label: "규정 확인", kind: "infer", ask: "환불 대상인가?" },
  { id: "route", label: "처리 결정", kind: "route", ask: "어디로 보낼까?" },
];
const runs: PipeRun[] = [
  { id: "1", title: "요금이 두 번 결제됐어요", text: "이번 달 카드 내역에 38,000원이 두 번 찍혀 있습니다. 확인 부탁드립니다.", source: { name: "고객 문의함", logo: inbox }, wire: "문의 글", results: { amount: { value: "38,000원 · 프로", wire: "38,000원", ms: 420, cost: 0.0004 }, twice: { value: "예", score: 0.97, wire: "예", ms: 310, cost: 0.0002 }, policy: { value: "예", score: 0.92, wire: "예", ms: 380, cost: 0.0004 }, route: { value: "환불", score: 0.94, wire: "환불", ms: 290, cost: 0.0002 } }, action: { label: "38,000원 환불", status: "환불 완료", via: "결제 도구", logo: pay } },
  { id: "2", title: "돈을 돌려받고 싶어요", text: "지난번에 낸 요금을 환불해 주세요.", source: { name: "고객 문의함", logo: inbox }, wire: "문의 글", results: { amount: { value: "금액", missing: true, wire: "없음", ms: 390, cost: 0.0004 }, twice: { value: "확인 못 함", score: 0.41, wire: "모름", ms: 300, cost: 0.0002 }, policy: { value: "모름", score: 0.38, wire: "모름", ms: 360, cost: 0.0004 }, route: { value: "담당자", score: 0.89, wire: "담당자", ms: 280, cost: 0.0002 } }, action: { label: "김하늘에게 전달", status: "전달 완료", via: "담당자", person: true } },
];

export default function Demo() {
  return <DecisionPipeline steps={steps} runs={runs} labels={labels} />;
}
