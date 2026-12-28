import { TokenGates, type TokenGatesLabels, type PetriPlace, type PetriTransition } from "../../react/token-gates";

const labels: Partial<TokenGatesLabels> = {
  start: "시작", pause: "멈춤", resume: "계속", reset: "처음으로", approve: "승인", asks: "승인 필요", works: "진행 중", ready: "시작 가능", done: "완료", finished: "모두 끝남",
  inPlay: "건", fired: "실행", inputs: (ready, total) => `${ready}/${total} 모임`, tokens: (n) => `${n}건`, stuck: (step) => `“${step}”에 처리할 건이 없음`,
};

const flowPlaces: PetriPlace[] = [
  { id: "api", label: "API 할 일", col: 0, row: 0, tokens: 1 },
  { id: "ui", label: "화면 할 일", col: 0, row: 1, tokens: 1 },
  { id: "docs", label: "문서 할 일", col: 0, row: 2, tokens: 1 },
  { id: "apiok", label: "API 준비됨", col: 2, row: 0 },
  { id: "uiok", label: "화면 준비됨", col: 2, row: 1 },
  { id: "draft", label: "문서 초안", col: 2, row: 2 },
  { id: "tested", label: "시험 통과", col: 4, row: 0.5 },
  { id: "approved", label: "문서 확정", col: 4, row: 2 },
  { id: "shipped", label: "배포됨", col: 6, row: 1.25, kind: "end" },
];

const flowSteps: PetriTransition[] = [
  { id: "build-api", label: "API 만들기", col: 1, row: 0, agent: { id: "build-api", name: "서버 담당" }, inputs: ["api"], outputs: ["apiok"] },
  { id: "build-ui", label: "화면 만들기", col: 1, row: 1, agent: { id: "build-ui", name: "화면 담당" }, inputs: ["ui"], outputs: ["uiok"] },
  { id: "write", label: "문서 쓰기", col: 1, row: 2, agent: { id: "write", name: "문서 담당" }, inputs: ["docs"], outputs: ["draft"] },
  { id: "integrate", label: "합쳐서 시험", col: 3, row: 0.5, agent: { id: "integrate", name: "시험 담당" }, inputs: ["apiok", "uiok"], outputs: ["tested"] },
  { id: "review", label: "문서 검토", col: 3, row: 2, agent: { id: "review", name: "검토 담당" }, inputs: ["draft"], outputs: ["approved"] },
  { id: "release", label: "배포", col: 5, row: 1.25, agent: { id: "release", name: "배포 담당" }, inputs: ["tested", "approved"], outputs: ["shipped"] },
];

const flowRun = [["build-api", "build-ui", "write"], ["integrate", "review"], "release"];

export default function Demo() {
  return <TokenGates name="v2.4 배포" places={flowPlaces} transitions={flowSteps} run={flowRun} pace={1100} autoPlay labels={labels} />;
}
