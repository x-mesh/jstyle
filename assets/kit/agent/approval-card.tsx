import { ApprovalCard } from "../../react/approval-card";

const labels = {
  approved: "승인함",
  alwaysApproved: "항상 허용함",
  denied: "거절함",
  expired: "시간이 지나 거절됨",
  expiresIn: (clock: string) => `${clock} 남음`,
  risk: { low: "낮음", medium: "보통", high: "높음" },
};

export default function Demo() {
  return (
    <>
      <ApprovalCard
        title="invoices.legacy_total 삭제"
        description="41,203행을 옮긴 뒤 열을 지웁니다"
        risk="high"
        allowAlways={false}
        expiresIn={900}
        details={[{ label: "요청", value: "정리 도우미" }]}
        approveLabel="승인"
        denyLabel="거절"
        labels={labels}
      />
      <ApprovalCard title="설정 파일 읽기" description="config.json 한 개를 읽습니다" risk="low" approveLabel="승인" denyLabel="거절" alwaysLabel="항상 허용" labels={labels} />
    </>
  );
}
