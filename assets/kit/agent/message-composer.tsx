import { useState } from "react";
import { MessageComposer, type ChatApprovalMode, type ChatLabels } from "../../react/message-composer";

const composerLogos = {
  mail: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1.5" y="3" width="13" height="10" rx="2" /><path d="m2 4 6 4.5L14 4" /></svg>,
  chat: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 2.5h10a1.5 1.5 0 0 1 1.5 1.5v6.5A1.5 1.5 0 0 1 13 12H6.5L3 14.2V12H3a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 3 2.5z" /></svg>,
  tasks: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="12" height="12" rx="2.5" /><path d="m5.2 8.2 2 2 3.8-4.2" /></svg>,
};
const approvalModes: ChatApprovalMode[] = [
  { id: "ask", name: "승인 요청", description: "바깥 파일을 고치거나 인터넷을 쓰기 전에 항상 묻습니다" },
  { id: "auto", name: "알아서 승인", description: "위험할 수 있는 작업만 묻습니다" },
  { id: "full", name: "모든 권한", description: "인터넷과 컴퓨터의 모든 파일을 묻지 않고 씁니다", danger: true },
];
const labels: Partial<ChatLabels> = {
  folder: "폴더에서 작업",
  apps: "앱 연결",
  connected: (count) => `앱 ${count}개 연결됨`,
  model: "모델",
  modes: "작업을 어떻게 승인할까요?",
  learnMore: "자세히 보기",
  attach: "첨부",
  voice: "음성 입력",
  stopVoice: "녹음 중지",
  listening: "듣는 중…",
  send: "보내기",
};

export default function Demo() {
  const [mode, setMode] = useState("ask");
  const [recording, setRecording] = useState(false);
  const [note, setNote] = useState("");
  return (
    <>
      <MessageComposer
        placeholder="무엇을 도와드릴까요?"
        models={[
          { id: "auto", name: "자동", description: "대부분의 작업에 알맞음" },
          { id: "fast", name: "빠름", description: "짧은 답, 낮은 비용" },
          { id: "deep", name: "깊게", description: "어려운 문제를 오래 생각함" },
        ]}
        approvalModes={approvalModes}
        approvalMode={mode}
        onApprovalModeChange={(next) => setMode(next.id)}
        onLearnMore={() => setNote("여기서 도움말을 엽니다.")}
        folders={["마케팅", "제품", "개발"]}
        apps={[
          { id: "mail", name: "메일", logo: composerLogos.mail },
          { id: "chat", name: "메신저", logo: composerLogos.chat },
          { id: "tasks", name: "할 일", logo: composerLogos.tasks },
        ]}
        recording={recording}
        transcript={recording ? "이번 주 배포 정리해 줘" : ""}
        onRecordingChange={setRecording}
        onAttach={() => setNote("여기서 파일 선택 창을 엽니다.")}
        onSend={(message) => setNote(`보낸 글: ${message}`)}
        labels={labels}
      />
      {note && <p className="jk-hint">{note}</p>}
    </>
  );
}
