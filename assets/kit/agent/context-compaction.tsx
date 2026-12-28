import { useState } from "react";
import { ContextCompaction, type ContextCompactionLabels, type ContextEntry } from "../../react/context-compaction";

const labels: Partial<ContextCompactionLabels> = { title: "컨텍스트", compacting: "압축 중", folded: (n) => `${n}개 묶음`, usage: (used, limit) => (limit ? `${limit} 토큰 중 ${used} 사용` : `${used} 토큰`), compact: "지금 압축" };
const entries: ContextEntry[] = [
  { id: "system", kind: "system", label: "기본 지시", tokens: 3_200 },
  { id: "tools", kind: "tools", label: "도구 설명", tokens: 11_400, count: 18 },
  { id: "log", kind: "tool", label: "테스트 실행 기록", tokens: 34_500 },
  { id: "file", kind: "file", label: "retry.ts", tokens: 8_700 },
  { id: "ask", kind: "user", label: "건너뛴 재시도 횟수도 기록해 주세요", tokens: 240 },
];
const summary: ContextEntry = { id: "summary", kind: "summary", label: "테스트 실행 기록 요약", tokens: 1_900, replaces: "log", before: 34_500 };

export default function Demo() {
  const [state, setState] = useState<"full" | "compacting" | "done">("full");
  const compact = () => {
    setState("compacting");
    setTimeout(() => setState("done"), 1_500);
  };
  return <ContextCompaction entries={state === "done" ? [...entries, summary] : entries} compacting={state === "compacting" ? ["log"] : []} limit={64_000} onCompact={state === "done" ? undefined : compact} labels={labels} />;
}
