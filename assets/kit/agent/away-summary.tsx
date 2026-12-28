import { useState } from "react";
import { AwaySummary, type AwayItem, type AwaySummaryLabels } from "../../react/away-summary";

const labels: Partial<AwaySummaryLabels> = {
  title: "자리를 비운 동안", needsYou: "확인 필요", failed: "실패", done: "완료", decide: "결정", retry: "다시 실행", open: "열기", showMore: (n) => `${n}건 더 보기`, gotIt: "확인했습니다", divider: "자리 비움",
  time: (ms) => `${Math.floor(ms / 3_600_000)}시간 ${Math.floor(ms / 60_000) % 60}분`, since: (clock) => `${clock}부터`,
};
const start = new Date(2026, 0, 5, 9, 10);
const first: AwayItem[] = [
  { id: "move", kind: "needs-you", title: "결제 표 이전 승인", detail: "오후 2시 배포가 기다리고 있습니다" },
  { id: "eval", kind: "failed", title: "밤사이 품질 검사", detail: "40건 중 14건에서 응답 시간 초과" },
  { id: "patch", kind: "done", title: "재시도 오류 수정", detail: "파일 3개, 검사 모두 통과" },
  { id: "mail", kind: "done", title: "고객 문의 22건 분류", detail: "4건은 결제 담당에게 전달" },
];

export default function Demo() {
  const [items, setItems] = useState(first);
  const act = async (id: string, item: AwayItem) => {
    await new Promise((done) => setTimeout(done, 900));
    if (item.kind !== "done") setItems((all) => all.map((one) => (one.id === id ? { ...one, kind: "done", detail: "방금 처리했습니다" } : one)));
  };
  return <AwaySummary since={start} now={new Date(2026, 0, 5, 12, 15)} items={items} onAction={act} labels={labels} />;
}
