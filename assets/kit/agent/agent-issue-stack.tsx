import { AgentIssueStack, type AgentIssue, type AgentIssueStackLabels } from "../../react/agent-issue-stack";

const labels: Partial<AgentIssueStackLabels> = {
  priority: { urgent: "긴급", high: "높음", medium: "보통", low: "낮음" }, users: "명이 겪음", working: (name) => `${name} 담당이 고치는 중`, previous: "이전 문제", next: "다음 문제", position: (at, total) => `${at} / ${total}`,
};
const issues: AgentIssue[] = [
  { id: "1", title: "결제 버튼을 두 번 눌러야 함", text: "첫 번째로 누르면 화면만 깜빡이고 결제가 시작되지 않습니다.", ref: { kind: "pr", label: "수정안 482" }, time: "12분 전", priority: "urgent", users: 1_240, diff: { add: 18, del: 6 }, owner: { id: "dev", name: "개발", color: "#2563eb", working: true } },
  { id: "2", title: "주소가 한 줄로 잘려 보임", text: "긴 주소의 동과 호수가 보이지 않습니다.", ref: { kind: "branch", label: "주소 화면" }, time: "1시간 전", priority: "high", users: 86, owner: { id: "ui", name: "화면", color: "#7c3aed" } },
  { id: "3", title: "주문 메일의 날짜가 하루 늦음", ref: { kind: "merged", label: "수정안 479" }, time: "어제", priority: "low", users: 9, owner: { id: "mail", name: "메일", color: "#0f766e" } },
];

export default function Demo() {
  return <AgentIssueStack issues={issues} label="고칠 문제" labels={labels} />;
}
