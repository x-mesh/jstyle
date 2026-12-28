import { ReasoningSummary, type ReasoningSummaryLabels } from "../../react/reasoning-summary";

const time = (ms: number) => (ms < 60_000 ? `${(ms / 1000).toFixed(1)}초` : `${Math.floor(ms / 60_000)}분 ${Math.floor((ms % 60_000) / 1000)}초`);
const labels: Partial<ReasoningSummaryLabels> = {
  running: "추론 중", done: "추론 완료", soFar: (value) => `지금까지 ${value}`, sources: (n) => `출처 ${n}개`, moreSources: (n) => `외 ${n}개`, bar: (value) => `단계별 시간, 모두 ${value}`, steps: "단계",
  kinds: { search: "검색", analyze: "분석", code: "코드", test: "테스트", plan: "계획", tool: "도구" }, effort: { low: "낮음", medium: "보통", high: "높음", max: "최대" },
  effortLabel: "추론 강도", provider: "제공", tokens: "토큰", tokensIn: (n) => `입력 ${n}`, tokensOut: (n) => `출력 ${n}`, cost: "비용", time,
};

export default function Demo() {
  return (
    <ReasoningSummary
      defaultOpen
      models={[
        { id: "small", name: "소형 모델", role: "자료 조사", effort: "low", provider: "사내 서버", tokens: { input: 18_200, output: 1_400 }, cost: 0.02 },
        { id: "large", name: "대형 모델", role: "설계와 수정", effort: "high", provider: "외부 서비스", tokens: { input: 42_000, output: 6_100 }, cost: 0.31 },
      ]}
      sources={[{ name: "결제 문서", detail: "재시도 규칙" }, { name: "장애 기록", detail: "중복 결제 3건" }]}
      sourceCount={4}
      steps={[
        { id: "1", kind: "search", label: "재시도 코드 찾기", model: "small", ms: 1_800 },
        { id: "2", kind: "analyze", label: "재시도 방법 세 가지 비교", model: "small", ms: 3_300 },
        { id: "3", kind: "code", label: "결제 요청 수정", model: "large", ms: 5_100 },
        { id: "4", kind: "test", label: "결제 테스트 실행", model: "large", ms: 2_200 },
      ]}
      labels={labels}
    />
  );
}
