import { useState } from "react";
import { ChatComposer, type ChatApprovalMode, type ChatLabels } from "../../react/chat-composer";

const composerLogos = {
  mail: <svg viewBox="0 0 16 16"><path fill="#ea5b4b" d="M1 4.2 8 9l7-4.8V12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 12z" /><path fill="#f7b3ab" d="M2.3 2.5h11.4L8 6.7z" /></svg>,
  chat: <svg viewBox="0 0 16 16"><path fill="#8b5cf6" d="M4 1.5h5A3 3 0 0 1 12 4.5v2a3 3 0 0 1-3 3H5.5L2.5 12V9A3 3 0 0 1 1 6.5v-2a3 3 0 0 1 3-3z" /><path fill="#22b8a6" d="M13.3 6.2A3 3 0 0 1 15 8.9v1.6a3 3 0 0 1-1.3 2.5v2L11 13.3H8.5a3 3 0 0 1-2.6-1.5H9a4.3 4.3 0 0 0 4.3-4.3z" /></svg>,
  tasks: <svg viewBox="0 0 16 16"><rect x="1" y="1.5" width="14" height="13" rx="3.5" fill="#f59e0b" /><path d="m4.8 8.2 2.2 2.2 4.3-4.7" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>,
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
      <ChatComposer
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
