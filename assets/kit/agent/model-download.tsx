import { useEffect, useState } from "react";
import { ModelDownload, type ModelDownloadLabels, type PullLayer } from "../../react/model-download";

const labels: Partial<ModelDownloadLabels> = {
  title: "모델 내려받기", phase: { pulling: "받는 중", verifying: "검사 중", loading: "올리는 중", ready: "준비됨", failed: "실패" }, steps: ["받기", "검사", "올리기", "준비"], speed: (size) => `초당 ${size}`, left: (ms) => (ms < 60_000 ? `${Math.ceil(ms / 1000)}초 남음` : `${Math.ceil(ms / 60_000)}분 남음`),
  checking: "파일이 온전한지 확인 중", inMemory: (n) => `메모리에 ${n}% 올림`, ready: "바로 쓸 수 있습니다", run: "실행", retry: "다시 시도",
};
const files: Omit<PullLayer, "done">[] = [
  { id: "1", label: "가중치 1", kind: "weights", digest: "sha256:9c2a…", size: 9_100_000_000 },
  { id: "2", label: "가중치 2", kind: "weights", digest: "sha256:41ef…", size: 9_200_000_000 },
  { id: "3", label: "단어 목록", kind: "tokenizer", digest: "sha256:77b0…", size: 2_700_000 },
];
const speed = 480_000_000;

export default function Demo() {
  const [received, setReceived] = useState(11_000_000_000);
  const [stopped, setStopped] = useState(true);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const done = received >= total;
  useEffect(() => {
    if (stopped || done) return;
    const timer = setInterval(() => setReceived((n) => n + speed), 1_000);
    return () => clearInterval(timer);
  }, [stopped, done]);
  const layers = files.map((file, i) => ({ ...file, done: Math.max(0, Math.min(file.size, received - files.slice(0, i).reduce((sum, f) => sum + f.size, 0))) }));
  return <ModelDownload model={{ name: "코드 모델 30B", detail: "4비트" }} layers={layers} phase={done ? "ready" : stopped ? "failed" : "pulling"} speed={speed} eta={(total - received) / speed} error="연결이 끊겼습니다" onRetry={() => setStopped(false)} labels={labels} />;
}
