import { useState } from "react";
import { SubagentTree, type SubagentTreeLabels, type TreeAgent } from "../../react/subagent-tree";

const labels: Partial<SubagentTreeLabels> = {
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  title: "출시 준비", queued: "대기", running: "실행 중", waiting: "확인 필요", needsYou: "확인 필요", failed: "실패", broke: "실패", done: "완료", stopped: "멈춤",
  approve: "승인", reject: "거절", retry: "다시 시도", dismiss: "닫기", fold: "가지 접기", unfold: "가지 펼치기",
};
const now = Date.now();

export default function Demo() {
  const [migration, setMigration] = useState<TreeAgent>({ id: "migrate", name: "이전 담당", task: "운영 데이터베이스 이전", status: "waiting", ask: "운영 데이터베이스에 적용할까요?", cost: 0.31 });
  const root: TreeAgent = {
    id: "lead", name: "총괄", task: "요금제 페이지 출시", status: "running", cost: 0.84, started: now - 312_000,
    children: [
      { id: "research", name: "조사", task: "경쟁사 요금 비교", status: "done", cost: 0.22, started: now - 300_000, ended: now - 214_000, children: [{ id: "web", name: "웹 검색", status: "done", cost: 0.08 }] },
      { id: "build", name: "구현", task: "결제 화면 수정", status: "running", cost: 0.47, started: now - 120_000, children: [migration] },
    ],
  };
  return <SubagentTree root={root} onResolve={(agent, action) => setMigration({ ...agent, status: action === "approve" ? "running" : "stopped", started: Date.now() })} labels={labels} />;
}
