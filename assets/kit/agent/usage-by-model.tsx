import { UsageByModel, type UsageByModelLabels, type UsageCompany } from "../../react/usage-by-model";

const number = new Intl.NumberFormat("ko", { notation: "compact", maximumFractionDigits: 1 });
const labels: Partial<UsageByModelLabels> = {
  title: "이번 주 사용량", metrics: { tokens: "토큰", cost: "비용", requests: "요청" }, measure: "보는 기준", change: (percent) => `지난주보다 ${percent}`, empty: "아직 사용량이 없습니다", allModels: "모든 모델", tasksOf: (name) => `${name}에 맡긴 일`,
  kinds: { search: "검색", code: "코드", chat: "대화", writing: "글쓰기" }, value: (n, metric) => (metric === "cost" ? `$${number.format(n)}` : number.format(n)),
};
const companies: UsageCompany[] = [
  { id: "a", name: "제공처 A", color: "#6366f1", models: [
    { id: "a1", name: "큰 모델", usage: { tokens: 18_400_000, cost: 82, requests: 1_240 }, tasks: { code: { tokens: 14_000_000, cost: 63, requests: 900 }, search: { tokens: 4_400_000, cost: 19, requests: 340 } } },
    { id: "a2", name: "작은 모델", usage: { tokens: 6_100_000, cost: 4, requests: 3_480 }, tasks: { chat: { tokens: 6_100_000, cost: 4, requests: 3_480 } } },
  ] },
  { id: "b", name: "제공처 B", color: "#d97757", models: [{ id: "b1", name: "중간 모델", usage: { tokens: 9_800_000, cost: 31, requests: 760 }, tasks: { writing: { tokens: 9_800_000, cost: 31, requests: 760 } } }] },
  { id: "c", name: "사내 서버", color: "#10a37f", models: [{ id: "c1", name: "공개 모델", usage: { tokens: 3_200_000, cost: 1, requests: 410 }, tasks: { search: { tokens: 3_200_000, cost: 1, requests: 410 } } }] },
];

export default function Demo() {
  return <UsageByModel companies={companies} previous={{ tokens: 33_000_000, cost: 131, requests: 5_600 }} labels={labels} />;
}
