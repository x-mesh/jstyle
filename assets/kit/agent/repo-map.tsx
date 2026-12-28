import { RepoMap } from "../../react/repo-map";

export default function Demo() {
  return (
    <RepoMap
      title="누가 어디를 고치나"
      branch="fix/retry"
      agents={[
        { id: "dev", name: "개발", color: "#7c3aed", file: "src/pay/retry.ts", action: "edit", task: "주문 번호 유지" },
        { id: "fix", name: "정리", color: "#0f766e", file: "src/pay/retry.ts", action: "edit", task: "중복 제거" },
        { id: "read", name: "조사", color: "#c2410c", file: "src/order/flow.ts", action: "read", task: "호출 위치 찾기" },
      ]}
      files={[
        { path: "src/pay/retry.ts", lines: 214, edits: [{ agent: "dev", added: 18, removed: 6 }, { agent: "fix", added: 2, removed: 9 }] },
        { path: "src/pay/card.ts", lines: 158 },
        { path: "src/order/flow.ts", lines: 342 },
        { path: "src/order/total.ts", lines: 120, edits: [{ agent: "dev", added: 4, removed: 1 }] },
        { path: "tests/retry.test.ts", lines: 96, edits: [{ agent: "dev", added: 41, removed: 2 }] },
      ]}
      labels={{ lines: (n) => `${n}줄`, editing: (names) => `${names}: 고치는 중`, reading: (names) => `${names}: 읽는 중`, edited: (names) => `고친 에이전트: ${names}`, clash: (names) => `같은 파일을 함께 고치는 중: ${names}`, untouched: "아직 고치지 않음", hint: "파일을 누르면 누가 고쳤는지 나옵니다." }}
    />
  );
}
