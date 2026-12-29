import { useState } from "react";
import { PromptShelf, type PromptShelfLabels } from "../../react/prompt-shelf";

const labels: Partial<PromptShelfLabels> = { title: "프롬프트", use: "이 프롬프트 쓰기", copy: "복사", copied: "복사됨", copyFailed: "복사하지 못했습니다", finished: "완성된 프롬프트", ready: "바로 쓸 수 있습니다", filled: (n, total) => `${total}칸 중 ${n}칸 입력` };

export default function Demo() {
  const [used, setUsed] = useState("");
  return (
    <>
      <PromptShelf
        templates={[
          { id: "release", title: "출시 소식", category: "문서", body: "{버전} 출시 소식을 써 줘. 바뀐 점은 {변경}이야. 기능별로 묶고 마지막에 이전 방법을 적어 줘.", variables: { 버전: { default: "2.4.0" }, 변경: { description: "바뀐 점을 짧게 적습니다" } } },
          { id: "triage", title: "오류 정리", category: "고객 지원", body: "{화면}에서 생긴 오류를 급한 순서로 정리해 줘.", variables: { 화면: {} } },
          { id: "standup", title: "하루 요약", category: "팀", body: "어제 끝낸 일과 오늘 할 일을 다섯 줄로 요약해 줘." },
        ]}
        onUse={setUsed}
        labels={labels}
      />
      {used && <p role="status">보낸 프롬프트: {used}</p>}
    </>
  );
}
