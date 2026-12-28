import { ResponseTimes, type LatencyPoint, type ResponseTimesLabels } from "../../react/response-times";

const labels: Partial<ResponseTimesLabels> = { title: "답변 시간", time: (ms) => `${(ms / 1000).toFixed(1)}초`, read: (p50, p95, runs) => `절반은 ${p50}, 95%는 ${p95} 안에 답함${runs === undefined ? "" : ` · ${runs}건`}` };
const slow = [1_600, 1_700, 1_500, 1_900, 2_600, 3_100, 2_300, 1_800, 1_700, 1_600, 1_900, 1_700];
const points: LatencyPoint[] = slow.map((p95, i) => ({ label: `${i + 9}시`, p50: 620 + ((i * 70) % 240), p95, runs: 180 + ((i * 37) % 90) }));

export default function Demo() {
  return <ResponseTimes points={points} target={2_000} labels={labels} />;
}
