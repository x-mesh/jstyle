import { useEffect, useRef, useState } from "react";

import { AgentPlan, type PlanLabels, type PlanStep } from "../../react/agent-plan";

const seconds = (s: number) => `${s.toFixed(1)}초`;
const labels: Partial<PlanLabels> = {
  plan: "계획",
  steps: (n) => `${n}단계`,
  stepTime: (ms) => seconds(ms / 1000),
  time: (ms) => `${Math.round(ms / 1000)}초`,
  hint: "끌어서 순서 변경 · 두 번 눌러 이름 변경",
  move: (n) => `${n}단계 옮기기: 끌거나 위아래 방향키 누르기`,
  moved: (title, n, total) => `${title}: ${total}단계 중 ${n}단계`,
  rename: (n) => `${n}단계 이름 변경`,
  remove: (n) => `${n}단계 삭제`,
  add: "단계 추가",
  retry: "여기부터 다시",
  run: "계획 실행",
  runAgain: "다시 실행",
  cancel: "취소",
  running: "실행 중",
  progress: (n, total) => `${total}단계 중 ${n}단계`,
  stopped: "멈춤",
  failedAt: (n) => `${n}단계 실패`,
  done: "완료",
  status: { pending: "대기", running: "실행 중", done: "완료", error: "실패" },
};
const plan: PlanStep[] = [
  { id: "1", title: "3분기 매출 가져오기", detail: "월별 매출과 유지율", tool: "매출 조회" },
  { id: "2", title: "출시한 기능 정리", detail: "출시 목록과 사용 현황", tool: "이슈 검색" },
  { id: "3", title: "이사회 보고서 초안 쓰기", detail: "성과, 위험, 요청을 한 장으로", tool: "문서 작성" },
  { id: "4", title: "지표 슬라이드 만들기", detail: "보고 양식에 맞춘 그래프 6개", tool: "슬라이드 만들기" },
  { id: "5", title: "검토할 사람에게 초안 보내기", tool: "메일 초안" },
];

/** Stands in for the agent: runs the steps in turn, and the fourth fails the first time. */
function usePlanRun(initial: PlanStep[], seconds: (s: number) => string, error: string) {
  const [steps, setSteps] = useState(initial);
  const [status, setStatus] = useState<"draft" | "running" | "done">("draft");
  const failed = useRef(false);
  useEffect(() => {
    const at = steps.findIndex((step) => step.status === "running");
    if (status !== "running" || at < 0) return;
    const took = 1100 + ((at * 370) % 600);
    const timer = setTimeout(() => {
      const fail = at === 3 && !failed.current;
      if (fail) failed.current = true;
      setSteps(steps.map((step, i) =>
        i === at ? (fail ? { ...step, status: "error", error } : { ...step, status: "done", duration: seconds(took / 1000) })
        : i === at + 1 && !fail ? { ...step, status: "running" } : step));
      if (!fail && at === steps.length - 1) setStatus("done");
    }, took);
    return () => clearTimeout(timer);
  }, [steps, status, seconds, error]);
  const runFrom = (list: PlanStep[], from: number) => {
    setSteps(list.map((step, i) => (i < from ? step : { ...step, status: i === from ? "running" : "pending", error: undefined, duration: undefined })));
    setStatus("running");
  };
  return {
    steps,
    status,
    onChange: setSteps,
    onRun: (list: PlanStep[]) => {
      if (status === "draft") failed.current = false;
      runFrom(list, 0);
    },
    onRetry: (id: string) => runFrom(steps, steps.findIndex((step) => step.id === id)),
    onCancel: () => setSteps(initial),
  };
}

export default function Demo() {
  return <AgentPlan title="3분기 이사회 보고 준비" estimate="약 2분" labels={labels} {...usePlanRun(plan, seconds, "30초 안에 답이 오지 않았습니다")} />;
}
