import { useState } from "react";

import { AgentMetroMap, type AgentMetroMapLabels, type MetroLine, type MetroStation } from "../../react/agent-metro-map";

const labels: Partial<AgentMetroMapLabels> = {
  status: { waiting: "허락 필요", failed: "실패", running: "진행 중", done: "완료", idle: "대기" },
  stations: (count) => `단계 ${count}개`, agents: "에이전트", approve: "허락", reject: "거절", at: (agent, station) => `${agent}, ${station} 단계`,
  time: (seconds) => `${Math.floor(seconds / 60)}분 ${seconds % 60}초`,
};
const lines: MetroLine[] = [
  { id: "write", name: "작성", stations: ["plan", "draft", "review", "publish"], at: "review", status: "running", color: "#2563eb", model: "큰 모델" },
  { id: "image", name: "그림", stations: ["plan", "draft", "image", "publish"], at: "image", status: "running", color: "#c2410c", model: "그림 모델" },
];

export default function Demo() {
  const [waiting, setWaiting] = useState(true);
  const stations: MetroStation[] = [
    { id: "plan", label: "계획", col: 0, row: 0, duration: 95, detail: "글의 순서와 분량을 정했습니다." },
    { id: "draft", label: "초안", col: 1, row: 0, duration: 340 },
    { id: "review", label: "검토", col: 2, row: 0, status: waiting ? "waiting" : undefined, detail: "출처가 없는 문장 2개를 그대로 둘지 묻습니다.", tools: [{ name: "맞춤법" }, { name: "출처 확인" }] },
    { id: "image", label: "그림", col: 2, row: 1, detail: "표지 그림 3장을 그리는 중입니다." },
    { id: "publish", label: "발행", col: 3, row: 0 },
  ];
  return <AgentMetroMap title="블로그 글 발행" stations={stations} lines={lines} labels={labels} onApprove={() => setWaiting(false)} onReject={() => setWaiting(false)} />;
}
