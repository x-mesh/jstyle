import { useState } from "react";

import { acceptSuggestion, SharedEditing, type DocBlock, type DocSuggestion } from "../../react/shared-editing";

const agents = [
  { id: "writer", name: "초안 담당", color: "#2563eb", cost: 420 },
  { id: "checker", name: "사실 확인", color: "#b45309", cost: 180 },
];

export default function Demo() {
  const [doc, setDoc] = useState<{ blocks: DocBlock[]; suggestions: DocSuggestion[] }>({
    blocks: [
      { id: "title", kind: "title", text: "12월 업데이트 안내" },
      { id: "intro", text: "이번 업데이트에서는 결제 재시도와 알림 설정이 달라집니다. 기존 설정은 그대로 유지됩니다." },
      { id: "head", kind: "heading", text: "달라지는 점" },
      { id: "retry", kind: "item", text: "결제에 실패하면 하루 뒤 다시 시도합니다." },
      { id: "alarm", kind: "item", text: "알림은 매주 한 번 모아서 보냅니다." },
    ],
    suggestions: [
      { id: "s1", block: "retry", agent: "checker", at: 9, remove: "하루 뒤", insert: "3일 뒤" },
      { id: "s2", block: "alarm", agent: "writer", at: 4, remove: "매주 한 번", insert: "매주 월요일에" },
    ],
  });
  const [comments, setComments] = useState([{ id: "c1", block: "intro", at: 26, agent: "checker", text: "알림 설정이 언제부터 바뀌는지 날짜가 필요합니다." }]);
  return (
    <SharedEditing
      title="12월 업데이트 안내"
      agents={agents}
      blocks={doc.blocks}
      cursors={{ writer: { block: "intro", at: 14, select: 10, typing: true, doing: "고치는 중" }, checker: { block: "alarm", at: 20 } }}
      suggestions={doc.suggestions}
      onAccept={(one) => setDoc((now) => acceptSuggestion(now.blocks, now.suggestions, one.id))}
      onReject={(one) => setDoc((now) => ({ ...now, suggestions: now.suggestions.filter((s) => s.id !== one.id) }))}
      onAcceptAll={() => setDoc((now) => now.suggestions.reduce((so, one) => acceptSuggestion(so.blocks, so.suggestions, one.id), now))}
      comments={comments}
      onResolveComment={(one) => setComments((now) => now.filter((c) => c.id !== one.id))}
      formatCost={(won) => `${won.toLocaleString("ko-KR")}원`}
      labels={{ present: "문서에 있는 에이전트", follow: "따라가기:", following: "따라가는 중:", away: "문서에 없음", typing: "입력 중", accept: "반영", reject: "거절", acceptAll: "모두 반영", stale: "그사이 글이 바뀜", resolve: "해결", close: "닫기", comment: (name) => `${name}의 댓글`, replace: (before, after) => `“${before}”을(를) “${after}”(으)로` }}
    />
  );
}
