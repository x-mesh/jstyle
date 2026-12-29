import { WritingHelper } from "../../react/writing-helper";

// 예제라서 정해진 답을 돌려줍니다. 실제로는 앱의 모델을 부릅니다.
const examples: Record<string, string> = {
  "안내 메일을 짧게": "이렇게 줄여 볼 수 있습니다.\n\n“12월 8일 오전 2시부터 30분 동안 점검합니다. 이 시간에는 주문할 수 없습니다.”\n\n줄일 메일을 붙여 넣으면 그 글로 다시 써 드립니다.",
  "더 정중하게": "이렇게 바꿔 볼 수 있습니다.\n\n“번거로우시겠지만 금요일까지 확인해 주시면 감사하겠습니다.”\n\n바꿀 글을 붙여 넣으면 그 글로 다시 써 드립니다.",
};
const respond = (message: string) =>
  new Promise<string>((resolve) =>
    window.setTimeout(() => resolve(examples[message.trim()] ?? "글을 받았습니다. 이 화면은 예제라서 정해진 답만 보여 줍니다. 실제 앱에서는 다듬은 글이 여기에 나옵니다."), 900),
  );

export default function Demo() {
  return (
    <WritingHelper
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
