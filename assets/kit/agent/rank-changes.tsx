import { RankChanges } from "../../react/rank-changes";

export default function Demo() {
  return (
    <RankChanges
      model={{ id: "order", name: "순서 다시 매기기", subtitle: "질문과 문서를 함께 읽음" }}
      queries={[
        {
          id: "refund", query: "연간 요금제를 중간에 해지하면 얼마를 돌려받나요?", topK: 2,
          chunks: [
            { id: "price", title: "요금제 안내", snippet: "월간과 연간 요금제의 가격 비교", similarity: 0.82, relevance: 0.34, source: { name: "이용 안내" } },
            { id: "cancel", title: "해지와 환불", snippet: "남은 달만큼 계산해 돌려드립니다", similarity: 0.74, relevance: 0.95, source: { name: "약관" } },
            { id: "case", title: "연간 요금제 환불 사례", snippet: "7개월을 쓰고 해지한 경우", similarity: 0.61, relevance: 0.88, source: { name: "상담 기록" } },
          ],
        },
        {
          id: "invite", query: "팀원을 몇 명까지 초대할 수 있나요?", topK: 1,
          chunks: [
            { id: "role", title: "팀원 권한", snippet: "관리자와 일반 팀원의 차이", similarity: 0.79, relevance: 0.41, source: { name: "이용 안내" } },
            { id: "limit", title: "요금제별 인원", snippet: "팀 요금제는 20명까지", similarity: 0.7, relevance: 0.93, source: { name: "이용 안내" } },
          ],
        },
      ]}
      labels={{ search: "검색", rerank: "다시", cut: (n) => `위 ${n}개만 답에 사용`, chunks: (n) => `문서 ${n}개`, previous: "이전 질문", next: "다음 질문", empty: "아직 찾은 문서가 없음" }}
    />
  );
}
