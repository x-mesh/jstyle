import { useState } from "react";
import { AgentCheckpoints, type AgentCheckpointsLabels, type Checkpoint } from "../../react/agent-checkpoints";

const labels: Partial<AgentCheckpointsLabels> = {
  title: "체크포인트",
  count: (n) => `${n}개`,
  attempts: (n) => `시도 ${n}번`,
  attempt: (n) => `${n}번째 시도`,
  running: "실행 중",
  failed: "실패",
  stopped: "멈춤",
  head: "현재",
  files: (n) => `파일 ${n}개`,
  rewind: (title) => `“${title}” 지점으로 되돌리기`,
  replay: "다시 보기",
};
const checkpointIcons = {
  chat: <svg viewBox="0 0 24 24" fill="#8b5cf6"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2" /></svg>,
  code: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6" /></svg>,
  note: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><rect x="3.5" y="2.5" width="17" height="19" rx="2.5" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>,
  design: <svg viewBox="0 0 24 24"><circle cx="8" cy="7" r="5" fill="#f97316" /><circle cx="16" cy="7" r="5" fill="#ec4899" /><circle cx="8" cy="17" r="5" fill="#22c55e" /><circle cx="16" cy="17" r="5" fill="#3b82f6" /></svg>,
  card: <svg viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="3.5" fill="#6366f1" /><path d="M1 9h22" stroke="#fff" strokeWidth="3" /></svg>,
};
const checkpoints: Checkpoint[] = [
  { id: "brief", title: "요청 읽기", icon: checkpointIcons.chat, at: 9_000, cost: 0.02 },
  { id: "page", title: "요금제 페이지 뼈대 만들기", icon: checkpointIcons.code, parent: "brief", at: 30_000, files: 4, cost: 0.06 },
  { id: "copy", title: "요금제 문구 쓰기", icon: checkpointIcons.note, parent: "page", at: 47_000, files: 1, cost: 0.04 },
  { id: "table", title: "요금 표 만들기", icon: checkpointIcons.design, parent: "copy", at: 81_000, files: 3, cost: 0.11 },
  { id: "checkout", title: "외부 결제 화면 연결", icon: checkpointIcons.card, parent: "table", at: 122_000, files: 5, cost: 0.12 },
  { id: "tests", title: "테스트 12건 중 4건 실패", icon: checkpointIcons.code, parent: "checkout", at: 148_000, cost: 0.07, status: "failed" },
  { id: "elements", title: "페이지 안 결제로 바꾸기", icon: checkpointIcons.card, parent: "table", at: 186_000, files: 4, cost: 0.1 },
  { id: "retest", title: "테스트 12건 모두 통과", icon: checkpointIcons.code, parent: "elements", at: 210_000, cost: 0.05 },
  { id: "pr", title: "검토 요청 올리기", icon: checkpointIcons.code, parent: "retest", at: 221_000, cost: 0.04 },
];

export default function Demo() {
  const [head, setHead] = useState<string>();
  return <AgentCheckpoints checkpoints={checkpoints} head={head} replay={700} onRewind={(checkpoint) => setHead(checkpoint.id)} labels={labels} />;
}
