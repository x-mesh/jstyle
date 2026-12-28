import { useEffect, useRef, useState } from "react";
import { ChatComposer } from "../../react/chat-composer";

export default function Demo() {
  const [approval, setApproval] = useState<"needed" | "pending" | "granted">("needed");
  const [recording, setRecording] = useState(false);
  const [sent, setSent] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // 예제라서 서버 응답과 음성 인식 결과를 흉내 냅니다.
  const requestApproval = () => {
    setApproval("pending");
    timer.current = window.setTimeout(() => setApproval("granted"), 1300);
  };

  return (
    <>
      <ChatComposer
        placeholder="무엇을 도와드릴까요?"
        models={[{ id: "auto", name: "자동", description: "대부분의 작업" }, { id: "fast", name: "빠름" }]}
        folders={["마케팅", "제품"]}
        apps={[{ id: "mail", name: "메일" }, { id: "chat", name: "메신저" }]}
        approval={approval}
        onRequestApproval={requestApproval}
        recording={recording}
        transcript={recording ? "이번 주 배포 정리해 줘" : ""}
        onRecordingChange={setRecording}
        onAttach={() => console.log("attach")}
        onSend={(message) => setSent(message)}
        labels={{ folder: "폴더에서 작업", apps: "앱 연결", model: "모델", approvalNeeded: "연결된 앱에서 작업하려면 승인이 필요합니다.", requestApproval: "승인 요청", send: "보내기", voice: "음성 입력", stopVoice: "녹음 중지", attach: "첨부" }}
      />
      {sent && <p className="jk-hint">보낸 글: {sent}</p>}
    </>
  );
}
