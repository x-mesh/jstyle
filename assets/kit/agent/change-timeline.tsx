import { ChangeTimeline, type DiffEdit } from "../../react/change-timeline";

const edits: DiffEdit[] = [
  { at: 4, file: "src/lib/limit.ts", added: 14, removed: 3, diff: [{ type: "del", text: "return hits > 100;" }, { type: "add", text: "const hits = await count(key);" }, { type: "add", text: "return hits > LIMIT;" }] },
  { at: 21, file: "src/lib/limit.ts", added: 5, removed: 1, diff: [{ type: "ctx", text: "const hits = await count(key);" }, { type: "add", text: "const wait = secondsLeft(key);" }] },
  { at: 48, file: "src/api/chat.ts", added: 9, removed: 2 },
  { at: 77, file: "tests/limit.test.ts", added: 22, removed: 0, diff: [{ type: "add", text: "expect(await limit('a')).toBe(true);" }] },
];

export default function Demo() {
  return (
    <ChangeTimeline
      agent={{ id: "coder", name: "개발" }}
      context="요청 횟수 제한"
      edits={edits}
      elapsed={96}
      duration={120}
      labels={{ editing: (file) => `${file} 고치는 중`, starting: "시작하는 중", edit: (time, file) => `${time}에 고침: ${file}`, noPreview: "이 수정은 미리 볼 내용이 없습니다" }}
    />
  );
}
