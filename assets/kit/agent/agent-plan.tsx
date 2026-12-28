import { useState } from "react";
import { AgentPlan } from "../../react/agent-plan";

const labels = {
  time: (ms: number) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  steps: "계획 단계",
  review: "검토",
  running: "실행 중",
  done: "완료",
  newStep: "새 단계",
  stepTitle: (n: number) => `${n}단계 제목`,
  moveUp: "위로",
  moveDown: "아래로",
  remove: "단계 삭제",
  add: "단계 추가",
  retry: "여기부터 다시",
  run: "실행",
  runAgain: "다시 실행",
  cancel: "취소",
};

export default function Demo() {
  const [failed, setFailed] = useState(true);
  return (
    <>
      <AgentPlan
        title="결제 모듈 이전"
        estimate="약 2분"
        defaultSteps={[
          { id: "1", title: "스키마 읽기" },
          { id: "2", title: "이전 스크립트 작성", detail: "테이블 3개" },
        ]}
        labels={labels}
      />
      <AgentPlan
        title="결제 모듈 이전"
        status="running"
        steps={[
          { id: "1", title: "스키마 읽기", status: "done", duration: "12s" },
          { id: "2", title: "스크립트 작성", tool: "edit", status: "done", duration: "41s" },
          failed
            ? { id: "3", title: "테스트", status: "error", error: "12건 중 1건 실패" }
            : { id: "3", title: "테스트", status: "running" },
          { id: "4", title: "배포" },
        ]}
        onRetry={() => setFailed(false)}
        labels={labels}
      />
    </>
  );
}
