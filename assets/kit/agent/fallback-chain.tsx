import { useEffect, useState } from "react";
import { FallbackChain, type FallbackAttempt, type FallbackChainLabels } from "../../react/fallback-chain";

const labels: Partial<FallbackChainLabels> = {
  title: "답변 요청", request: "요청", response: "답변", status: { waiting: "대기", trying: "시도 중", failed: "실패", answered: "답변함", skipped: "건너뜀" },
  state: "상태", provider: "제공처", region: "지역", duration: "걸린 시간", timeout: "제한 시간", cost: "비용", reason: "이유", retry: "다시 시도", time: (ms) => `${(ms / 1000).toFixed(1)}초`,
};
const failed: FallbackAttempt[] = [
  { id: "a", model: "큰 모델", provider: "제공처 A", region: "서울", status: "failed", duration: 8_000, timeout: 8_000, reason: "8초 안에 답하지 않음" },
  { id: "b", model: "큰 모델", provider: "제공처 B", region: "도쿄", status: "failed", duration: 640, reason: "요청이 너무 많음" },
  { id: "c", model: "작은 모델", provider: "제공처 A", region: "서울", status: "skipped", note: "긴 문서를 읽을 수 없어 건너뛰었습니다." },
];

export default function Demo() {
  const [startedAt, setStartedAt] = useState<number>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (startedAt === undefined) return;
    const timer = setTimeout(() => setDone(true), 3_000);
    return () => clearTimeout(timer);
  }, [startedAt]);
  const attempts: FallbackAttempt[] =
    startedAt === undefined ? failed : [done ? { ...failed[0], status: "answered", duration: 3_000, cost: 0.031, reason: undefined } : { ...failed[0], status: "trying", startedAt, duration: undefined, reason: undefined }, { ...failed[1], status: "waiting", duration: undefined, reason: undefined }];
  return (
    <FallbackChain
      attempts={attempts}
      route="고객 상담"
      request={{ name: "상담 도우미", text: "환불 규정을 요약해 주세요." }}
      response={{ name: "답변", text: "규정 3개를 요약했습니다." }}
      onRetry={() => setStartedAt(Date.now())}
      labels={labels}
    />
  );
}
