import { useEffect, useState } from "react";
import { FlowEditor, type FlowEditorLabels, type FlowStatus, type FlowStep, type FlowTemplate } from "../../react/flow-editor";

const labels: Partial<FlowEditorLabels> = {
  untitled: "이름 없는 흐름", steps: (n) => `${n}단계`, run: "시험 실행", stop: "멈춤", empty: "아직 단계가 없습니다. 시작 조건부터 넣으세요.", addTrigger: "시작 조건 추가", addAfter: (step) => `${step} 다음에 단계 추가`, addTo: (path) => `${path} 갈래에 단계 추가`, up: "위로", down: "아래로", remove: "단계 삭제", close: "메뉴 닫기",
  status: { idle: "대기", running: "실행 중", done: "완료", failed: "실패", skipped: "건너뜀" },
};
const triggers: FlowTemplate[] = [{ kind: "trigger", title: "정해진 시각", icon: "schedule" }, { kind: "trigger", title: "양식 제출", icon: "form" }];
const templates: FlowTemplate[] = [
  { kind: "agent", title: "에이전트에게 맡기기" },
  { kind: "action", title: "메일 보내기", icon: "mail" },
  { kind: "wait", title: "승인 기다리기", icon: "user" },
  { kind: "branch", title: "조건 나누기", paths: [{ id: "yes", label: "맞음" }, { id: "no", label: "아님" }] },
];
const first: FlowStep[] = [
  { id: "form", kind: "trigger", title: "문의 접수", detail: "홈페이지 양식", icon: "form" },
  { id: "known", kind: "branch", title: "기존 고객인가요?", paths: [{ id: "old", label: "기존", steps: [{ id: "find", kind: "action", title: "지난 문의 찾기", icon: "database" }] }, { id: "new", label: "처음", steps: [] }] },
  { id: "draft", kind: "agent", title: "답장 초안 쓰기", detail: "보내기 전에 확인받음" },
];

/** The first branch runs, the others are skipped. */
const routeOf = (steps: FlowStep[]): string[] => steps.flatMap((step) => [step.id, ...routeOf(step.paths?.[0]?.steps ?? [])]);
const skippedOf = (steps: FlowStep[]): string[] => steps.flatMap((step) => (step.paths ?? []).flatMap((path, i) => (i === 0 ? skippedOf(path.steps) : [path.id])));

export default function Demo() {
  const [steps, setSteps] = useState(first);
  const [at, setAt] = useState<number | null>(null);
  const route = routeOf(steps);
  const running = at !== null && at < route.length;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setAt((n) => (n === null ? n : n + 1)), 1400);
    return () => clearTimeout(timer);
  }, [at, running]);
  const status: Record<string, FlowStatus> = {};
  if (at !== null) {
    for (const id of skippedOf(steps)) status[id] = "skipped";
    route.slice(0, at + 1).forEach((id, i) => { status[id] = i < at ? "done" : "running"; });
  }
  return <FlowEditor name="문의 답장" height={510} steps={steps} onStepsChange={(next) => { setSteps(next); setAt(null); }} triggers={triggers} templates={templates} status={status} onRun={() => setAt(0)} onStop={() => setAt(null)} labels={labels} />;
}
