import { useState } from "react";
import { ToolCallLens, type ToolCall, type ToolCallLensLabels } from "../../react/tool-call-lens";

const labels: Partial<ToolCallLensLabels> = {
  title: "도구 응답 시간", ranges: { "24h": "하루", "7d": "7일", "30d": "30일" }, range: "기간", outcome: { ok: "정상", slow: "느림", error: "오류", denied: "거부됨" }, calls: "호출", p50: "중간값", p95: "느린 5% 기준", errors: "오류",
  time: (ms) => `${(ms / 1000).toFixed(2)}초`, change: (n) => (n === 0 ? "평소와 같음" : `평소보다 ${Math.abs(n)}% ${n > 0 ? "느림" : "빠름"}`), selected: "고른 구간", close: "닫기", summary: (p95, calls, errors) => `호출 ${calls}건 중 오류 ${errors}건, 느린 5%는 ${p95} 이상 걸렸습니다.`, chart: (title) => `${title}: 방향키로 구간을 고르고 Shift로 넓힙니다`, locale: "ko-KR",
};
const end = Date.UTC(2026, 2, 12, 9);
const calls: ToolCall[] = Array.from({ length: 150 }, (_, i) => {
  const hoursAgo = i < 60 ? i * 0.4 : 24 + (i - 60) * 7;
  const slowSpell = hoursAgo > 8 && hoursAgo < 11;
  return { t: end - hoursAgo * 3_600_000, ms: 120 + ((i * 137) % 340) + (slowSpell ? 900 : 0), outcome: i % 41 === 7 ? "error" : undefined };
});

export default function Demo() {
  const [range, setRange] = useState("24h");
  return <ToolCallLens calls={calls} range={range} onRangeChange={setRange} slowAfter={600} timeZone="Asia/Seoul" labels={labels} />;
}
