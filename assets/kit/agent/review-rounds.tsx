import { useState } from "react";
import { ReviewRounds, type ReviewRound, type ReviewRoundsLabels } from "../../react/review-rounds";

const labels: Partial<ReviewRoundsLabels> = {
  title: "스스로 고쳐 쓰기", passed: "통과", stopped: "횟수 다 씀", running: "진행 중", writing: "쓰는 중", reviewing: "검토 중", rounds: "회차", round: (n, name) => `${n}회차 · ${name}`, target: (score) => `목표 ${score}점`, progress: (round, total, left) => `${total}회 중 ${round}회차${left > 0 ? ` · ${left}회 남음` : ""}`, done: (n) => `${n}회 끝남`, spiral: (total, done) => `${total}회 중 ${done}회 끝남`,
};
const written: ReviewRound[] = [
  { id: "1", draft: "첫 초안", critique: "가격이 어떻게 정해지는지 빠졌습니다.", score: 62 },
  { id: "2", draft: "가격 기준을 더함", critique: "질문 답변 부분이 아직 딱딱합니다.", score: 78 },
];
const last: ReviewRound = { id: "3", draft: "질문 답변을 다시 쓰는 중" };

export default function Demo() {
  const [phase, setPhase] = useState<"writing" | "reviewing" | "done">("writing");
  return (
    <div style={{ display: "grid", gap: 12, width: "100%" }}>
      <ReviewRounds task="요금 안내 글" maxRounds={4} writer={{ id: "w", name: "글쓴이" }} critic={{ id: "c", name: "검토자" }} rounds={[...written, phase === "done" ? { ...last, phase, critique: "처음 보는 사람도 이해할 수 있습니다.", score: 88 } : { ...last, phase }]} labels={labels} />
      <button type="button" className="jk-btn" style={{ justifySelf: "start" }} onClick={() => setPhase(phase === "writing" ? "reviewing" : phase === "reviewing" ? "done" : "writing")}>다음 상태</button>
    </div>
  );
}
