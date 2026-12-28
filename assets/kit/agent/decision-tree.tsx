import { DecisionTree, type Decision, type DecisionTreeLabels } from "../../react/decision-tree";

const labels: Partial<DecisionTreeLabels> = {
  title: "열린 결정", waiting: (n) => `${n}건 대기`, previous: "이전 결정", next: "다음 결정", risks: { high: "위험 높음", medium: "위험 보통" },
  pick: "에이전트 추천", other: "다른 방법", write: "지시할 내용 입력", send: "보내기", empty: "기다리는 결정이 없습니다.",
};
const decisions: Decision[] = [
  {
    id: "plan", question: "계약 중간에 요금제를 낮춰 달라는 요청을 받을까요?", context: "좌석 40개, 계약은 6개월 남았습니다.", agent: "갱신 담당", risk: "medium",
    options: [
      { label: "요청대로 낮추기", effects: [{ text: "월 매출 240만 원 감소", note: "현재 요금과 낮춘 요금의 차이입니다", source: "청구 내역" }, "계약은 유지됩니다"] },
      { label: "사용량 요금제 제안", effects: ["월 매출 90만 원 감소", "담당자가 한 번 더 연락합니다"], pick: true },
    ],
  },
  { id: "region", question: "새 고객의 자료를 어느 지역에 저장할까요?", agent: "도입 담당", options: [{ label: "서울", pick: true }, { label: "도쿄" }] },
];

export default function Demo() {
  const save = () => new Promise<string>((done) => setTimeout(() => done("고객에게 보낼 답변을 작성했습니다."), 900));
  return <DecisionTree decisions={decisions} onChoose={save} labels={labels} />;
}
