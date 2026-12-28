import { ReviewCenter, type ReviewCenterLabels, type ReviewItem } from "../../react/review-center";

const labels: Partial<ReviewCenterLabels> = {
  title: "검토할 일", reviewed: (done, total) => `${total}건 중 ${done}건 검토`, filters: "목록 거르기", filter: { all: "전체", high: "위험 높음", unsure: "확신 낮음" }, queue: "검토 목록", emptyQueue: "남은 일이 없습니다.", empty: "검토할 일이 없습니다.",
  risk: { high: "위험", medium: "주의", low: "낮음" }, unsure: "확신 낮음", skipped: "건너뜀", ago: (ms) => (ms < 60_000 ? "방금" : `${Math.floor(ms / 60_000)}분 전`), fields: "내용", body: "본문", files: "파일", steps: "과정", sources: "자료",
  approve: "승인", edit: "고치기", doneEditing: "고치기 끝", reject: "거절", reasons: ["사실과 다름", "말투", "허용 안 됨", "기타"], reasonsLabel: "거절하는 이유", skip: "건너뛰기", move: "이동", firstFlag: "첫 표시", decided: { approved: "승인함", rejected: "거절함" }, undo: "되돌리기",
};
const now = Date.now();
const items: ReviewItem[] = [
  {
    id: "1", title: "환불 안내 메일", agent: "상담", type: "메일", risk: "high", confidence: 0.58, createdAt: now - 26 * 60_000, reasoning: "주문한 지 40일이 지나 환불 기간을 확인해야 합니다.",
    fields: [{ label: "받는 사람", value: "김하늘" }, { label: "환불 금액", value: ["", { text: "48,000원", note: "배송비가 빠졌는지 확인하세요.", source: "주문 내역" }] }],
    body: ["안녕하세요. 요청하신 환불은 ", { text: "3일 안에", note: "규정에는 영업일 기준 5일로 되어 있습니다.", source: "환불 규정" }, " 처리됩니다."],
  },
  { id: "2", title: "결제 다시 시도 수정", agent: "개발", type: "코드", risk: "medium", confidence: 0.92, createdAt: now - 12 * 60_000, files: [{ path: "결제/다시 시도", added: 1, removed: 1, diff: "@@ -40,3 +40,3 @@\n 주문을 찾는다\n-새 번호를 만든다\n+같은 번호를 쓴다\n 결제를 요청한다" }] },
  { id: "3", title: "도움말 문장 고치기", agent: "문서", type: "문서", risk: "low", confidence: 0.96, createdAt: now - 4 * 60_000, body: "결제에 실패하면 자동으로 세 번까지 다시 시도합니다.", sources: ["도움말", "결제 문서"] },
];

export default function Demo() {
  return <ReviewCenter items={items} labels={labels} />;
}
