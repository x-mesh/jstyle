import { useEffect, useState } from "react";
import { AgentMetroMap, type AgentMetroMapLabels, type MetroLine, type MetroStation } from "../../react/agent-metro-map";

const labels: Partial<AgentMetroMapLabels> = {
  status: { waiting: "허락 필요", failed: "실패", running: "진행 중", done: "완료", idle: "대기" },
  stations: (count) => `단계 ${count}개`, agents: "에이전트", approve: "허락", reject: "거절", at: (agent, station) => `${agent}, ${station} 단계`,
  time: (seconds) => (seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분 ${seconds % 60}초`),
};
const metroIcon = (color: string, d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const metroLogos = {
  burst: metroIcon("#d97757", "M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"),
  hex: metroIcon("currentColor", "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"),
  spark: metroIcon("#2f7cf6", "M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z"),
};
const metroStations: MetroStation[] = [
  { id: "ask", label: "질문", col: 0, row: 0, labelSide: "above", duration: 12 },
  { id: "search", label: "검색", col: 1, row: 0, labelSide: "above", duration: 48 },
  { id: "read", label: "문서 읽기", col: 2, row: 0, labelSide: "above", duration: 95, detail: "안내 문서 2개가 예전 재시도 규칙을 설명합니다." },
  { id: "branch", label: "작업 공간", col: 2, row: 1, labelSide: "above", duration: 6 },
  { id: "fix", label: "수정", col: 3, row: 1, duration: 340, detail: "문서를 읽고 파일 3개를 고쳤습니다.", tools: [{ name: "편집기" }, { name: "터미널" }] },
  { id: "tests", label: "검사", col: 4, row: 1, labelSide: "above", duration: 72 },
  { id: "brief", label: "요청", col: 0, row: 2, duration: 20 },
  { id: "split", label: "일 나누기", col: 1, row: 2, labelSide: "above-left", duration: 34 },
  { id: "track", label: "진행 확인", col: 3, row: 2 },
  { id: "review", label: "검토", col: 5, row: 2, labelSide: "above-right", duration: 130, detail: "코드와 변경 안내가 여기서 만납니다." },
  { id: "staging", label: "시험 배포", col: 6, row: 2 },
  { id: "sign", label: "최종 승인", col: 8, row: 2, labelSide: "right", detail: "모든 확인을 통과했습니다. 2.4판을 실제 서비스에 배포할까요?" },
  { id: "live", label: "실제 배포", col: 9, row: 1, labelSide: "above" },
  { id: "draft", label: "안내 초안", col: 2, row: 3, duration: 88 },
  { id: "shots", label: "화면 캡처", col: 3, row: 3, labelSide: "above", duration: 41 },
  { id: "proof", label: "교정", col: 4, row: 3, labelSide: "right", duration: 25 },
  { id: "e2e", label: "전체 검사", col: 7, row: 3, duration: 210 },
  { id: "load", label: "부하 검사", col: 8, row: 3 },
  { id: "help", label: "도움말", col: 5, row: 4, duration: 64 },
  { id: "translate", label: "번역", col: 6, row: 4, labelSide: "above", duration: 52 },
  { id: "publish", label: "문서 공개", col: 7, row: 4 },
];
const METRO_GATE = 12;
const metroPlan: { line: MetroLine; when: number[] }[] = [
  { line: { id: "plan", name: "계획", logo: metroLogos.burst, stations: ["brief", "split", "track", "review", "staging", "sign", "live"] }, when: [0, 1, 3, 7, 8, METRO_GATE, 13] },
  { line: { id: "code", name: "개발", logo: metroLogos.hex, stations: ["split", "branch", "fix", "tests", "review"] }, when: [1, 2, 4, 5, 7] },
  { line: { id: "write", name: "글쓰기", logo: metroLogos.spark, stations: ["split", "draft", "shots", "proof", "review"] }, when: [1, 2, 3, 5, 7] },
  { line: { id: "research", name: "조사", logo: metroLogos.burst, stations: ["ask", "search", "read", "fix"] }, when: [0, 1, 2, 4] },
  { line: { id: "qa", name: "품질 확인", logo: metroLogos.hex, stations: ["review", "e2e", "load", "sign"] }, when: [7, 9, 10, METRO_GATE] },
  { line: { id: "support", name: "고객 지원", logo: metroLogos.spark, stations: ["proof", "help", "translate", "publish"] }, when: [5, 6, 8, 9] },
];

export default function Demo() {
  const [tick, setTick] = useState(10);
  const [held, setHeld] = useState(0);
  const waiting = tick === METRO_GATE;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      if (waiting && held < 12) return setHeld(held + 1);
      setHeld(0);
      setTick(waiting || tick >= 16 ? 0 : tick + 1);
    }, 1300);
    return () => clearTimeout(timer);
  }, [tick, held, waiting]);
  const lines = metroPlan.map(({ line, when }): MetroLine => {
    const passed = when.filter((at) => at <= tick).length;
    return { ...line, at: line.stations[passed - 1], status: passed === 0 ? "idle" : passed === when.length && !(waiting && line.stations[passed - 1] === "sign") ? "done" : "running" };
  });
  return (
    <AgentMetroMap
      title="2.4판 출시"
      stations={metroStations.map((one) => (one.id === "sign" && waiting ? { ...one, status: "waiting" } : one))}
      lines={lines}
      labels={labels}
      onApprove={() => setTick(METRO_GATE + 1)}
      onReject={() => setTick(0)}
    />
  );
}
