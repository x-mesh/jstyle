import { QuickDecisions, type QuickDecisionsLabels } from "../../react/quick-decisions";

const labels: Partial<QuickDecisionsLabels> = { needYou: (n) => `답을 기다리는 일 ${n}건`, clear: "모두 답했습니다", empty: "기다리는 결정이 없습니다. 새로 생기면 여기에 나옵니다." };

export default function Demo() {
  return (
    <QuickDecisions
      decisions={[
        { id: "ship", title: "요금제 페이지를 오늘 공개할까요?", detail: "검사 128건을 모두 통과했습니다.", primary: "공개", secondary: "내일 공개" },
        { id: "refund", title: "9만 원 환불을 승인할까요?", detail: "정책 한도보다 1만 원 많습니다.", primary: "승인", secondary: "담당자에게 전달" },
        { id: "docs", title: "도움말의 예전 화면을 새 화면으로 바꿀까요?", primary: "바꾸기", secondary: "그대로 두기", collapsed: true },
      ]}
      labels={labels}
    />
  );
}
