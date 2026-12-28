import { useEffect, useState } from "react";

import { AgentLoop, type AgentLoopLabels, type LoopArtifact, type LoopBack, type LoopStep } from "../../react/agent-loop";

const labels: Partial<AgentLoopLabels> = {
  iteration: (n) => `${n}번째 시도`,
  status: { queued: "대기", running: "진행 중", done: "완료", failed: "실패" },
  time: (ms) => `${Math.round(ms / 60_000)}분`,
  tokens: (n) => `${n} 토큰`,
  times: (n) => `${n}번`,
  result: { pass: "통과", fail: "실패" },
  artifacts: "결과물",
  kind: { screenshot: "화면", log: "기록" },
  pending: "대기 중",
};
const logos = {
  burst: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#d97757" strokeWidth="2.4" strokeLinecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" /></svg>
  ),
  hex: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="m12 2.5 8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5zM12 12l8.2-4.75M12 12v9.5M12 12 3.8 7.25" /></svg>
  ),
  spark: (
    <svg viewBox="0 0 24 24" fill="#3b82f6"><path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10" /></svg>
  ),
  branch: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="6" cy="5" r="2.5" /><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="8" r="2.5" /><path d="M6 7.5v9M18 10.5c0 4-6 3-11 6" /></svg>
  ),
  browser: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#0d9488" strokeWidth="2.2"><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c3.5 3 3.5 16 0 19M12 2.5c-3.5 3-3.5 16 0 19" /></svg>
  ),
  deploy: (
    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 22.5 21h-21z" /></svg>
  ),
};
const steps: LoopStep[] = [
  { id: "plan", label: "계획", status: "done", logo: logos.burst, summary: "작업을 4개로 나눔", time: 180_000, tokens: 15_000, tools: [{ name: "이슈" }, { name: "문서" }] },
  { id: "build", label: "구현", status: "done", logo: logos.hex, summary: "오류 화면을 추가함", time: 1_260_000, tokens: 130_000, tools: [{ name: "저장소", logo: logos.branch }, { name: "배포", logo: logos.deploy }] },
  { id: "review", label: "검토", status: "running", logo: logos.spark, summary: "변경을 읽는 중", time: 95_000, tokens: 15_000, tools: [{ name: "저장소", logo: logos.branch }, { name: "브라우저", logo: logos.browser }] },
  { id: "security", label: "보안", status: "queued", logo: logos.burst, summary: "차례를 기다림", tools: [{ name: "저장소", logo: logos.branch }] },
];
const loops: LoopBack[] = [
  { from: "review", to: "build", count: 2, label: "수정 요청", reasons: ["만료된 쿠폰이 적용됨", "좁은 화면에서 버튼이 잘림"] },
  { from: "review", to: "plan", count: 1, label: "범위 다시 정하기", reasons: ["환불된 주문도 다루기로 함"] },
  { from: "security", to: "plan", count: 0, label: "취약점 발견" },
];
const artifacts: LoopArtifact[] = [
  { id: "phone", title: "결제 · 375px", kind: "screenshot", preview: "phone", step: "review", status: "pass", logo: logos.browser },
  { id: "desktop", title: "결제 · 1440px", kind: "screenshot", step: "review", status: "pass", logo: logos.browser },
  { id: "log", title: "빌드 기록", kind: "log", step: "build", status: "pass", logo: logos.deploy, lines: ["운영용으로 묶는 중", "✓ 모듈 412개 변환", "checkout.js  84.2 kB", "✓ 3.8초 만에 완료"] },
  { id: "scan", title: "보안 점검 결과", kind: "log", step: "security", logo: logos.branch },
];

/** Stands in for a run that reports its progress. */
function useProgress() {
  const [progress, setProgress] = useState(0.37);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setProgress((p) => (p >= 0.95 ? 0.1 : p + 0.05)), 1200);
    return () => clearInterval(timer);
  }, []);
  return progress;
}

export default function Demo() {
  const progress = useProgress();
  return <AgentLoop title="쿠폰 기능 만들기" iteration={4} steps={steps.map((step) => (step.status === "running" ? { ...step, progress } : step))} loops={loops} artifacts={artifacts} labels={labels} />;
}
