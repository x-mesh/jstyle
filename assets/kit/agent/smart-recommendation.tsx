import { SmartRecommendation } from "../../react/smart-recommendation";

export default function Demo() {
  return (
    <SmartRecommendation
      title="자료를 맞추는 방법"
      options={[
        { id: "part", label: "바뀐 것만 맞추기", reason: "지난번 이후 파일 3개만 바뀌었습니다. 전부 맞추면 12분이 더 걸립니다.", signal: 3 },
        { id: "all", label: "전부 다시 맞추기", reason: "처음부터 다시 만듭니다. 형식을 바꾼 뒤에 알맞습니다.", signal: 1 },
      ]}
      defaultOpen
      labels={{ signals: ["근거 없음", "근거 약함", "근거 있음", "근거 충분"], alternative: "다른 방법", alternatives: "다른 방법", recommended: "추천", accept: (option) => option, accepted: (option) => `${option} 선택함`, undo: "되돌리기" }}
    />
  );
}
