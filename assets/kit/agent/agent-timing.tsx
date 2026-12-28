import { AgentTiming, type AgentTimingLabels, type TimingHandoff, type TimingParticipant, type TimingSegment } from "../../react/agent-timing";

const labels: Partial<AgentTimingLabels> = { state: { thinking: "생각", tool: "도구 사용", waiting: "대기" }, time: (s) => (s < 60 ? `${Math.round(s)}초` : s % 60 ? `${Math.floor(s / 60)}분 ${Math.round(s % 60)}초` : `${s / 60}분`) };
const participants: TimingParticipant[] = [{ id: "person", name: "김지우", kind: "person" }, { id: "code", name: "구현 담당" }, { id: "review", name: "검토 담당" }];
const segments: TimingSegment[] = [
  { who: "person", state: "tool", start: 0, end: 60, label: "요청 작성" },
  { who: "code", state: "thinking", start: 60, end: 190, label: "코드 읽기" },
  { who: "code", state: "tool", start: 190, end: 330, label: "수정" },
  { who: "review", state: "thinking", start: 330, end: 430, label: "변경 읽기" },
  { who: "review", state: "waiting", start: 430, label: "답 기다림" },
];
const handoffs: TimingHandoff[] = [{ from: "person", to: "code", at: 60, label: "요청 전달" }, { from: "code", to: "review", at: 330, label: "검토 요청" }];

export default function Demo() {
  return <AgentTiming title="주고받은 시간" participants={participants} segments={segments} handoffs={handoffs} now={540} labels={labels} />;
}
