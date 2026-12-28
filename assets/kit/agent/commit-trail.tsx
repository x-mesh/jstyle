import { useState } from "react";

import { CommitTrail, type CommitTrailLabels, type TrailCommit } from "../../react/commit-trail";

const labels: Partial<CommitTrailLabels> = {
  title: "커밋", empty: "아직 커밋이 없습니다", committing: "커밋하는 중", untitled: "제목 없음", copy: "복사", copied: "복사됨", with: "함께:", now: "방금",
  ago: (ms) => (ms < 3_600_000 ? `${Math.floor(ms / 60_000)}분 전` : ms < 86_400_000 ? `${Math.floor(ms / 3_600_000)}시간 전` : `${Math.floor(ms / 86_400_000)}일 전`),
  switchBranch: "브랜치 바꾸기", file: "파일", branch: "브랜치", commits: (n) => `커밋 ${n}개`, files: (n) => `파일 ${n}개`, landed: (who, message) => `${who}: ${message}`,
};
const kinds = { fix: { label: "수정" }, test: { label: "테스트" }, merge: { label: "병합" }, docs: { label: "문서" }, feat: { label: "기능" } };
const coder = { name: "개발", agent: true, color: "#7c3aed" };
const start = Date.now();
const commits: TrailCommit[] = [
  { id: "f41c9ab", message: "fix: 다시 시도할 때 주문 번호 유지", kind: "fix", author: coder, coAuthor: { name: "김서연" }, time: start - 4 * 60_000, files: 2, added: 36, removed: 3, body: "주소가 바뀌면 주문 번호가 빠지던 문제를 고쳤습니다." },
  { id: "9b02e7d", message: "test: 세 번째 시도 확인", kind: "test", author: { name: "검수", agent: true, color: "#0f766e" }, time: start - 25 * 60_000, files: 1, added: 41, removed: 2 },
  { id: "c7730fe", message: "merge: 요청 횟수 제한", kind: "merge", author: { name: "박민수" }, time: start - 3 * 3_600_000, tag: "v2.14.0", files: 4, added: 53, removed: 7, commits: [
    { id: "a1f00c2", message: "feat: 1분마다 횟수 세기", kind: "feat", author: coder, files: 2, added: 28, removed: 6 },
    { id: "b83d415", message: "docs: 대기 시간 안내", kind: "docs", author: { name: "박민수" }, files: 2, added: 25, removed: 1 },
  ] },
];

export default function Demo() {
  const [branch, setBranch] = useState("fix/retry");
  return <CommitTrail commits={branch === "main" ? commits.slice(2) : commits} branches={["fix/retry", "main"]} branch={branch} onBranchChange={setBranch} defaultOpen="f41c9ab" kinds={kinds} locale="ko-KR" labels={labels} />;
}
