import { useState } from "react";
import { CacheSavings, type CacheSavingsLabels } from "../../react/cache-savings";

const labels: Partial<CacheSavingsLabels> = {
  title: "캐시 효과", subtitle: "비슷한 질문에는 저장한 답을 씁니다", range: "기간", answered: "캐시가 답함", points: (n) => `${n.toFixed(1)}%p`, perHour: (n) => `시간당 ${n}`, cache: "의미 캐시", hits: (n) => `시간당 ${n}건 답함`, errors: (n) => `모델 오류 시간당 ${n.toFixed(1)}건`,
};
const scale: Record<string, number> = { day: 1, week: 0.92, month: 0.8 };

export default function Demo() {
  const [range, setRange] = useState("day");
  const k = scale[range];
  return (
    <CacheSavings
      agent="상담 도우미"
      sources={[
        { id: "inbox", name: "고객 문의", rate: 420 * k, hitRate: 0.68 * k },
        { id: "docs", name: "도움말", rate: 310 * k, hitRate: 0.81 * k },
        { id: "app", name: "앱 안 검색", rate: 190 * k, hitRate: 0.34 * k },
      ]}
      models={[
        { id: "small", name: "작은 모델", share: 0.7, errorRate: 0.012 },
        { id: "large", name: "큰 모델", share: 0.3, errorRate: 0.004 },
      ]}
      previousHitRate={0.61}
      ranges={[{ id: "day", label: "1일" }, { id: "week", label: "7일" }, { id: "month", label: "30일" }]}
      range={range}
      onRangeChange={setRange}
      labels={labels}
    />
  );
}
