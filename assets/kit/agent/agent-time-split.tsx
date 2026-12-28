import { AgentTimeSplit, type AgentTimeSplitLabels, type TimeSlice } from "../../react/agent-time-split";

const labels: Partial<AgentTimeSplitLabels> = { title: "오늘 쓴 시간", time: (ms) => { const m = Math.round(ms / 60_000); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`; }, total: (time) => `모두 ${time}` };
const slices: TimeSlice[] = [
  { id: "code", label: "코드 작성", ms: 8_520_000 },
  { id: "test", label: "검사 실행", ms: 4_560_000 },
  { id: "read", label: "자료 읽기", ms: 2_640_000 },
  { id: "wait", label: "승인 대기", ms: 1_860_000, color: "#71717a" },
];

export default function Demo() {
  return <AgentTimeSplit slices={slices} live labels={labels} />;
}
