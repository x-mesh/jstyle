import { useState } from "react";
import { AgentFleet, type AgentFleetLabels, type FleetAgent } from "../../react/agent-fleet";

const labels: Partial<AgentFleetLabels> = {
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  title: "에이전트", states: { queued: "대기", running: "실행 중", waiting: "확인 필요", done: "완료", failed: "실패", stopped: "멈춤" },
  needYou: (n) => `확인 필요 ${n}건`, failed: (n) => `실패 ${n}건`, total: (cost) => `합계 ${cost}`, steps: (n) => `${n}단계`, details: "자세히",
  approve: "승인", reject: "거절", retry: "다시 시도", dismiss: "닫기", close: "닫기",
};
const now = Date.now();

export default function Demo() {
  const [deploy, setDeploy] = useState<FleetAgent>({ id: "deploy", name: "배포", task: "운영 서버 반영", status: "waiting", cost: 0.12, steps: [{ title: "빌드", status: "done", tool: "npm", took: 42_000 }, { title: "운영 반영", status: "waiting" }] });
  const agents: FleetAgent[] = [
    { id: "release", name: "출시 총괄", task: "요금제 페이지 출시", status: "running", cost: 0.4, started: now - 540_000, children: [{ id: "edit", name: "구현", task: "결제 화면 수정", status: "done", cost: 0.52, started: now - 500_000, ended: now - 200_000 }, deploy] },
    { id: "docs", name: "문서", task: "도움말 갱신", status: "running", cost: 0.21, started: now - 130_000, steps: [{ title: "변경 내용 읽기", status: "done", took: 9_000 }, { title: "도움말 고치기", status: "running" }] },
  ];
  return <AgentFleet agents={agents} defaultOpen="release" ask={{ deploy: "운영 서버에 반영할까요?" }} onResolve={(agent, action) => setDeploy({ ...agent, status: action === "approve" ? "running" : "stopped", started: Date.now() })} labels={labels} />;
}
