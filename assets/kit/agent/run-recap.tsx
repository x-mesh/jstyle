import { useState } from "react";

import { RunRecap, type RunRecapLabels } from "../../react/run-recap";

const labels: Partial<RunRecapLabels> = {
  needs: "확인 필요", failed: "실패", done: "완료", review: "살펴보기", retry: "다시 시도", undo: "되돌리기", undone: "되돌림", redo: "다시 적용",
  error: "처리하지 못했습니다. 다시 눌러 주세요.", empty: "없음", more: (count) => `${count}개 더 보기`, fewer: "접기",
};
const day = (time: string) => `2026-09-24T${time}:00`;

export default function Demo() {
  const [opened, setOpened] = useState("");
  return (
    <>
      <RunRecap
        title="자리를 비운 동안"
        since={day("09:00")}
        until={day("13:30")}
        locale="ko-KR"
        events={[
          { id: "1", at: day("09:20"), kind: "done", title: "문의 답변 보냄", count: 38 },
          { id: "2", at: day("10:05"), kind: "failed", title: "재고 자료 받기", detail: "창고 서버가 답하지 않았습니다." },
          { id: "3", at: day("10:40"), kind: "done", title: "어제 매출 정리" },
          { id: "4", at: day("11:15"), kind: "needs", title: "환불 12만 원", detail: "규정에 없는 사유입니다.", action: "허락", doneLabel: "허락함" },
          { id: "5", at: day("12:10"), kind: "done", title: "회의록 공유" },
          { id: "6", at: day("12:50"), kind: "done", title: "상품 사진 이름 정리", count: 214 },
          { id: "7", at: day("13:05"), kind: "needs", title: "행사 문구 초안" },
        ]}
        labels={labels}
        onAction={(event, what) => {
          if (what === "review") return setOpened(event.title);
          return new Promise((resolve) => setTimeout(resolve, 700));
        }}
        onUndo={() => {}}
        onRedo={() => {}}
      />
      {opened && <p style={{ color: "var(--jk-sub)" }} role="status">살펴볼 항목으로 ‘{opened}’ 선택함</p>}
    </>
  );
}
