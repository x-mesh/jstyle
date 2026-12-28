import { useEffect, useState } from "react";
import { DeepResearchProgress, type DeepResearchLabels, type ResearchSection, type ResearchSource } from "../../react/deep-research-progress";

const labels: Partial<DeepResearchLabels> = {
  region: (question) => `자료 조사: ${question}`, done: "완료", stopped: "멈춤", sources: { queued: "대기", reading: "읽는 중", read: "읽음", skipped: "제외" }, words: (n) => `${n.toLocaleString("ko")}자`,
  deeperTag: "추가 조사", deeper: "더 조사", stop: "멈추기", open: "보고서 열기",
};
const sources: ResearchSource[] = [
  { id: "a", title: "소규모 팀의 자동 검토 도입", domain: "example.com", status: "read", quote: "자동 검토를 쓰는 팀은 되돌린 배포가 38% 적었습니다.", mark: "38% 적었습니다" },
  { id: "b", title: "코드 검토 시간 조사", domain: "example.org", status: "read" },
  { id: "c", title: "검토 도구 비교", domain: "example.net", status: "reading" },
  { id: "d", title: "유료 시장 보고서", domain: "example.edu", status: "skipped" },
];
const first: ResearchSection[] = [
  { id: "1", title: "누가 도입하고 있나", status: "done", summary: "10명 이하 팀이 가장 빠르게 늘고 있습니다.", words: 620, cites: ["a", "b"] },
  { id: "2", title: "효과가 확인됐나", status: "writing", summary: "배포 실패와 검토 시간을 비교합니다.", words: 310, cites: ["b"] },
  { id: "3", title: "비용은 얼마나 드나", status: "queued" },
];

export default function Demo() {
  const [elapsed, setElapsed] = useState(214);
  const [running, setRunning] = useState(true);
  const [sections, setSections] = useState(first);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <DeepResearchProgress
      question="자동 코드 검토가 효과가 있나요?"
      agent={{ id: "scout", name: "조사 담당" }}
      sources={sources}
      sections={sections}
      elapsed={elapsed}
      status={running ? "running" : "stopped"}
      onStop={() => setRunning(false)}
      onDeeper={(id) => setSections((all) => all.map((one) => (one.id === id ? { ...one, deeper: true } : one)))}
      labels={labels}
    />
  );
}
