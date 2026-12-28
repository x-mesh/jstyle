import { useState } from "react";
import { RootCauseTree, type RctCause, type RootCauseTreeLabels } from "../../react/root-cause-tree";

const labels: Partial<RootCauseTreeLabels> = { title: "왜 결제가 실패했나", status: { open: "확인 전", checking: "확인 중", "ruled-out": "원인 아님", confirmed: "원인 확인" }, all: "모두 맞아야 함", any: "하나만 맞아도 됨", time: (ms) => `${Math.round(ms / 1000)}초`, fix: "고치기", retry: "여기서 다시 확인" };
const failure: RctCause = {
  id: "fail", title: "결제 요청이 두 번 전송됨", at: 0,
  children: [
    {
      id: "retry", title: "재시도 처리 오류", status: "checking", at: 14_000,
      children: [{ id: "key", title: "요청 번호를 매번 새로 만듦", status: "confirmed", at: 32_000, verdict: "같은 결제인데 번호가 달라 서버가 새 결제로 처리했습니다.", evidence: { kind: "코드", source: "pay.ts 42행", content: "const key = crypto.randomUUID();" }, files: ["pay.ts"] }],
    },
    { id: "click", title: "버튼을 두 번 누름", status: "ruled-out", at: 21_000, verdict: "누른 기록은 한 번뿐입니다." },
  ],
};

export default function Demo() {
  const [chosen, setChosen] = useState("");
  return (
    <div>
      <RootCauseTree failure={failure} labels={labels} onAction={(cause, action) => setChosen(`${cause.title}: ${action === "fix" ? "고치기" : "다시 확인"}`)} />
      <p role="status">{chosen && `선택함 · ${chosen}`}</p>
    </div>
  );
}
