import { AgentWorkbench, type AgentWorkbenchLabels } from "../../react/agent-workbench";

const labels: Partial<AgentWorkbenchLabels> = {
  files: "파일", done: "완료", working: "일하는 중…", idle: "대기", reading: "읽는 중", scope: "권한", about: "정보",
  earlier: (count) => `이전 단계 ${count}개`, more: (count) => `${count}개 더 보기`, fewer: "접기", used: (tools) => `이 요청에 쓴 도구: ${tools}`, did: (steps) => `이 요청에서 한 일: ${steps}`,
};

export default function Demo() {
  return (
    <AgentWorkbench
      title="견적서 만들기"
      user={{ name: "박지훈", message: "지난달 견적서를 참고해서 새 거래처 견적을 만들어 줘." }}
      agent={{ id: "quote", name: "견적 담당", subtitle: "큰 모델", details: [{ label: "맡은 범위", value: "영업 자료" }] }}
      tools={[
        { id: "sheet", name: "표 계산", scope: "읽기와 쓰기", last: "단가표 열기", when: "2분 전" },
        { id: "mail", name: "메일", scope: "읽기만", last: "거래처 메일 찾기", when: "4분 전" },
        { id: "calendar", name: "일정", scope: "읽기만" },
      ]}
      files={[
        { id: "last", name: "8월 견적서", meta: "3쪽" },
        { id: "price", name: "단가표", meta: "120줄" },
        { id: "terms", name: "거래 조건", meta: "2쪽" },
      ]}
      reading="price"
      steps={[
        { id: "1", text: "거래처 메일 확인", at: "mail" },
        { id: "2", text: "지난달 견적서 읽기", at: "files" },
        { id: "3", text: "할인 조건 비교", at: "files" },
        { id: "4", text: "품목별 금액 계산", at: "sheet", running: true },
      ]}
      labels={labels}
    />
  );
}
