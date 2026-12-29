import { useState } from "react";
import { MemoryLinks, type Memory, type MemoryLinksLabels, type MemoryTool } from "../../react/memory-links";

const labels: Partial<MemoryLinksLabels> = {
  count: (memories, tools) => `기억 ${memories}개 · 도구 ${tools}개`, using: (tool) => `${tool} 쓰는 중`, recalling: (n) => `기억 ${n}개 떠올리는 중`, addTo: (agent) => `${agent}에 도구 추가`, more: (n) => `${n}개 더 보기`, via: (tool) => `출처: ${tool}`, open: "열기", uses: (n) => `${n}번 사용`, calls: (n) => `${n}번 호출`,
  ago: (ms) => (ms < 3_600_000 ? `${Math.floor(ms / 60_000)}분 전` : `${Math.floor(ms / 3_600_000)}시간 전`), date: (ms) => new Date(ms).toLocaleDateString("ko", { month: "long", day: "numeric" }), enabled: "사용", forget: "지우기", add: "추가", close: "닫기", drop: "파일을 놓거나 눌러서 고르기",
};
const now = Date.now();
const day = 86_400_000;
const first: Memory[] = [
  { id: "deploy", text: "금요일 오후에는 배포하지 않음", source: "팀 규칙", learned: now - 40 * day, uses: 18, related: ["rollback"] },
  { id: "rollback", text: "되돌리기 스크립트는 infra 저장소에 있음", source: "인계 문서", via: "docs", learned: now - 12 * day, uses: 4 },
  { id: "old", text: "주간 보고서는 금요일에 보냄", source: "대화", learned: now - 90 * day, uses: 31 },
  { id: "new", text: "주간 보고서는 목요일에 보냄", source: "대화", replaces: "old", learned: now - 2 * day, uses: 1 },
];
const catalog: MemoryTool[] = [{ id: "calendar", name: "팀 일정", access: "읽기", scope: "회의와 배포 일정" }];

export default function Demo() {
  const [memories, setMemories] = useState(first);
  const [tools, setTools] = useState<MemoryTool[]>([
    { id: "logs", name: "로그 검색", access: "읽기", scope: "운영 서버", used: now - 18 * 60_000, calls: 42 },
    { id: "docs", name: "사내 문서", access: "읽기", scope: "플랫폼 팀 문서", used: now - 5 * 3_600_000, calls: 9 },
  ]);
  return (
    <MemoryLinks
      title="운영 도우미가 아는 것"
      agent={{ id: "ops", name: "운영 도우미", subtitle: "대기 중" }}
      memories={memories}
      tools={tools}
      now={now}
      onToggle={() => {}}
      onForget={(memory) => setMemories((all) => all.filter((m) => m.id !== memory.id))}
      catalog={catalog.filter((tool) => !tools.some((t) => t.id === tool.id))}
      onAddTool={(tool) => setTools((all) => [...all, tool])}
      labels={labels}
    />
  );
}
