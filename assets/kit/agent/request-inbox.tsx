import { useState } from "react";

import { RequestInbox, type RequestInboxLabels, type AgentTask } from "../../react/request-inbox";

const time: RequestInboxLabels["time"] = (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.round(ms / 60_000)}분`);
const labels: Partial<RequestInboxLabels> = {
  title: "맡긴 일", all: "전체", status: { running: "실행 중", waiting: "확인 필요", done: "완료", failed: "실패" }, tools: (n) => `도구 ${n}개`, sources: (n) => `자료 ${n}개`, ago: (ms) => `${time(ms)} 전`, time,
  approve: "허락", reject: "거절", retry: "다시 시도", open: "열기", board: "카드로 보기", list: "목록으로 보기", empty: "해당하는 일이 없습니다.",
};
const now = Date.now();
const start: AgentTask[] = [
  { id: "1", title: "환불 문의 답변 보내기", description: "답변 12건을 고객에게 보냅니다.", agent: "상담", status: "waiting", tools: 2, steps: [{ time: "10:02", label: "주문 내역 확인" }, { time: "10:06", label: "답변 12건 작성" }] },
  { id: "2", title: "경쟁 제품 가격 조사", agent: "조사", status: "running", startedAt: now - 260_000, sources: 9 },
  { id: "3", title: "주간 매출 정리", agent: "분석", status: "done", elapsed: 420_000, tools: 4 },
  { id: "4", title: "재고 목록 맞추기", description: "창고 서버에 연결하지 못했습니다.", agent: "재고", status: "failed" },
];

export default function Demo() {
  const [tasks, setTasks] = useState(start);
  const set = (id: string, status: AgentTask["status"]) => setTasks((list) => list.map((task) => (task.id === id ? { ...task, status, startedAt: Date.now() } : task)));
  return <RequestInbox tasks={tasks} labels={labels} onApprove={(task) => set(task.id, "running")} onReject={(task) => set(task.id, "failed")} onRetry={(task) => set(task.id, "running")} />;
}
