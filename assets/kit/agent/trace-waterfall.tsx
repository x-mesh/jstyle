import { TraceWaterfall } from "../../react/trace-waterfall";

export default function Demo() {
  return (
    <TraceWaterfall
      title="실행 추적"
      defaultOpenId="test"
      root={{
        id: "root", name: "장애 분석", kind: "agent", status: "done", start: 0, end: 9400, cost: 0.31,
        children: [
          { id: "summary", name: "로그 요약", kind: "llm", status: "done", start: 800, end: 6200 },
          {
            id: "fix", name: "수정", kind: "subagent", status: "done", start: 6400, end: 9300,
            children: [{ id: "test", name: "테스트", kind: "tool", status: "failed", start: 7000, end: 9100, error: "1건 실패" }],
          },
        ],
      }}
      labels={{ time: (ms) => `${(ms / 1000).toFixed(1)}초`, slowest: "최장", running: "실행 중", kind: "종류", status: "상태", start: "시작", duration: "걸린 시간", error: "오류" }}
    />
  );
}
