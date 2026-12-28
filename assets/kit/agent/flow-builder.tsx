import { useState } from "react";
import { FlowBuilder, type FlowBuilderLabels, type FlowStep, type FlowTemplate } from "../../react/flow-builder";

const labels: Partial<FlowBuilderLabels> = {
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

export default function Demo() {
  const [steps, setSteps] = useState(first);
  const [running, setRunning] = useState(false);
  return <FlowBuilder name="문의 답장" height={520} steps={steps} onStepsChange={setSteps} triggers={triggers} templates={templates} status={running && steps[0] ? { [steps[0].id]: "running" } : undefined} onRun={() => setRunning(true)} onStop={() => setRunning(false)} labels={labels} />;
}
