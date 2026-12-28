import { DecisionPipeline, type DecisionPipelineLabels, type PipeRun } from "../../react/decision-pipeline";

const labels: Partial<DecisionPipelineLabels> = {
  previous: "이전 실행", next: "다음 실행", missing: "값 없음", total: "걸린 시간", cost: "비용", steps: "단계",
  time: (ms) => (ms < 1000 ? `${(ms / 1000).toFixed(2)}초` : `${(ms / 1000).toFixed(1)}초`), via: (name) => name,
};
const runs: PipeRun[] = [
  { id: "1", title: "하늘산업", text: "요금 페이지에서 들어온 문의입니다.", source: { name: "문의 양식" }, results: { name: { value: "하늘산업", score: 0.98, ms: 210, cost: 0.0004 }, field: { value: "산업 자동화", score: 0.91, ms: 480, cost: 0.0011 }, crm: { value: "신규", ms: 90, cost: 0 }, owner: { value: "기업 영업", score: 0.87, ms: 150, cost: 0.0002 } }, action: { label: "김하늘에게 배정", status: "배정 완료", via: "순서대로 배정", person: true } },
  { id: "2", title: "이름 없는 문의", source: { name: "문의 양식" }, results: { name: { value: "회사 이름", missing: true, ms: 190, cost: 0.0004 }, field: { value: "교육", score: 0.62, ms: 510, cost: 0.0011 }, crm: { value: "신규", ms: 80, cost: 0 }, owner: { value: "일반 영업", score: 0.7, ms: 140, cost: 0.0002 } }, action: { label: "회사 이름 묻기", status: "메일 보냄", via: "메일" } },
];

export default function Demo() {
  return <DecisionPipeline steps={[{ id: "name", label: "추출", kind: "extract", ask: "회사 이름" }, { id: "field", label: "추정", kind: "infer", ask: "업종" }, { id: "crm", label: "확인", kind: "check", ask: "기존 고객 여부" }, { id: "owner", label: "배정", kind: "route", ask: "담당 팀" }]} runs={runs} labels={labels} />;
}
