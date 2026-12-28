import { useState } from "react";
import { RequestSplit, type RequestSplitLabels, type RouterModel, type RouterPolicy, type RouterStrategy } from "../../react/request-split";

const labels: Partial<RequestSplitLabels> = {
  title: "모델 배분", version: (n) => `정책 ${n}판`, strategy: "배분 방식", onFailure: (model) => `실패하면 → ${model}`, blended: "1K 토큰당 평균 비용", fallback: "대체 모델", from: "실패를 살필 모델", to: "대신 쓸 모델",
  deploy: "배포", deploying: "배포 중", failed: "배포하지 못했습니다", time: (ms) => `${(ms / 1000).toFixed(1)}초`,
};
const models: RouterModel[] = [
  { id: "small", name: "작은 모델", color: "#38bdf8", p95: 0.9, cost: 0.0004 },
  { id: "mid", name: "중간 모델", color: "#a78bfa", p95: 2.1, cost: 0.003 },
  { id: "large", name: "큰 모델", color: "#f472b6", p95: 4.8, cost: 0.015 },
];
const strategies: RouterStrategy[] = [
  { id: "cost", label: "비용 우선", shares: { small: 75, mid: 25, large: 0 } },
  { id: "balanced", label: "균형", shares: { small: 40, mid: 45, large: 15 } },
  { id: "quality", label: "품질 우선", shares: { small: 10, mid: 35, large: 55 } },
];

export default function Demo() {
  const [live, setLive] = useState<RouterPolicy>({ strategy: "balanced", fallback: { enabled: true, from: "large", to: "mid" } });
  const [version, setVersion] = useState(14);
  const deploy = async (policy: RouterPolicy) => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    setLive(policy);
    setVersion((n) => n + 1);
  };
  return <RequestSplit models={models} strategies={strategies} live={live} version={version} environment="운영" onDeploy={deploy} labels={labels} />;
}
