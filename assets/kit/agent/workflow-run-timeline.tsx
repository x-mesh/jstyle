import { useState } from "react";
import { WorkflowRunTimeline, type WorkflowRunTimelineLabels } from "../../react/workflow-run-timeline";

const labels: Partial<WorkflowRunTimelineLabels> = {
  time: (ms) => (ms < 3_600_000 ? `${Math.round(ms / 60_000)}분` : `${Math.round(ms / 3_600_000)}시간`),
  title: "신규 문의 처리", now: "지금", earlier: "이전", later: "다음", empty: "이 기간에 실행이 없습니다.",
  kinds: { trigger: "시작", lookup: "조회", agent: "에이전트", approval: "승인", action: "처리", wait: "대기", record: "기록" },
  runs: (n) => `실행 ${n}건`, needYou: (n) => `확인 필요 ${n}건`, failed: (n) => `실패 ${n}건`, nextIn: (time) => `다음 실행 ${time} 뒤`,
};
const HOUR = 3_600_000;
const now = Date.now();
const at = (hours: number) => now + hours * HOUR;

export default function Demo() {
  const [shift, setShift] = useState(0);
  return (
    <WorkflowRunTimeline
      from={at(-6 + shift)}
      to={at(2 + shift)}
      onShift={(direction) => setShift((hours) => hours + direction * 2)}
      labels={labels}
      locale="ko-KR"
      runs={[
        { id: "a", label: "김하늘", subject: "환불 문의", phases: [{ id: "1", kind: "lookup", title: "주문 조회", start: at(-5.5), end: at(-4.6), status: "done" }, { id: "2", kind: "agent", title: "답변 작성", start: at(-4.6), end: at(-2.4), status: "done" }, { id: "3", kind: "record", title: "기록", start: at(-2.4), end: at(-1.4), status: "done" }] },
        { id: "b", label: "이바다", subject: "요금제 변경", phases: [{ id: "1", kind: "agent", title: "조건 확인", start: at(-3), end: at(-1.2), status: "done" }, { id: "2", kind: "approval", title: "할인 승인", start: at(-1.2), status: "waiting" }] },
        { id: "c", label: "박나무", subject: "연동 오류", phases: [{ id: "1", kind: "action", title: "재전송", start: at(-4), end: at(-2.8), status: "failed" }] },
        { id: "d", label: "주간 점검", scheduled: true, phases: [{ id: "1", kind: "trigger", title: "점검", start: at(0.8), end: at(1.7), status: "pending" }] },
      ]}
    />
  );
}
