import { useEffect, useState } from "react";

import { RunTransit } from "../../react/run-transit";

const time = (ms: number) => (ms < 60_000 ? `${Math.ceil(ms / 1000)}초` : `${Math.floor(ms / 60_000)}분`);

export default function Demo() {
  const [progress, setProgress] = useState(0.35);
  const done = progress >= 1;
  useEffect(() => {
    const timer = window.setInterval(() => setProgress((now) => Math.min(1, now + 0.02)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <RunTransit
      title="시험 서버에 배포"
      from={{ code: "빌드 12", label: "검사 통과" }}
      to={{ code: "시험 서버", label: "순서대로 교체" }}
      progress={progress}
      status={done ? "done" : "running"}
      eta={(1 - progress) * 50_000}
      took={50_000}
      agent={{ id: "builder", name: "배포 담당" }}
      actionLabel="처음부터 보기"
      onAction={() => setProgress(0)}
      labels={{ status: { running: "진행 중", paused: "멈춤", done: "완료", failed: "실패" }, left: (ms) => `${time(ms)} 남음`, took: (ms) => `${time(ms)} 걸림` }}
    />
  );
}
