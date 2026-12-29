import { useEffect, useMemo, useState } from "react";
import { OutcomeBoard, type OutcomeBoardLabels, type BoardAgent, type BoardProject, type BoardUpdate } from "../../react/outcome-board";

const labels: Partial<OutcomeBoardLabels> = { title: "에이전트와 프로젝트", needsYou: "확인 필요", review: "검토", active: "작업 중", updates: (n) => `소식 ${n}건`, empty: "아직 소식이 없습니다" };
const boardIcons = {
  burst: <svg viewBox="0 0 24 24" fill="none" stroke="#d97757" strokeWidth="2.4" strokeLinecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" /></svg>,
  violet: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#8b5cf6" /><path d="m8 8 1 4.5M13 7.500l1 4.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg>,
  hex: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="m12 2.5 8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5zM12 12l8.2-4.75M12 12v9.5M12 12 3.8 7.25" /></svg>,
  rose: <svg viewBox="0 0 24 24"><rect x="1.5" y="3" width="21" height="18" rx="9" fill="#f43f5e" /><path d="m9 8.5.8 4M14 8l.8 4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg>,
  inbox: <svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill="#2f8bf0" /><path d="M6 7v7M10 6v9M14 6v9M18 7v7M6 18c3.5 2 8.5 2 12 0" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /></svg>,
  code: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m8 6-6 6 6 6M16 6l6 6-6 6" /></svg>,
  plan: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#5b67d8" /><path d="m4 11 9 9M6 6.5 17.5 18M11 4.500l8.5 8.5" stroke="#fff" strokeWidth="1.6" /></svg>,
  design: <svg viewBox="0 0 24 24"><circle cx="8" cy="7" r="5" fill="#f97316" /><circle cx="16" cy="7" r="5" fill="#ec4899" /><circle cx="8" cy="17" r="5" fill="#22c55e" /><circle cx="16" cy="17" r="5" fill="#3b82f6" /></svg>,
};

const boardAgents: BoardAgent[] = [
  { id: "nova", name: "노바", tone: "orange", logo: boardIcons.burst },
  { id: "juno", name: "주노", tone: "purple", logo: boardIcons.violet },
  { id: "atlas", name: "아틀라스", tone: "blue", logo: boardIcons.hex },
  { id: "milo", name: "마일로", tone: "pink", logo: boardIcons.rose },
];

const boardProjects: BoardProject[] = [
  { id: "support", name: "고객 문의함", source: { name: "상담 도구", logo: boardIcons.inbox } },
  { id: "billing", name: "billing-api", source: { name: "저장소", logo: boardIcons.code } },
  { id: "onboarding", name: "첫 사용 안내", source: { name: "일정 도구", logo: boardIcons.plan } },
  { id: "design", name: "디자인 시스템", source: { name: "디자인 도구", logo: boardIcons.design } },
];

const boardOutputs = [
  { id: "replies", name: "답변" },
  { id: "prs", name: "변경 요청" },
  { id: "tickets", name: "할 일" },
  { id: "docs", name: "문서" },
];

const boardUpdates: BoardUpdate[] = [
  { id: "1", agent: "nova", project: "support", output: "replies", ref: "#4812", text: "결제 문의 14건에 답변" },
  { id: "2", agent: "atlas", project: "billing", output: "prs", ref: "#601", text: "환불 금액 반올림 수정" },
  { id: "3", agent: "juno", project: "onboarding", output: "tickets", ref: "ENG-212", text: "가입 작업을 셋으로 나눔" },
  { id: "4", agent: "nova", project: "billing", output: "prs", ref: "#602", text: "결제 이전 코드 작성" },
  { id: "5", agent: "milo", project: "design", output: "docs", ref: "Buttons", text: "버튼 규칙 문서화" },
  { id: "6", agent: "milo", project: "onboarding", output: "docs", ref: "Welcome", text: "시작 목록 문구 고침" },
  { id: "7", agent: "juno", project: "support", output: "tickets", ref: "ENG-219", text: "문의 9건을 가입 문제로 분류" },
  { id: "8", agent: "atlas", project: "design", output: "prs", ref: "#604", text: "색 이름 정리" },
  { id: "9", agent: "nova", project: "support", output: "replies", ref: "#4830", text: "장애 문의에 답변" },
  { id: "10", agent: "atlas", project: "onboarding", output: "prs", ref: "#605", text: "초대 메일 링크 수정" },
  { id: "11", agent: "milo", project: "billing", output: "docs", ref: "v3.2", text: "v3.2 변경 내역 작성" },
  { id: "12", agent: "juno", project: "onboarding", output: "tickets", ref: "ENG-224", text: "중복된 할 일 2건 정리" },
  { id: "13", agent: "atlas", project: "support", output: "prs", ref: "#606", text: "답변 단축키 추가" },
  { id: "14", agent: "milo", project: "design", output: "docs", ref: "Cards", text: "카드 예시 추가" },
];

function useUpdates() {
  const [shown, setShown] = useState(5);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setShown((n) => (n < boardUpdates.length ? n + 1 : 5)), 2400);
    return () => clearInterval(timer);
  }, []);
  const updates = useMemo(() => boardUpdates.slice(0, shown), [shown]);
  const busy = updates.slice(-2).map((update) => update.agent);
  return { updates, agents: boardAgents.map((agent): BoardAgent => ({ ...agent, status: busy.includes(agent.id) ? "active" : "idle" })) };
}

export default function Demo() {
  const [asking, setAsking] = useState(true);
  const projects = boardProjects.map((project) => (asking && project.id === "design" ? { ...project, needs: { agent: "milo", text: "새 버튼 색을 골라 주세요" } } : project));
  return <OutcomeBoard {...useUpdates()} projects={projects} outputs={boardOutputs} onReview={() => setAsking(false)} labels={labels} />;
}
