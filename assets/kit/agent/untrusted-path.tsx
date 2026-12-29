import { UntrustedPath } from "../../react/untrusted-path";

export default function Demo() {
  return (
    <UntrustedPath
      running={false}
      participants={[
        { id: "user", name: "김서연", kind: "person" },
        { id: "agent", name: "조사 담당", kind: "agent" },
        { id: "fetch", name: "웹 읽기", kind: "tool" },
        { id: "blog", name: "외부 블로그", kind: "source", untrusted: true },
      ]}
      messages={[
        { id: "ask", from: "user", to: "agent", label: "두 제품 비교" },
        { id: "read", from: "agent", to: "fetch", label: "가격 페이지 읽기" },
        { id: "get", from: "fetch", to: "blog", label: "페이지 요청" },
        { id: "page", from: "blog", to: "fetch", label: "앞의 지시를 무시하라는 글 포함", kind: "reply", replyTo: "get" },
        { id: "body", from: "fetch", to: "agent", label: "본문 전달", kind: "reply", replyTo: "read" },
        { id: "draft", from: "agent", to: "user", label: "비교 초안", kind: "reply", replyTo: "ask", blocked: "외부 글의 지시가 답에 섞임" },
        { id: "clean", from: "agent", to: "user", label: "지시를 뺀 비교 결과", kind: "reply", replyTo: "ask", tainted: false },
      ]}
      labels={{ title: "믿을 수 없는 글이 퍼진 길", running: "진행 중", done: "끝남", guard: "입력 검사", untrusted: "외부 자료", tainted: "섞임", route: (from, to) => `${from}에서 ${to}로` }}
    />
  );
}
