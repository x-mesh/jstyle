import { AgentSearchList } from "../../react/agent-search-list";

export default function Demo() {
  return (
    <AgentSearchList
      title="작업 중인 에이전트"
      subtitle="12월 정산"
      agents={[
        {
          id: "lead", name: "정산 담당", status: "running", model: "큰 모델", task: "12월 거래 내역 맞추기", tokens: 48200, progress: 0.6,
          children: [{ id: "bank", name: "은행 내역 확인", status: "waiting", task: "계좌 연결을 기다리는 중", tokens: 3100 }],
          files: [{ id: "call", name: "거래내역.json", tool: "조회", size: "2KB", duration: "4초", detail: "불일치 2건", request: "12월 거래 내역을 모두 가져오기", response: "거래 1,284건, 금액이 다른 거래 2건" }],
        },
        { id: "note", name: "보고서 작성", status: "done", task: "월간 보고서 초안", tokens: 12900 },
        { id: "mail", name: "메일 발송", status: "failed", task: "거래처 안내 메일", tokens: 5400 },
      ]}
      files={[{ id: "plan", name: "정산 계획.md", size: "6KB", detail: "검토를 기다리는 중", request: "정산 순서를 정리해 줘", response: "1. 거래 맞추기\n2. 차액 확인\n3. 보고서 작성" }]}
      labels={{ back: "뒤로", icons: "아이콘으로 보기", list: "목록으로 보기", lineUp: "줄 맞춤", actions: "할 수 있는 일", name: "이름", kind: "종류", size: "크기", agent: "에이전트", file: "파일", empty: "비어 있는 폴더", status: { running: "진행 중", waiting: "대기", failed: "실패", done: "완료" }, open: "열기", quickLook: "미리 보기", close: "닫기", copy: "복사", copyId: "아이디 복사", copyRequest: "요청 복사", copyResponse: "응답 복사", copied: "복사됨", copyFailed: "복사하지 못함", request: "요청", response: "응답", tool: "도구", duration: "걸린 시간", updated: "바뀐 때", count: (agents, files) => `에이전트 ${agents}개, 파일 ${files}개`, tokens: (n) => `${n.toLocaleString("ko-KR")}토큰` }}
    />
  );
}
