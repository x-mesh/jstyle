import { useState } from "react";

import { FoundIssues, type FoundIssuesLabels } from "../../react/found-issues";

const labels: Partial<FoundIssuesLabels> = {
  critical: "심각", warning: "주의", note: "참고", failed: "실패", idle: "대기", count: (n) => `발견 ${n}건`, all: (n) => `${n}건 모두 보기`, latest: "최근 것만 보기",
  ago: (ms) => (ms < 60_000 ? "방금" : `${Math.floor(ms / 60_000)}분 전`),
};
const now = Date.now();

export default function Demo() {
  const [opened, setOpened] = useState("");
  return (
    <>
      <FoundIssues
        title="출시 전 점검"
        now={now}
        rows={3}
        agents={[
          { id: "safe", name: "보안", step: "비밀번호 저장 방식 확인", done: 14, total: 20 },
          { id: "speed", name: "속도", step: "첫 화면 측정", done: 8, total: 8 },
          { id: "read", name: "읽기 쉬움", step: "글자 대비 확인을 마치지 못함", done: 3, total: 9, status: "failed" },
        ]}
        findings={[
          { id: "1", agentId: "safe", title: "로그인 시도 횟수에 제한이 없음", severity: "critical", location: "로그인 화면", at: now - 40_000 },
          { id: "2", agentId: "speed", title: "첫 화면 사진이 4MB임", severity: "warning", location: "첫 화면", at: now - 180_000 },
          { id: "3", agentId: "read", title: "회색 글자가 배경과 비슷함", severity: "warning", location: "주문 내역", at: now - 420_000 },
          { id: "4", agentId: "speed", title: "쓰지 않는 글꼴이 있음", severity: "note", at: now - 600_000 },
        ]}
        labels={labels}
        onOpen={(finding) => setOpened(finding.location ? `${finding.location}: ${finding.title}` : finding.title)}
      />
      {opened && <p style={{ color: "var(--jk-sub)" }} role="status">선택함 · {opened}</p>}
    </>
  );
}
