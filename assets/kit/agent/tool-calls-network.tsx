import { ToolCallsNetwork, type NetworkCall, type ToolCallsNetworkLabels } from "../../react/tool-calls-network";

const labels: Partial<ToolCallsNetworkLabels> = {
  title: "호출 목록", all: "전체", kinds: { llm: "모델", tool: "도구" }, statuses: { queued: "대기", running: "진행 중", done: "완료", failed: "실패" }, filter: "이름으로 찾기", empty: "맞는 호출이 없습니다.", call: "호출", timeline: "시간", tokens: "토큰", size: "크기", status: "상태", took: "걸린 시간", agent: "담당", kind: "종류", start: "시작", queued: "차례 대기", waiting: "응답 대기", tokensIn: "입력", tokensOut: "출력",
  attempt: (n) => `${n}번째 시도`, request: "요청", response: "응답", error: "오류", more: "모두 보기", less: "접기", time: (ms) => `${(ms / 1000).toFixed(1)}초`,
};
const calls: NetworkCall[] = [
  { id: "1", name: "계획 세우기", kind: "llm", status: "done", agent: "lead", start: 0, end: 4_800, tokensIn: 8_400, tokensOut: 1_900 },
  { id: "2", name: "설정 파일 읽기", kind: "tool", status: "done", agent: "lead", start: 5_000, end: 5_300, bytes: 12_400 },
  { id: "3", name: "수정안 쓰기", kind: "llm", status: "done", agent: "code", start: 5_600, end: 14_200, phases: { waiting: 1_200 }, tokensIn: 14_200, tokensOut: 3_100 },
  { id: "4", name: "검사 실행", kind: "tool", status: "failed", agent: "code", start: 14_500, end: 21_000, code: 1, request: { 명령: "npm test" }, error: "118개 중 2개 실패", retries: [{ start: 14_500, duration: 3_100, code: 1 }] },
  { id: "5", name: "실패 원인 찾기", kind: "llm", status: "running", agent: "code", start: 21_400 },
  { id: "6", name: "검토 요청", kind: "tool", status: "queued", agent: "lead", start: 28_000 },
];

export default function Demo() {
  return <ToolCallsNetwork calls={calls} agents={[{ id: "lead", name: "총괄" }, { id: "code", name: "구현 담당" }]} now={28_000} defaultOpenId="4" labels={labels} />;
}
