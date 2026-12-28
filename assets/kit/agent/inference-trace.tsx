import { InferenceTrace, type InferenceTraceLabels, type TraceStep } from "../../react/inference-trace";

const labels: Partial<InferenceTraceLabels> = { title: "모델 응답 과정", time: (ms) => `${Number((ms / 1000).toFixed(1))}초`, firstToken: "첫 글자까지", tokens: "토큰", speed: "속도", rate: (n) => `초당 ${Math.round(n)}개`, running: "진행 중" };
const steps: TraceStep[] = [
  { id: "load", label: "모델 불러오기", kind: "load", start: 0, end: 1_900, detail: "18GB" },
  { id: "token", label: "글 나누기", kind: "tokenize", start: 1_900, end: 2_100 },
  { id: "prefill", label: "질문 읽기", kind: "prefill", start: 2_100, end: 3_400, detail: "1,842 토큰" },
  { id: "decode", label: "답변 쓰기", kind: "decode", start: 3_400 },
];

export default function Demo() {
  return <InferenceTrace model={{ name: "사내 모델", detail: "30B · 4비트" }} steps={steps} now={7_200} span={10_000} firstToken={3_500} tokens={318} speed={86} labels={labels} />;
}
