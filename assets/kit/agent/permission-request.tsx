import { PermissionRequest } from "../../react/permission-request";

const labels = {
  asks: (action: React.ReactNode) => `· ${action} 권한 요청`,
  risk: { risky: "주의", destructive: "위험" },
  once: "한 번",
  timed: (minutes: number) => `${minutes}분`,
  always: "항상",
  allow: "허용",
  deny: "거절",
};

export default function Demo() {
  return (
    <>
      <PermissionRequest
        agent={{ name: "배포 도우미", model: "Opus" }}
        action="main에 푸시"
        target="acme/web"
        risk="risky"
        reason="검토가 끝난 변경입니다"
        previewTitle="바뀌는 파일"
        preview={[{ id: "1", label: "pricing.tsx", meta: "+12 −4" }]}
        labels={labels}
      />
      <PermissionRequest agent={{ name: "정리 도우미" }} action="테이블 삭제" target="invoices_old" risk="destructive" labels={labels} />
    </>
  );
}
