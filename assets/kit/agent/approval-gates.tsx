import { useState } from "react";
import { ApprovalGates, type ApprovalGate, type ApprovalGatesLabels } from "../../react/approval-gates";

const labels: Partial<ApprovalGatesLabels> = {
  title: "승인 요청", running: "실행 중", empty: "승인 요청이 없습니다.", waitsFor: "기다리는 작업", save: "수정안으로 승인", cancel: "취소", change: "수정", reject: "거절", approve: "승인",
  show: "이 요청 보기", decided: "처리한 요청", states: { approved: "승인함", edited: "수정해서 승인함", rejected: "거절함" },
};
const first: ApprovalGate[] = [
  { id: "mail", agent: "고객 응대", kind: "message", action: "환불 안내 메일 보내기", reason: "고객 12명에게 한 번에 보냅니다", status: "open", at: "오전 10:18", input: "안녕하세요. 중복 결제된 금액을 오늘 안에 환불해 드리겠습니다.", holds: ["문의 종료"] },
  { id: "column", agent: "구현", kind: "file", action: "쓰지 않는 열 삭제", reason: "모든 행을 새 열로 옮긴 뒤입니다", status: "open", at: "오전 10:20", diff: [{ file: "schema.sql", lines: [{ type: "ctx", text: "total integer" }, { type: "del", text: "old_total integer" }] }] },
  { id: "search", agent: "조사", kind: "tool", action: "웹 검색 40회", reason: "요금 비교", status: "approved", at: "오전 9:02", note: "같은 한도로 한 번 더 실행" },
];

export default function Demo() {
  const [gates, setGates] = useState(first);
  return <ApprovalGates gates={gates} task="결제 이전" onDecide={(id, status, note) => setGates((all) => all.map((gate) => (gate.id === id ? { ...gate, status, note } : gate)))} labels={labels} />;
}
