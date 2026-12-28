import { AgentActivityLog, type ActivityEntry } from "../../react/agent-activity-log";

const at = (minute: number) => new Date(2026, 0, 5, 10, minute).getTime();
const agents = [
  { id: "plan", name: "기획" },
  { id: "test", name: "시험" },
  { id: "maya", name: "Maya", person: true },
];
const entries: ActivityEntry[] = [
  { id: "1", kind: "edit", agent: "plan", action: "수정", chip: { label: "pricing.tsx" }, at: at(1) },
  { id: "2", kind: "test", agent: "test", thread: "qa", action: "테스트 실행", badge: "12건 중 4건 실패", status: "failed", at: at(2) },
  { id: "3", kind: "message", agent: "maya", action: "메모", quote: "연간 요금을 먼저 봐 주세요", at: at(3) },
  { id: "4", kind: "test", agent: "test", thread: "qa", action: "다시 실행", badge: "모두 통과", at: at(4) },
  { id: "5", kind: "edit", agent: "plan", action: "결과 합침", merges: ["qa"], at: at(5) },
  { id: "6", kind: "ask", agent: "plan", action: "배포 승인 요청", at: at(6) },
];

export default function Demo() {
  return (
    <AgentActivityLog
      title="실행 기록"
      subtitle="요금제 페이지"
      agents={agents}
      entries={entries}
      replay={800}
      maxHeight={380}
      onAnswer={(entry, answer) => console.log(entry.id, answer)}
      labels={{ approve: "승인", notNow: "나중에", approved: "승인함", replay: "다시 재생", entries: "실행 기록 목록", count: (n) => `${n}건` }}
    />
  );
}
