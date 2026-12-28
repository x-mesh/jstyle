import { useEffect, useState } from "react";
import { VoiceSession, type VoiceLevels, type VoiceSessionLabels, type VoiceTurn } from "../../react/voice-session";

const labels: Partial<VoiceSessionLabels> = {
  you: "나", states: { connecting: "연결 중", listening: "듣는 중", thinking: "생각 중", speaking: "말하는 중", ended: "종료" }, interrupted: "말을 끊음", settings: "음성 설정", response: "응답 시간", median: "중간값",
  overBudget: "목표보다 느림", budget: (ms) => `목표 ${ms}ms`, bargeIn: "말 끊기", pause: "잠시 멈춤", resume: "계속",
};
const turns: VoiceTurn[] = [
  { id: "1", speaker: "person", text: "어젯밤에 울린 알림이 뭐였지?" },
  { id: "2", speaker: "agent", text: "배포 실패와 오류율 알림, 두 건입니다. 두 건 모두 새벽 2시 20분 전에 담당자가 확인했습니다.", responseMs: 510 },
];

export default function Demo() {
  const [startedAt] = useState(() => Date.now() - 45_000);
  const [paused, setPaused] = useState(false);
  const [speaking, setSpeaking] = useState(true);
  const [slow, setSlow] = useState(false);
  const [levels, setLevels] = useState<VoiceLevels>({});
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      const level = 0.35 + Math.abs(Math.sin(Date.now() / 260)) * 0.5;
      setLevels(speaking ? { agent: level, person: 0 } : { agent: 0, person: level * 0.6 });
    }, 120);
    return () => clearInterval(timer);
  }, [paused, speaking]);
  return (
    <VoiceSession
      agent={{ id: "aria", name: "음성 도우미" }}
      status={speaking ? "speaking" : "listening"}
      turns={turns}
      levels={levels}
      startedAt={startedAt}
      budgetMs={800}
      paused={paused}
      onPauseChange={setPaused}
      onBargeIn={() => setSpeaking(false)}
      settings={[{ title: "말하는 속도", items: [{ id: "slow", label: "천천히", checked: slow, onSelect: () => setSlow(true) }, { id: "normal", label: "보통", checked: !slow, onSelect: () => setSlow(false) }] }]}
      labels={labels}
    />
  );
}
