import { useState } from "react";
import { AgentSteering, type AgentSteeringLabels, type SteerNote } from "../../react/agent-steering";

const labels: Partial<AgentSteeringLabels> = {
  placeholder: "작업 중인 에이전트에게 지시", pause: "잠시 멈춤", resume: "계속", queued: (n) => `전달할 지시 ${n}건`, now: "바로 전달", remove: (note) => `지시 지우기: ${note}`, hint: "Enter 대기 · ⌘Enter 바로 전달",
};

export default function Demo() {
  const [paused, setPaused] = useState(false);
  const [queue, setQueue] = useState<SteerNote[]>([{ id: "1", text: "예전 열은 이전이 끝날 때까지 남겨 두기", picked: "next" }, { id: "2", text: "청구서도 새 표로 옮기기" }]);
  const [sent, setSent] = useState<SteerNote[]>([{ id: "0", text: "12곳 중 8곳 수정함" }]);
  const add = (text: string) => setQueue((all) => [...all, { id: String(Date.now()), text }]);
  const now = (text: string, id?: string) => {
    setQueue((all) => all.filter((note) => note.id !== id));
    setSent((all) => [...all, { id: String(Date.now()), text }]);
  };
  return (
    <AgentSteering
      title="결제 이전"
      agent="구현 담당"
      status={paused ? "paused" : "running"}
      steps={[
        { id: "read", title: "현재 표 읽기", status: "done", duration: 4_000 },
        { id: "move", title: "이전 스크립트 작성", status: "done", duration: 11_000 },
        { id: "edit", title: "결제 조회 수정", status: "active", duration: 38_000, notes: sent },
        { id: "test", title: "테스트 실행", status: "pending" },
      ]}
      queue={queue}
      onQueue={add}
      onInterrupt={now}
      onRemove={(id) => setQueue((all) => all.filter((note) => note.id !== id))}
      onPause={() => setPaused(true)}
      onResume={() => setPaused(false)}
      labels={labels}
    />
  );
}
