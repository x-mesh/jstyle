import { TokenAllowance, type BudgetRun, type TokenAllowanceLabels } from "../../react/token-allowance";

const labels: Partial<TokenAllowanceLabels> = { title: "실행당 토큰", limit: (n) => `한도 ${n}`, average: (n) => `평균 ${n}`, run: (name, tokens, over) => `${name}: ${tokens} 토큰${over ? ", 한도를 넘음" : ""}`, empty: "아직 실행이 없습니다" };
const runs: BudgetRun[] = [
  { id: "1", label: "문의 분류", tokens: 148_000, model: "small" },
  { id: "2", label: "답장 초안", tokens: 264_000, model: "large" },
  { id: "3", label: "링크 요약", tokens: 41_000, model: "small" },
  { id: "4", label: "주간 보고서", tokens: 612_000, model: "large" },
  { id: "5", label: "환불 검토", tokens: 208_000, model: "large" },
  { id: "6", label: "문의 분류", tokens: 152_000, model: "small" },
];

export default function Demo() {
  return <TokenAllowance runs={runs} limit={500_000} models={[{ id: "small", name: "작은 모델", color: "#38bdf8" }, { id: "large", name: "큰 모델", color: "#a78bfa" }]} labels={labels} />;
}
