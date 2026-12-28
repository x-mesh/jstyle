import { useState } from "react";

import { AgentIsland, type AgentIslandLabels, type IslandStatus } from "../../react/agent-island";

const labels: Partial<AgentIslandLabels> = {
  status: { idle: "대기", working: "일하는 중", paused: "멈춤", done: "완료" }, close: "닫기", pause: "멈춤", resume: "계속", stop: "중지", empty: "아직 단계가 없습니다",
};

export default function Demo() {
  const [status, setStatus] = useState<IslandStatus>("working");
  return (
    <AgentIsland
      agent={{ id: "report", name: "보고서", color: "#7c3aed" }}
      label="에이전트"
      status={status}
      progress={0.6}
      elapsed={162}
      summary="중지했습니다"
      steps={[
        { id: "1", kind: "search", label: "매출 자료 찾기", detail: "4건" },
        { id: "2", kind: "read", label: "지난달 보고서 읽기", detail: "12쪽" },
        { id: "3", kind: "write", label: "요약 쓰는 중" },
      ]}
      labels={labels}
      onPauseChange={(paused) => setStatus(paused ? "paused" : "working")}
      onStop={() => setStatus("done")}
    />
  );
}
