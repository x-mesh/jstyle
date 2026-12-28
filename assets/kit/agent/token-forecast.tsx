import { TokenForecast, type ForecastPoint, type TokenForecastLabels } from "../../react/token-forecast";

const labels: Partial<TokenForecastLabels> = { used: "이번 주", forecast: "4주 뒤 예상", likely: "예상 범위", possible: "최대 범위", unit: "토큰" };
const number = new Intl.NumberFormat("ko", { notation: "compact", maximumFractionDigits: 1 });
const points: ForecastPoint[] = [
  { label: "11월 3주", tick: "11월", value: 21_000_000 }, { label: "11월 4주", value: 24_000_000 }, { label: "12월 1주", tick: "12월", value: 23_000_000 }, { label: "12월 2주", value: 31_000_000 }, { label: "12월 3주", value: 34_000_000 },
  { label: "12월 4주", forecast: 37_000_000, low: 34_000_000, high: 41_000_000 }, { label: "1월 1주", tick: "1월", forecast: 41_000_000, low: 35_000_000, high: 49_000_000 }, { label: "1월 2주", forecast: 45_000_000, low: 37_000_000, high: 57_000_000 }, { label: "1월 3주", forecast: 49_000_000, low: 38_000_000, high: 64_000_000 },
];

export default function Demo() {
  return <TokenForecast title="주간 토큰 사용량" points={points} events={[{ at: 3, label: "상담 도우미 공개" }]} format={(n) => number.format(n)} labels={labels} />;
}
