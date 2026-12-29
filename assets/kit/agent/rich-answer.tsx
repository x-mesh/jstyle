import { useEffect, useState } from "react";
import { RichAnswer, type RichAnswerLabels } from "../../react/rich-answer";

const labels: Partial<RichAnswerLabels> = {
  copy: "복사", copied: "복사됨", copyFailed: "복사하지 못했습니다", regenerate: "다시 답하기", stop: "멈추기", helpful: "도움이 됐습니다", notHelpful: "도움이 안 됐습니다", wrong: "무엇이 아쉬웠나요?",
  reasons: ["정확하지 않음", "출처가 틀림", "너무 김", "오래된 정보"], related: "이어서 물어보기", sources: "출처", source: (n, name) => (name ? `출처 ${n}: ${name}` : `출처 ${n}`),
};
const topics = [
  { question: "환불은 언제까지 되나요?", answer: "환불은 **결제일부터 7일 안에** 신청할 수 있습니다[1].\n\n- 사용하지 않은 좌석은 전액 돌려받습니다[1]\n- 이미 쓴 좌석은 남은 날짜만큼 계산합니다[2]\n\n해외 카드는 영업일로 5일쯤 더 걸립니다[2]." },
  { question: "영수증도 다시 받을 수 있나요?", answer: "네, **결제 내역**에서 언제든 다시 받을 수 있습니다[1].\n\n- 환불한 결제는 취소 영수증이 함께 나옵니다[1]\n- 좌석별 금액은 영수증 아래쪽에 적혀 있습니다[2]" },
  { question: "일부 좌석만 환불할 수 있나요?", answer: "네, **필요 없는 좌석만** 골라 환불할 수 있습니다[2].\n\n- 사용하지 않은 좌석은 전액 돌려받습니다[1]\n- 남은 좌석은 그대로 쓸 수 있습니다[2]" },
];

export default function Demo() {
  const [topic, setTopic] = useState(topics[0]);
  const { question, answer } = topic;
  const [length, setLength] = useState(answer.length);
  const streaming = length < answer.length;
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setLength((n) => n + 6), 60);
    return () => clearTimeout(timer);
  }, [length, streaming]);
  return (
    <RichAnswer
      question={question}
      answer={answer.slice(0, length)}
      streaming={streaming}
      animate={false}
      sources={[
        { name: "도움말", title: "환불 정책", snippet: "결제일부터 7일 안에 신청하면 전액을 돌려드립니다." },
        { name: "요금 안내", title: "좌석 계산 방법", snippet: "사용한 좌석은 남은 날짜에 맞춰 계산합니다." },
      ]}
      followUps={topics.filter((t) => t !== topic).map((t) => t.question)}
      onFollowUp={(asked) => {
        setTopic(topics.find((t) => t.question === asked) ?? topic);
        setLength(1);
      }}
      onRegenerate={() => setLength(1)}
      onStop={() => setLength(answer.length)}
      onFeedback={() => {}}
      labels={labels}
    />
  );
}
