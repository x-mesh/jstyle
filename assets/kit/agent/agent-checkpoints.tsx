import { useState } from "react";
import { AgentCheckpoints, type AgentCheckpointsLabels, type Checkpoint } from "../../react/agent-checkpoints";

const labels: Partial<AgentCheckpointsLabels> = { title: "체크포인트", count: (n) => `${n}개`, running: "실행 중", stopped: "멈춤", head: "현재", rewind: (title) => `${title} 지점으로 되돌리기` };
const checkpoints: Checkpoint[] = [
  { id: "read", title: "코드 읽기", at: 12_000, cost: 0.04 },
  { id: "schema", title: "스키마 수정", parent: "read", at: 48_000, files: 2, cost: 0.11 },
  { id: "first", title: "조회 코드 1차", parent: "schema", at: 96_000, files: 6, cost: 0.19, status: "failed" },
  { id: "second", title: "조회 코드 2차", parent: "schema", at: 151_000, files: 4, cost: 0.16 },
  { id: "test", title: "테스트 실행", parent: "second", at: 188_000, cost: 0.05, status: "running" },
];

export default function Demo() {
  const [head, setHead] = useState("test");
  return <AgentCheckpoints checkpoints={checkpoints} head={head} task="결제 모듈 옮기기" onRewind={(checkpoint) => setHead(checkpoint.id)} labels={labels} />;
}
