import { useState } from "react";
import { HandoverCheck, type HandoverCheckLabels, type Handoff, type HandoffTask } from "../../react/handover-check";

const labels: Partial<HandoverCheckLabels> = { states: { todo: "대기", working: "작업 중", done: "완료", warning: "확인 필요" }, upNext: "다음 작업", addBack: "다시 넣기" };
const agents = [{ id: "build", name: "구현", description: "코드를 고칩니다" }, { id: "test", name: "검증", description: "바뀐 동작을 확인합니다" }, { id: "docs", name: "문서", description: "도움말에 반영합니다" }];

export default function Demo() {
  const [tasks, setTasks] = useState<HandoffTask[]>([{ id: "1", title: "결제 재시도 수정", status: "working", agent: "test" }, { id: "2", title: "초대 메일 문구 정리", status: "todo" }]);
  const [handoffs, setHandoffs] = useState<Handoff[]>([
    { id: "h1", from: "build", to: "test", task: "결제 재시도 수정", items: [{ id: "file", label: "payment.ts", kind: "file" }, { id: "why", label: "중복 요청은 거절", kind: "decision" }, { id: "cmd", label: "오류 재현 방법", lost: true, why: "대화를 요약하면서 빠졌습니다" }] },
  ]);
  return (
    <HandoverCheck
      agents={agents}
      tasks={tasks}
      handoffs={handoffs}
      onRestore={(handoff, item) => setHandoffs((all) => all.map((one) => (one.id === handoff.id ? { ...one, items: one.items.map((x) => (x.id === item.id ? { ...x, lost: false } : x)) } : one)))}
      onAssign={(task, agent) => {
        setTasks((all) => all.map((one) => (one.id === task.id ? { ...one, agent: agent.id } : one)));
        setHandoffs((all) => [...all, { id: `h${all.length + 1}`, from: task.agent ?? "build", to: agent.id, task: task.title, items: [{ id: "result", label: "검사 결과", kind: "note" }] }]);
      }}
      labels={labels}
    />
  );
}
