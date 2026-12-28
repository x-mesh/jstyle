import { useEffect, useRef, useState } from "react";
import { HandoffRelay, type HandoffRelayLabels, type RelayAgent, type RelayEvent } from "../../react/handoff-relay";

const labels: Partial<HandoffRelayLabels> = {
  title: "일 넘겨받기", time: (ms) => `${(ms / 1000).toFixed(1)}초`, log: "진행 기록", ready: "시작 전", play: "재생", pause: "멈춤", replay: "처음부터", speed: "재생 속도",
  approved: "승인", failed: "실패", summary: (time, handoffs) => `${time} · 인계 ${handoffs}번`,
};
const relayIcon = (color: string, d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const relayLogos = {
  tracker: relayIcon("#5e6ad2", "M4 14l6 6M3.5 9l11.5 11.5M6 5l13 13M10.5 3.5l10 10"),
  notes: relayIcon("currentColor", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"),
  files: relayIcon("#16a34a", "M3 6h7l2 2.5h9V19H3z"),
  chat: relayIcon("#d946ef", "M9 4 7 20M17 4l-2 16M4 9h17M3 15h17"),
};
const relayAgents: RelayAgent[] = [
  { id: "triage", name: "분류 담당", role: "요청 배정", doing: "요청을 나누는 중" },
  { id: "research", name: "조사 담당", role: "자료 분석", doing: "문의를 읽는 중" },
  { id: "write", name: "글쓰기 담당", role: "초안 작성", doing: "초안을 쓰는 중" },
  { id: "review", name: "검토 담당", role: "최종 승인", doing: "초안을 확인하는 중" },
];
const relayEvents: RelayEvent[] = [
  { at: 0, agent: "triage", text: "요청 읽기", cost: 0.02 },
  { at: 1_100, agent: "triage", text: "2분기 고객 문의", to: "research" },
  { at: 2_000, agent: "research", text: "문의 412건 가져옴", logo: relayLogos.tracker, cost: 0.06 },
  { at: 3_300, agent: "research", text: "이유별로 묶음", cost: 0.09 },
  { at: 4_700, agent: "research", text: "주요 원인 3가지", to: "write" },
  { at: 5_700, agent: "write", text: "원인 3가지 정리", logo: relayLogos.notes, cost: 0.08 },
  { at: 6_800, agent: "write", text: "출처 표시", logo: relayLogos.files },
  { at: 8_000, agent: "write", text: "초안 1판 첨부", to: "review" },
  { at: 9_100, agent: "review", text: "수치 하나가 빠짐", to: "write", cost: 0.04 },
  { at: 10_400, agent: "write", text: "수치 추가", to: "review", cost: 0.03 },
  { at: 11_500, agent: "review", text: "공유방에 올림", logo: relayLogos.chat, cost: 0.05 },
  { at: 12_500, agent: "review", text: "검토 담당이 확인함", end: "approved" },
];

export default function Demo() {
  const [round, setRound] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const again = () => {
    window.clearTimeout(timer.current);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) timer.current = window.setTimeout(() => setRound((n) => n + 1), 6000);
  };
  return <HandoffRelay key={round} task="2분기 문의에서 해지 이유 정리" agents={relayAgents} events={relayEvents} onFinish={again} labels={labels} />;
}
