import { useState } from "react";

import { EditOverlap, type EditOverlapLabels } from "../../react/edit-overlap";

const labels: Partial<EditOverlapLabels> = {
  title: "같이 고치는 파일", files: (n) => `파일 ${n}개`, conflicts: (n) => `겹침 ${n}개`, merge: "합치기", file: "파일", status: { running: "실행 중", done: "완료" }, lines: (from, to) => `${from}~${to}줄`, writing: "쓰는 중…", picked: "선택함",
  none: "겹치는 파일이 없습니다.", ready: "모두 골랐습니다. 합칠 수 있습니다.", waiting: "모두 골랐습니다. 에이전트가 끝나기를 기다립니다.", left: (n) => `골라야 할 파일이 ${n}개 남았습니다.`,
};

export default function Demo() {
  const [merged, setMerged] = useState(false);
  return (
    <>
      <EditOverlap
        agents={[{ id: "code", name: "개발" }, { id: "check", name: "검수" }, { id: "docs", name: "문서" }]}
        files={[
          { path: "결제/다시 시도", edits: [{ agentId: "code", lines: [40, 68], summary: "주문 번호 유지" }, { agentId: "check", lines: [61, 74], summary: "시도 횟수 기록" }] },
          { path: "결제/검사", edits: [{ agentId: "check", lines: [1, 41], summary: "세 번째 시도 검사" }] },
          { path: "문서/결제", edits: [{ agentId: "docs", lines: [12, 30], summary: "다시 시도하는 순서 설명" }] },
        ]}
        labels={labels}
        onMerge={() => setMerged(true)}
      />
      {merged && <p style={{ color: "var(--jk-sub)" }} role="status">합치기를 요청했습니다.</p>}
    </>
  );
}
