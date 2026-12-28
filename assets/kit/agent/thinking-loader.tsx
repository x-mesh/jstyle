import { useEffect, useState } from "react";

import { ThinkingLoader } from "../../react/thinking-loader";

const phases = ["질문 읽는 중", "문서 찾는 중", "답 쓰는 중"];

export default function Demo() {
  const [phase, setPhase] = useState(0);
  const done = phase >= phases.length;
  useEffect(() => {
    if (done) return;
    // 예제라서 시간으로 넘깁니다. 실제로는 실행 상태가 바뀔 때 phase를 바꿉니다.
    const timer = window.setTimeout(() => setPhase((now) => now + 1), 2200);
    return () => window.clearTimeout(timer);
  }, [phase, done]);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
      <ThinkingLoader phases={phases} phase={Math.min(phase, phases.length - 1)} done={done} doneLabel={(seconds) => `${seconds}초 동안 생각함`} />
      <button type="button" className="jk-btn" onClick={() => setPhase(0)}>다시 보기</button>
    </div>
  );
}
