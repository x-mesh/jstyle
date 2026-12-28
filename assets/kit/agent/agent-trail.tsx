import { useEffect, useState } from "react";
import { AgentTrail, type AgentTrailLabels, type TrailStep } from "../../react/agent-trail";

const labels: Partial<AgentTrailLabels> = {
  running: "진행 중", approval: "허락 필요", waiting: "확인 필요", failed: "실패", declined: "거절함", done: "완료", pending: "대기", empty: "아직 단계가 없습니다", untitled: "이름 없는 단계",
  earlier: (count) => `이전 단계 ${count}개`, recent: "최근 단계만 보기", more: "하위 단계 보기", fewer: "하위 단계 접기", approve: "허락", decline: "거절",
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분 ${Math.round((ms % 60_000) / 1000)}초`),
};
const trailIcon = (color: string, d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const trailTools = {
  tracker: { name: "이슈 관리", logo: trailIcon("#5e6ad2", "M4 14l6 6M3.5 9l11.5 11.5M6 5l13 13M10.5 3.5l10 10") },
  preview: { name: "미리보기", logo: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4l9.5 16h-19z" /></svg> },
  code: { name: "저장소", logo: trailIcon("currentColor", "m8 6-6 6 6 6M16 6l6 6-6 6") },
  notes: { name: "문서함", logo: trailIcon("currentColor", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3") },
};

function trailAt(t: number, begin: number, answer: { at: number; ok: boolean } | null): TrailStep[] {
  const step = (from: number, to: number) => ({ state: t < from ? "pending" : t < to ? "running" : "done", startedAt: begin + from * 1000, duration: (to - from) * 1000 }) as const;
  const patch = t - 6;
  return [
    { id: "read", title: "오류 보고 읽기", tool: trailTools.tracker, ...step(0, 2) },
    { id: "repeat", title: "오류 재현", tool: trailTools.preview, ...step(2, 6) },
    {
      id: "patch", title: "결제 화면 고치기", tool: trailTools.code, ...step(6, 18),
      status: t < 6 || t >= 18 ? undefined : patch < 3 ? "읽는 중" : patch < 6 ? "고치는 중" : "검사 중",
      substeps: [
        { title: "빈 장바구니에서 멈춤", detail: "cart.ts:142" },
        { title: "조건 1개와 검사 2개 추가", detail: "+18 −3" },
        { title: "전체 검사 실행", detail: `${Math.min(214, Math.max(0, Math.round((patch - 6) * 36)))}/214` },
      ].slice(0, patch < 3 ? 1 : patch < 6 ? 2 : 3),
    },
    { id: "note", title: "변경 안내 쓰기", tool: trailTools.notes, ...step(18, 22) },
    {
      id: "open", title: "변경 요청 올리기", tool: trailTools.code, gate: true, ask: "“빈 장바구니 오류 수정” 요청을 올릴까요? 파일 3개를 고쳤고 검사 214개를 모두 통과했습니다.",
      ...(answer ? (answer.ok ? step(answer.at, answer.at + 3) : { state: "declined" as const }) : { state: t < 22 ? ("pending" as const) : ("waiting" as const) }),
    },
  ];
}

export default function Demo() {
  const [begin, setBegin] = useState(() => Date.now() - 14_000);
  const [now, setNow] = useState(() => Date.now());
  const [answer, setAnswer] = useState<{ at: number; ok: boolean } | null>(null);
  const t = (now - begin) / 1000;
  const over = t > (answer ? answer.at + 8 : 45);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!over) return;
    setAnswer(null);
    setBegin(Date.now());
    setNow(Date.now());
  }, [over]);
  return (
    <div style={{ width: "100%", maxWidth: 360, minHeight: 330 }}>
      <AgentTrail
        title="결제 오류 고치기"
        agent={{ name: "개발 담당", logo: trailIcon("#d97757", "M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4") }}
        steps={trailAt(t, begin, answer)}
        onApprove={() => setAnswer({ at: t, ok: true })}
        onDecline={() => setAnswer({ at: t, ok: false })}
        labels={labels}
      />
    </div>
  );
}
