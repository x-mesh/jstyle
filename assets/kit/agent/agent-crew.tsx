import { useEffect, useState } from "react";

import { AgentCrew, type AgentCrewLabels, type CrewAgent, type CrewHandoff } from "../../react/agent-crew";

const labels: Partial<AgentCrewLabels> = {
  project: "프로젝트", working: (n) => `실행 중 ${n}`, needYou: (n) => `확인 필요 ${n}`, agents: (n) => `전체 ${n}`,
  status: { active: "실행 중", idle: "대기", paused: "멈춤", waiting: "확인 필요", done: "완료", failed: "실패" },
  task: "맡은 일", model: "모델", usage: "사용량", tools: "도구", steer: "지시", time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.round(ms / 60_000)}분`), cost: (won) => `${Math.round(won).toLocaleString("ko-KR")}원`, tokens: (used, limit) => `토큰 ${used} / ${limit}`,
  placeholder: "메시지 보내기", messageTo: (name) => `${name}에게 메시지`, send: "보내기",
  actions: { pause: "멈춤", stop: "중지", resume: "계속", approve: "허락", decline: "거절", retry: "다시 시도" },
};
const start = Date.now() - 9 * 60_000;
const crew: CrewAgent = {
  id: "lead", name: "총괄", model: "큰 모델", status: "active", activity: "결과를 모으는 중", context: 0.42, contextLimit: 200_000, task: "이번 주 배포 준비를 마칩니다", started: start, cost: 1_240,
  children: [
    { id: "code", name: "개발", model: "큰 모델", status: "active", activity: "결제 오류를 고치는 중", context: 0.83, contextLimit: 200_000, tools: [{ name: "파일 편집" }, { name: "명령 실행" }], started: start, cost: 860 },
    { id: "check", name: "검수", model: "작은 모델", status: "waiting", activity: "배포해도 되는지 묻는 중", context: 0.31, contextLimit: 100_000, started: start, cost: 120 },
    { id: "docs", name: "문서", model: "작은 모델", status: "idle", activity: "변경 내역을 정리했습니다", context: 0.12, contextLimit: 100_000, last: { from: "총괄", text: "변경 내역 정리" } },
  ],
};
const path = [["lead", "code"], ["code", "check"], ["check", "docs"], ["docs", "lead"]];

export default function Demo() {
  const [handoffs, setHandoffs] = useState<CrewHandoff[]>([]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setHandoffs((list) => [...list.slice(-3), { id: String(Date.now()), from: path[Math.floor(Date.now() / 3000) % 4][0], to: path[Math.floor(Date.now() / 3000) % 4][1] }]), 3000);
    return () => clearInterval(timer);
  }, []);
  return <AgentCrew title="배포 준비" root={crew} handoffs={handoffs} labels={labels} onSteer={() => {}} />;
}
