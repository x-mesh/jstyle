import { useState } from "react";

import { ScreenControl } from "../../react/screen-control";

const row = { display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0" };

export default function Demo() {
  const [control, setControl] = useState<"agent" | "you">("agent");
  const [asked, setAsked] = useState(false);
  return (
    <ScreenControl
      agent={{ id: "pip", name: "경비 담당", color: "#0f766e" }}
      url="portal.example.com/invoices/4821"
      steps={[
        { id: "open", label: "거래처 화면 열기", kind: "open" },
        { id: "find", label: "청구서 4821 찾기", kind: "type" },
        { id: "pick", label: "두 번 청구된 항목 고르기", kind: "select" },
        { id: "ask", label: "환불 요청 누르기", kind: "click" },
        { id: "check", label: "접수 결과 확인", kind: "check" },
      ]}
      current={asked ? 4 : 3}
      status="running"
      cursor={{ x: 82, y: 78, click: asked ? 2 : 1 }}
      control={control}
      onTakeOver={() => setControl("you")}
      onHandBack={() => setControl("agent")}
      labels={{ title: "에이전트가 쓰는 화면", agent: "에이전트", takeOver: "직접 하기", handBack: "다시 맡기기", status: { running: "진행 중", done: "완료", failed: "실패" }, next: "다음 단계", yours: "직접 조작하는 중" }}
    >
      <div style={{ padding: 24, fontSize: 14 }}>
        <strong>청구서 4821</strong>
        <div style={row}><span>팀 요금제 12월</span><span>54,000원</span></div>
        <div style={row}><span>팀 요금제 12월 (중복)</span><span>54,000원</span></div>
        <div style={{ textAlign: "right", paddingTop: 12 }}>
          <button type="button" className="jk-btn jk-btn-primary" onClick={() => setAsked(true)}>{asked ? "요청함" : "환불 요청"}</button>
        </div>
      </div>
    </ScreenControl>
  );
}
