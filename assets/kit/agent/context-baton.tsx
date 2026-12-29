import { useState } from "react";
import { ContextBaton, type ContextBatonLabels, type RelayInstance, type RelayTask } from "../../react/context-baton";

const labels: Partial<ContextBatonLabels> = { title: "조사 이어받기", instance: { working: "작업 중", "handing-off": "넘기는 중", retired: "종료", idle: "대기", done: "완료" }, task: { queued: "대기", working: "진행 중", done: "완료" }, note: (tokens) => `인계 메모${tokens ? ` · ${tokens}` : ""}`, usage: (used, limit) => `${limit} 토큰 중 ${used}`, next: "다음 에이전트 자리" };
const steps: { instances: RelayInstance[]; owner: string }[] = [
  { owner: "a", instances: [{ id: "a", name: "조사 담당 1", status: "working", activity: "고객 후기 읽는 중", used: 188_000, limit: 200_000 }, { id: "b", name: "조사 담당 2", status: "idle", used: 0, limit: 200_000 }] },
  { owner: "a", instances: [{ id: "a", name: "조사 담당 1", status: "handing-off", used: 194_000, limit: 200_000 }, { id: "b", name: "조사 담당 2", status: "idle", used: 6_000, limit: 200_000 }] },
  { owner: "b", instances: [{ id: "a", name: "조사 담당 1", status: "retired", used: 194_000, limit: 200_000 }, { id: "b", name: "조사 담당 2", status: "working", activity: "요금제 비교 중", used: 47_000, limit: 200_000 }] },
];

export default function Demo() {
  const [step, setStep] = useState(0);
  const { instances, owner } = steps[step];
  const tasks: RelayTask[] = [
    { id: "pages", title: "업체 소개 수집", source: "사이트 12곳", kind: "web", tokens: 74_000, owner: "a", status: "done" },
    { id: "reviews", title: "고객 후기 읽기", source: "후기 340개", kind: "reviews", tokens: 98_000, owner: "a", status: step === 0 ? "working" : "done" },
    { id: "price", title: "요금제 비교", kind: "table", owner, status: step === 2 ? "working" : "queued" },
  ];
  return (
    <>
      <ContextBaton instances={instances} tasks={tasks} handoffs={[{ from: "a", to: "b", summary: "업체 12곳 중 3곳이 조건에 맞습니다. 요금은 아직 비교하지 않았습니다.", tokens: 6_000 }]} labels={labels} />
      <button type="button" className="jk-btn" style={{ justifySelf: "start" }} onClick={() => setStep((n) => (n + 1) % steps.length)}>{step === 2 ? "처음부터 보기" : "다음 상태 보기"}</button>
    </>
  );
}
