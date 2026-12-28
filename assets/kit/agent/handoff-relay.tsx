import { HandoffRelay, type HandoffRelayLabels, type RelayAgent, type RelayEvent } from "../../react/handoff-relay";

const labels: Partial<HandoffRelayLabels> = { title: "일 넘겨받기", log: "진행 기록", ready: "시작 전", play: "재생", pause: "멈춤", replay: "처음부터", speed: "재생 속도" };
const agents: RelayAgent[] = [
  { id: "plan", name: "계획", role: "일을 나눔" },
  { id: "code", name: "구현", role: "코드를 고침" },
  { id: "review", name: "검토", role: "결과를 확인" },
];
const events: RelayEvent[] = [
  { at: 0, agent: "plan", text: "요청을 작업 3개로 나눔", cost: 0.04 },
  { at: 2_000, agent: "plan", text: "첫 작업을 넘김", to: "code" },
  { at: 5_000, agent: "code", text: "214줄을 고치고 넘김", to: "review", cost: 0.16 },
  { at: 8_000, agent: "review", text: "빈 화면을 고쳐 달라고 돌려보냄", to: "code", note: "작은 수정" },
  { at: 11_000, agent: "code", text: "고쳐서 다시 넘김", to: "review", cost: 0.06 },
  { at: 13_000, agent: "review", text: "승인", end: "approved", cost: 0.04 },
];

export default function Demo() {
  return <HandoffRelay task="바뀐 줄 보기 화면" agents={agents} events={events} labels={labels} />;
}
