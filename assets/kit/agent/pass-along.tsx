import { useEffect, useRef, useState } from "react";
import { PassAlong, type PassAlongLabels, type PassMember, type PassStep } from "../../react/pass-along";

const labels: Partial<PassAlongLabels> = {
  title: "일 이어받기", time: (ms) => `${(ms / 1000).toFixed(1)}초`, log: "진행 기록", ready: "시작 전", play: "재생", pause: "멈춤", replay: "처음부터", speed: "재생 속도",
  approved: "승인", failed: "실패", summary: (time, handoffs) => `${time} · 인계 ${handoffs}번`,
};
const icon = (color: string, d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const icons = {
  notes: icon("currentColor", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"),
  files: icon("#16a34a", "M3 6h7l2 2.5h9V19H3z"),
  chat: icon("#d946ef", "M9 4 7 20M17 4l-2 16M4 9h17M3 15h17"),
};
const members: PassMember[] = [
  { key: "intake", name: "접수", duty: "요청 확인", busyWith: "고칠 곳을 찾는 중" },
  { key: "copy", name: "문안", duty: "안내문 작성", busyWith: "안내문을 쓰는 중" },
  { key: "rules", name: "규정", duty: "규정 대조", busyWith: "규정과 대조하는 중" },
  { key: "post", name: "게시", duty: "홈페이지 반영", busyWith: "바뀐 안내문을 올리는 중" },
];
const steps: PassStep[] = [
  { ms: 0, by: "intake", what: "환불 문의 읽기", spent: 0.01 },
  { ms: 1_200, by: "intake", what: "바꿀 문단 2개", next: "copy" },
  { ms: 2_300, by: "copy", what: "현재 안내문 열기", icon: icons.notes, spent: 0.03 },
  { ms: 3_600, by: "copy", what: "안내문 초안", next: "rules", spent: 0.07 },
  { ms: 4_900, by: "rules", what: "환불 규정 3조 확인", icon: icons.files, spent: 0.02 },
  { ms: 6_100, by: "rules", what: "기한이 규정과 다름", next: "copy" },
  { ms: 7_300, by: "copy", what: "환불 기한 7일로 수정", spent: 0.03 },
  { ms: 8_400, by: "copy", what: "고친 안내문", next: "rules" },
  { ms: 9_500, by: "rules", what: "확인한 안내문", next: "post", spent: 0.02 },
  { ms: 10_800, by: "post", what: "홈페이지에 올림", icon: icons.chat },
  { ms: 11_800, by: "post", what: "규정 담당이 확인함", result: "approved" },
];

export default function Demo() {
  const [round, setRound] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const again = () => {
    window.clearTimeout(timer.current);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) timer.current = window.setTimeout(() => setRound((n) => n + 1), 6000);
  };
  return <PassAlong key={round} subject="환불 안내문 수정" members={members} steps={steps} onClose={again} labels={labels} />;
}
