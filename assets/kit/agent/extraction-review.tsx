import { useState } from "react";

import { ExtractionReview, type ExtractionReviewLabels, type FailureCase, type ReviewDoc } from "../../react/extraction-review";

const labels: Partial<ExtractionReviewLabels> = {
  title: "추출 확인", empty: "문서가 없습니다", documents: "문서", fromText: "본문에서 찾음", flag: (field) => `${field} 틀림 표시`, right: "올바른 값(아는 경우)",
  lesson: "다음에는 어떻게 해야 하나요?", save: "사례 저장", cancel: "취소", cases: "틀린 사례", avoided: "이후 반복하지 않음",
};
const reasons = [
  { label: "다른 문장을 읽음", lesson: (field: string) => `${field}은(는) 제목과 같은 문장에서 찾습니다.` },
  { label: "형식이 다름", lesson: (field: string) => `${field}의 단위와 형식을 원문과 맞춥니다.` },
];
const docs: ReviewDoc[] = [
  { id: "d1", title: "물류 대행 계약서", short: "계약서", meta: "12쪽", source: { name: "계약 보관함" }, text: "한빛물류와 새벽상점은 2026년 3월 1일부터 36개월 동안 물류 대행 계약을 맺는다. 관할 법원은 서울중앙지방법원으로 한다.", fields: [
    { id: "who", label: "계약 상대", type: "글자", value: "한빛물류", quote: "한빛물류" },
    { id: "from", label: "시작일", type: "날짜", value: "2026-03-01", quote: "2026년 3월 1일" },
    { id: "term", label: "기간", type: "숫자", value: "24개월", quote: "36개월" },
    { id: "id", label: "사업자 번호", type: "글자", value: "확인됨", from: { source: "사업자 조회" } },
  ] },
  { id: "d2", title: "좌석 주문서", short: "주문서", meta: "2쪽", text: "기업용 좌석 240개, 좌석마다 월 54,000원.", fields: [{ id: "seat", label: "좌석", type: "숫자", value: "240", quote: "240개" }] },
];

export default function Demo() {
  const [cases, setCases] = useState<FailureCase[]>([]);
  return <ExtractionReview model={{ id: "reader", name: "계약서 담당", subtitle: "작은 모델" }} docs={docs} cases={cases} reasons={reasons} initialField="term" labels={labels} onSaveCase={(item) => setCases((list) => [...list, item])} />;
}
