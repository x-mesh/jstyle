# 에이전트 화면 컴포넌트 (React)

AI 에이전트의 실행 기록과 승인 요청처럼 [컴포넌트 키트](kit.md)에 없는 화면을 React로 만들 때 씁니다. React를 쓰지 않는 프로젝트에는 해당하지 않습니다. 이 묶음은 시험 단계이며 두 개가 들어 있습니다.

## 고르는 기준

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-activity-log` | 에이전트가 한 일을 시간 순서로 보여 줄 때. 하위 에이전트로 갈라졌다가 합쳐지는 흐름, 기록 안의 승인 요청 | 사람만 남기는 변경 이력. 키트의 처리 내역을 씁니다 |
| `approval-card` | 에이전트가 도구를 실행하기 전에 허락을 받을 때. 위험도와 만료 시간이 있는 요청 | 여러 단계의 업무 결재. 키트의 검토 단계를 씁니다 |

## 붙이는 방법

```text
node <skill>/bin/jstyle.mjs add
node <skill>/bin/jstyle.mjs add agent-activity-log approval-card --to src/components/ui
```

- 복사한 파일은 `react`만 불러오며 React 19 이상이 필요합니다. 스타일은 파일 안에 있습니다.
- 복사한 뒤에는 프로젝트의 코드입니다. 내용을 고친 파일은 `--force` 없이 덮어쓰지 않습니다.
- `kit.css`가 있으면 키트의 색·모서리·글꼴과 `data-jk-theme`, `data-jk-scheme`을 따릅니다. 없으면 자체 값을 쓰고, 다크 모드는 `.dark`나 `data-theme="dark"`로 켭니다.
- 기본 글자는 영어입니다. 한국어 화면에서는 `labels`로 바꿉니다. `approval-card`의 단추 글자는 `approveLabel`, `denyLabel`, `editLabel`, `alwaysLabel`로 바꿉니다.

```tsx
<AgentActivityLog
  title="실행 기록"
  entries={entries}
  labels={{ approve: "승인", notNow: "나중에", approved: "승인함", replay: "다시 재생", entries: "실행 기록 목록", count: (n) => `${n}건` }}
/>
```

## 지킬 점

- `approval-card`의 단축키(⌘/Ctrl+Enter 승인, Escape 거절)는 초점이 그 카드 안에 있을 때만 동작합니다. 화면 전체 단축키로 바꾸지 않습니다. 카드가 여러 개면 한 번에 모두 승인됩니다.
- `expiresIn`이 끝나면 거절로 처리합니다. 자동 승인으로 바꾸지 않습니다.
- `agent-activity-log`의 `replay`는 소개나 시연에만 씁니다. 실제 실행 화면에서는 새 기록을 `entries`에 더합니다.
- `jstyle check`는 `.tsx` 안의 스타일을 읽지 않으므로 색을 고친 뒤에는 밝은 화면과 다크 모드를 캡처로 확인합니다.
