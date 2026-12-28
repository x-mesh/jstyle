import { CostWaterfall, type CostStep, type CostWaterfallLabels } from "../../react/cost-waterfall";

const labels: Partial<CostWaterfallLabels> = {
  title: "실행 비용", status: { running: "실행 중", done: "완료", failed: "실패" }, mode: { cost: "비용", tokens: "토큰" }, detail: { agent: ["맡긴 일", "결과"], llm: ["질문", "답변"], tool: ["입력", "출력"] },
  failed: "실패", error: "오류", tokens: (n) => `${n} 토큰`, tokensIn: (n) => `입력 ${n}`, tokensOut: (n) => `출력 ${n}`, steps: (name) => `${name}의 하위 단계`, time: (ms) => `${(ms / 1000).toFixed(1)}초`,
};
const steps: CostStep[] = [
  { id: "plan", name: "계획 세우기", kind: "llm", status: "done", model: "큰 모델", tokensIn: 9_200, tokensOut: 1_800, cost: 0.18, duration: 6_400, input: "결제 재시도 오류를 고칠 계획을 세워 주세요.", output: "중복 방지 키를 다시 넣고 테스트를 추가합니다." },
  { id: "fix", name: "코드 수정", kind: "agent", status: "done", detail: "코드 담당", duration: 48_000, children: [
    { id: "draft", name: "수정안 작성", kind: "llm", status: "done", model: "중간 모델", tokensIn: 18_400, tokensOut: 4_200, cost: 0.12, duration: 21_000 },
    { id: "test", name: "테스트 실행", kind: "tool", status: "failed", duration: 14_000, cost: 0, input: "npm test retry", error: "18개 중 1개 실패" },
    { id: "again", name: "실패한 테스트 수정", kind: "llm", status: "done", model: "중간 모델", tokensIn: 21_000, tokensOut: 1_100, cost: 0.09, duration: 13_000 },
  ] },
  { id: "review", name: "변경 검토", kind: "llm", status: "done", model: "큰 모델", tokensIn: 7_400, tokensOut: 900, cost: 0.14, duration: 7_800 },
];

export default function Demo() {
  return <CostWaterfall steps={steps} task="결제 재시도 오류 수정" defaultOpenId="test" labels={labels} />;
}
