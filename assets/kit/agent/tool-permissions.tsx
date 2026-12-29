import { useState } from "react";

import { ToolPermissions, type MapAgent, type ToolPermissionsLabels } from "../../react/tool-permissions";

const agents: MapAgent[] = [
  { id: "ops", name: "운영 담당", status: "running", task: "배포 오류 살피기", tools: [
    { id: "shell", calls: [{ id: "s1", status: "done", at: 4000, duration: 340, input: { command: "tail -n 20 deploy.log" }, output: "연결 시간 초과 3건" }, { id: "s2", status: "running", at: 9000, input: { command: "npm test" } }] },
    { id: "read", calls: [{ id: "r1", status: "failed", at: 6000, duration: 1200, input: { path: "deploy.yml" }, error: "파일을 찾을 수 없습니다" }] },
    { id: "ticket" },
  ] },
  { id: "scout", name: "조사 담당", status: "waiting", tools: [{ id: "web", calls: [{ id: "w1", status: "done", at: 2000, duration: 2100, input: "연결 시간 초과 원인", output: "문서 4건" }] }] },
];
const labels: Partial<ToolPermissionsLabels> = {
  title: "쓸 수 있는 도구", agentStatus: { queued: "대기", running: "진행 중", waiting: "확인 필요", done: "완료", failed: "실패" }, callStatus: { queued: "대기", running: "진행 중", done: "완료", failed: "실패" },
  calls: (n) => `${n}번 호출`, unused: "아직 쓰지 않음", noAccess: "권한 없음", took: (ms) => `${(ms / 1000).toFixed(1)}초 걸림`, replay: "다시 실행", show: "입력과 결과", hide: "접기",
  input: "입력", output: "결과", edit: "입력 고치기", reset: "고친 내용 취소", invalid: "JSON 형식이 올바르지 않습니다.", close: "도구 상세 닫기", empty: "에이전트가 없습니다",
};

export default function Demo() {
  const [team, setTeam] = useState(agents);
  return (
    <ToolPermissions
      agents={team}
      tools={[{ id: "shell", name: "터미널", description: "명령 실행" }, { id: "read", name: "파일 읽기", description: "작업 폴더 안에서만" }, { id: "ticket", name: "문의함", description: "문의 읽기" }, { id: "web", name: "웹 검색", description: "공개된 페이지" }]}
      onReplay={(call, input, tool, agent) =>
        setTeam((now) => now.map((one) => (one.id !== agent.id ? one : { ...one, tools: one.tools.map((has) => (has.id !== tool.id ? has : { ...has, calls: [...(has.calls ?? []), { ...call, id: `${tool.id}-again-${has.calls?.length ?? 0}`, input, status: "queued", at: undefined, duration: undefined, output: undefined, error: undefined }] })) })))
      }
      labels={labels}
    />
  );
}
