import { ToolCallCard, ToolCallGroup } from "../../react/tool-call-card";

const labels = { time: (ms: number) => `${(ms / 1000).toFixed(1)}초`, failed: "실패", retry: "다시 시도", args: "인자", result: "결과", waiting: "결과를 기다리는 중…", showAll: "모두 보기", showLess: "접기" };

export default function Demo() {
  return (
    <ToolCallGroup defaultOpen labels={{ time: (ms) => `${(ms / 1000).toFixed(1)}초`, used: (n) => `도구 ${n}개 사용`, failed: (n) => `${n}건 실패` }}>
      <ToolCallCard name="read_file" summary="설정 파일 읽기" status="success" defaultOpen args={{ path: "src/App.tsx", limit: 40, raw: true }} result={{ lines: 42 }} duration={180} labels={labels} />
      <ToolCallCard name="run_shell" summary="npm run build" status="error" defaultOpen error="타입 오류 1건" duration={42100} onRetry={() => console.log("retry")} labels={labels} />
    </ToolCallGroup>
  );
}
