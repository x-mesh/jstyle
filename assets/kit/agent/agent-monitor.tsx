import { useState } from "react";
import { AgentMonitor, type AgentMonitorLabels, type AgentRunStep, type MonitorState } from "../../react/agent-monitor";

const labels: Partial<AgentMonitorLabels> = {
  time: (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`),
  states: { idle: "대기", running: "실행 중", waiting: "허락 대기", paused: "멈춤", finished: "완료", failed: "실패", cancelled: "취소됨" },
  fold: "카드 접기", unfold: "카드 펼치기", log: "기록", allow: "허용", decline: "거절", pause: "멈춤", resume: "재개", cancel: "취소", retry: "다시 시도",
  steps: (n) => `단계 ${n}개`, files: (n) => `파일 ${n}개`,
};
const steps: AgentRunStep[] = [
  { id: "read", label: "요금제 문서 읽기", kind: "read", state: "done", took: 4000, tool: "read_file", detail: "docs/pricing.md", output: "요금제 3개 확인" },
  { id: "search", label: "결제 코드 찾기", kind: "search", state: "done", took: 9000 },
  { id: "edit", label: "할인 계산 수정", kind: "edit", state: "done", took: 31000 },
];

export default function Demo() {
  const [state, setState] = useState<MonitorState>("waiting");
  const [since] = useState(() => Date.now() - 95_000);
  return (
    <AgentMonitor
      state={state}
      agent={{ name: "구현 담당", role: "결제 모듈" }}
      steps={steps}
      current={{ label: "결제 테스트 실행", kind: "run" }}
      since={since}
      cost={0.42}
      ask={{ title: "테스트를 실행할까요?", command: "npm test -- billing" }}
      onAllow={() => setState("running")}
      onDecline={() => setState("cancelled")}
      onPause={() => setState("paused")}
      onResume={() => setState("running")}
      onCancel={() => setState("cancelled")}
      labels={labels}
    />
  );
}
