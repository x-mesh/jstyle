import { useState } from "react";
import { RunDock } from "../../react/run-dock";

export default function Demo() {
  const [queue, setQueue] = useState([{ id: "1", text: "그다음 부하 시험" }]);
  const [steers, setSteers] = useState([{ at: 8, text: "3번 재시도부터" }]);
  const [running, setRunning] = useState(true);
  const answer = "재시도 로직을 확인하고 있습니다.";
  return (
    <RunDock
      agent={{ id: "scout", name: "scout" }}
      status={running ? "running" : "idle"}
      defaultMode="act"
      context={0.86}
      prompt="결제 테스트를 고쳐 주세요"
      answer={answer}
      steers={steers}
      queue={queue}
      onSend={() => setRunning(true)}
      onStop={() => setRunning(false)}
      onSteer={(text) => setSteers((prev) => [...prev, { at: answer.length, text }])}
      onQueue={(text) => setQueue((prev) => [...prev, { id: String(Date.now()), text }])}
      onUnqueue={(id) => setQueue((prev) => prev.filter((item) => item.id !== id))}
      labels={{ modes: { chat: "대화", act: "실행" }, permissions: { ask: "확인", edits: "편집", full: "전체 허용" }, context: "컨텍스트", steerPlaceholder: "실행 중 지시…", stop: "중지", queueNext: "다음에 실행", queued: "대기 중", steer: "지시", newline: "줄바꿈" }}
    />
  );
}
