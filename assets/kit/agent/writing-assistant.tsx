import { WritingAssistant } from "../../react/writing-assistant";

// 예제라서 정해진 답을 돌려줍니다. 실제로는 앱의 모델을 부릅니다.
const respond = (message: string) =>
  new Promise<string>((resolve) => window.setTimeout(() => resolve(`이렇게 줄여 볼 수 있습니다.\n\n“${message}”\n\n더 정중하게 바꿔 드릴까요?`), 900));

export default function Demo() {
  return (
    <WritingAssistant
      respond={respond}
      name="글 다듬기"
      tagline="메일과 문서"
      greeting="다듬을 글을 붙여 넣어 주세요"
      suggestions={["안내 메일을 짧게", "더 정중하게"]}
      placeholder="다듬을 글 입력"
      lang="ko-KR"
      labels={{ listening: "듣는 중…", dictate: "말로 입력", stop: "듣기 멈춤", send: "보내기", thinking: "생각하는 중", failed: "답을 받지 못했습니다.", retry: "다시 시도" }}
    />
  );
}
