import { AutonomyDial, type AutonomyDialLabels } from "../../react/autonomy-dial";

const labels: Partial<AutonomyDialLabels> = {
  title: "에이전트 권한", subtitle: "묻지 않고 해도 되는 일을 정합니다",
  stops: [["항상 묻기", "모든 작업이 답을 기다립니다"], ["위험할 때만", "안전한 작업은 바로 실행합니다"], ["모두 맡기기", "되돌릴 수 없는 작업만 묻습니다"]],
  risks: { safe: "안전", risky: "위험", destructive: "되돌릴 수 없음" }, runs: "바로 실행", asks: "먼저 묻기", lock: (action) => `${action}: 항상 묻기`,
};

export default function Demo() {
  return (
    <AutonomyDial
      actions={[
        { id: "read", label: "저장소 파일 읽기", detail: "작업 폴더 안", risk: "safe" },
        { id: "test", label: "테스트 실행", detail: "네트워크 차단", risk: "safe" },
        { id: "push", label: "작업 브랜치에 올리기", risk: "risky" },
        { id: "drop", label: "데이터베이스 표 삭제", risk: "destructive" },
      ]}
      defaultPinned={["push"]}
      labels={labels}
    />
  );
}
