import { TextChanges, type TextChangesLabels } from "../../react/text-changes";

const labels: Partial<TextChangesLabels> = {
  accept: "반영", reject: "그대로 두기", acceptAll: "모두 반영", rejectAll: "모두 그대로", undo: "되돌리기",
  decided: (done, total) => `${total}개 중 ${done}개 결정`, position: (at, total) => `${total}개 중 ${at}번째`,
  change: (before, after) => (before === "" ? `${after} 추가` : after === "" ? `${before} 삭제` : `${before} 대신 ${after}`),
};

export default function Demo() {
  return (
    <TextChanges
      label="환불 안내 문구"
      original="환불은 신청한 날부터 영업일 기준 7일 안에 처리됩니다. 문의가 많으면 늦어질 수 있습니다."
      suggested="환불은 신청한 날부터 영업일 기준 3일 안에 처리됩니다. 문의가 많으면 하루쯤 늦어질 수 있습니다."
      labels={labels}
    />
  );
}
