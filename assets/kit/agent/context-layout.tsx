import { ContextLayout, type ContextBlock, type ContextLayoutLabels } from "../../react/context-layout";

const labels: Partial<ContextLayoutLabels> = {
  title: "컨텍스트 구성", usage: (used, limit) => (limit ? `${used} / ${limit} 토큰` : `${used} 토큰`), view: "압축 전후", before: "압축 전", after: "압축 후", block: (name, tokens) => `${name}, ${tokens} 토큰`, none: "아직 압축하지 않았습니다", summarized: (n) => `${n}개 요약`, dropped: (n) => `${n}개 버림`, free: (n) => `${n} 남음`,
};
const kept: ContextBlock[] = [
  { id: "tools", label: "도구 설명", kind: "tools", tokens: 11_400, items: [{ label: "파일 수정" }, { label: "명령 실행" }, { label: "웹 검색" }] },
  { id: "system", label: "기본 지시", kind: "system", tokens: 3_200 },
  { id: "memory", label: "기억한 규칙", kind: "memory", tokens: 2_600, detail: "규칙 14개" },
];
const after: ContextBlock[] = [...kept, { id: "sum", label: "앞선 대화 요약", kind: "summary", tokens: 4_100, detail: "대화 24번을 요약했습니다" }, { id: "file", label: "retry.ts", kind: "file", tokens: 8_700 }, { id: "chat", label: "최근 대화", kind: "chat", tokens: 9_800 }];
const before: ContextBlock[] = [...kept, { id: "old", label: "앞선 대화", kind: "chat", tokens: 61_000 }, { id: "log", label: "테스트 기록", kind: "result", tokens: 26_500 }, { id: "file", label: "retry.ts", kind: "file", tokens: 8_700 }];

export default function Demo() {
  return <ContextLayout blocks={after} limit={128_000} model="큰 모델" compaction={{ before, summarized: ["old"], dropped: ["log"], summary: "결정과 실패한 사례를 남겼습니다" }} labels={labels} />;
}
