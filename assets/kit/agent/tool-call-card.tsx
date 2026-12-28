import { useEffect, useState } from "react";
import { ToolCallCard, ToolCallGroup, type ToolCallLabels, type ToolCallStatus } from "../../react/tool-call-card";

const time = (ms: number) => `${(ms / 1000).toFixed(1)}초`;
const labels: Partial<ToolCallLabels> = {
  time,
  running: (name) => `${name} 실행 중`,
  finished: (name) => `${name} 완료`,
  failed: "실패",
  failedWith: (name, error) => `${name} 실패: ${error}`,
  retry: "다시 시도",
  args: "인자",
  result: "결과",
  waiting: "결과를 기다리는 중…",
  showAll: "모두 보기",
  showLess: "접기",
  copy: (section) => `${section} 복사`,
  copied: "복사됨",
};
const icon = (d: string) => <svg viewBox="0 0 16 16"><path d={d} /></svg>;
const searchIcon = icon("M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM10.3 10.3l3.2 3.2");
const pageIcon = icon("M9 2H4.5A1.5 1.5 0 0 0 3 3.5v9A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V6L9 2Zm0 0v4h4M5.5 8.5h5M5.5 11h3.5");
const dataIcon = icon("M8 6c2.8 0 5-.9 5-2s-2.2-2-5-2-5 .9-5 2 2.2 2 5 2ZM3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2");

// 검색 → 페이지 읽기 실패 → 다시 시도 → 영업 건 조회. 실패하면 "다시 시도"를 누를 때까지 멈춥니다.
const steps = { search: 1500, fetch: 2000, failed: null, retry: 1000, deals: 1200, done: null };
type Step = keyof typeof steps;
const order = Object.keys(steps) as Step[];

export default function Demo() {
  const [step, setStep] = useState<Step>("search");
  const at = order.indexOf(step);
  useEffect(() => {
    const wait = steps[step];
    if (wait === null) return;
    const timer = setTimeout(() => setStep(order[at + 1]), wait);
    return () => clearTimeout(timer);
  }, [step, at]);

  const fetching = step === "fetch" || step === "retry";
  const fetchStatus: ToolCallStatus = fetching ? "running" : step === "failed" ? "error" : "success";

  return (
    <div style={{ width: "100%", maxWidth: 460 }}>
      <ToolCallGroup defaultOpen runningLabel="도구 사용 중…" labels={{ time, used: (n) => `도구 ${n}개 사용`, failed: (n) => `${n}건 실패` }}>
        <ToolCallCard
          name="search_web"
          icon={searchIcon}
          summary={at > 0 ? "'CRM 요금제 2026' 검색 완료" : "'CRM 요금제 2026' 검색 중"}
          status={at > 0 ? "success" : "running"}
          args={{ query: "CRM 요금제 2026", limit: 5 }}
          result={at > 0 ? { results: 5, top: "hubspot.com/pricing" } : undefined}
          labels={labels}
        />
        {at > 0 && (
          <ToolCallCard
            name="fetch_page"
            icon={pageIcon}
            summary={fetchStatus === "success" ? "hubspot.com/pricing 읽음" : "hubspot.com/pricing 읽기"}
            status={fetchStatus}
            args={{ url: "https://www.hubspot.com/pricing/sales", timeout_ms: 2000 }}
            result={fetchStatus === "success" ? { title: "Sales Hub 요금제", plans: 4 } : undefined}
            error="hubspot.com이 2초 안에 응답하지 않았습니다."
            onRetry={() => setStep("retry")}
            labels={labels}
          />
        )}
        {at >= order.indexOf("deals") && (
          <ToolCallCard
            name="crm.list_deals"
            icon={dataIcon}
            summary={step === "done" ? "진행 중인 영업 건 12건" : "진행 중인 영업 건 조회"}
            status={step === "done" ? "success" : "running"}
            args={{ stage: "open" }}
            result={step === "done" ? { deals: 12 } : undefined}
            labels={labels}
          />
        )}
      </ToolCallGroup>
    </div>
  );
}
