import { ChangeSummary } from "../../react/change-summary";

export default function Demo() {
  return (
    <ChangeSummary
      title="지난주와 달라진 점"
      period="9월 14일~20일"
      labels={{ good: "좋아짐", bad: "나빠짐", empty: "달라진 점이 없습니다" }}
      changes={[
        { label: "처리한 문의", change: "6.1% 늘어 1,820건", tone: "good", direction: "up" },
        { label: "평균 답변 시간", change: "12초 줄어 3분 40초", tone: "good", direction: "down" },
        { label: "다시 연 문의", change: "0.4%p 늘어 2.1%", tone: "bad", direction: "up" },
        { label: "담당 에이전트", change: "4개로 같음", tone: "neutral" },
      ]}
    />
  );
}
