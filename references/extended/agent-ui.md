# 에이전트 화면 컴포넌트 (React)

AI 에이전트의 실행 과정, 승인, 대화처럼 [컴포넌트 키트](kit.md)에 없는 화면을 React로 만들 때 씁니다. React를 쓰지 않는 프로젝트에는 해당하지 않습니다.

실제로 움직이는 예제와 코드는 [에이전트 컴포넌트 페이지](../../assets/kit/agent.html)에 있습니다. `jstyle kit`으로 키트를 연 뒤 왼쪽 메뉴의 **에이전트 컴포넌트**를 누릅니다. 이 페이지의 컴포넌트나 예제(`assets/kit/agent/`)를 고치면 `node scripts/build_agent_page.mjs`로 묶음을 다시 만듭니다.

## 고르는 기준

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-activity-log` | 에이전트가 한 일을 시간 순서로 보여 줄 때. 하위 에이전트로 갈라졌다가 합쳐지는 흐름, 기록 안의 승인 요청 | 사람만 남기는 변경 이력. 키트의 처리 내역을 씁니다 |
| `approval-card` | 에이전트가 도구를 실행하기 전에 허락을 받을 때. 위험도와 만료 시간이 있는 요청 | 여러 단계의 업무 결재. 키트의 검토 단계를 씁니다 |
| `permission-request` | 에이전트에게 권한을 한 번, 일정 시간, 항상 가운데 골라 줄 때. 허용한 뒤 취소할 수 있어야 하는 요청 | 한 번의 실행만 허락하면 될 때. `approval-card`를 씁니다 |
| `agent-plan` | 실행 전에 단계를 고치고 순서를 바꿀 때, 실행 중 단계별 진행을 보일 때 | 이미 끝난 일의 기록. `agent-activity-log`를 씁니다 |
| `tool-call-card` | 도구 호출 한 건의 인자, 결과, 오류를 펼쳐 볼 때. 여러 건은 `ToolCallGroup`으로 묶습니다 | 호출 사이의 시간 관계. `trace-waterfall`을 씁니다 |
| `trace-waterfall` | 개발자가 모델·도구 호출의 시간, 비용, 느린 구간을 분석할 때 | 일반 사용자에게 보이는 진행 상황. `agent-activity-log`를 씁니다 |
| `run-controls` | 실행 중에 지시를 더하고, 대기열에 넣고, 중지할 때 | 실행을 조작하지 않는 대화. `chat-composer`를 씁니다 |
| `chat-composer` | 대화 입력란에서 모델, 폴더, 앱을 고르고 첨부나 음성 입력을 받을 때 | 한 줄 검색이나 일반 폼. 키트의 입력란을 씁니다 |
| `cited-answer` | 답변의 문장마다 출처를 달고 인용문을 확인하게 할 때 | 출처가 없는 답변 |
| `context-window` | 컨텍스트에 무엇이 얼마나 들어 있는지 보이고 줄이게 할 때 | 요금제 사용량처럼 구성 항목이 없는 값 |

## 붙이는 방법

```text
node <skill>/bin/jstyle.mjs add
node <skill>/bin/jstyle.mjs add agent-activity-log approval-card --to src/components/ui
```

- 복사한 파일은 `react`만 불러오며 React 19 이상이 필요합니다. 스타일은 파일 안에 있습니다.
- 복사한 뒤에는 프로젝트의 코드입니다. 내용을 고친 파일은 `--force` 없이 덮어쓰지 않습니다.
- `kit.css`가 있으면 키트의 색·모서리·글꼴과 `data-jk-theme`, `data-jk-scheme`을 따릅니다. 없으면 자체 값을 쓰고, 다크 모드는 `.dark`나 `data-theme="dark"`로 켭니다.
- 기본 글자는 영어입니다. 한국어 화면에서는 `labels`로 바꿉니다. `approval-card`의 단추 글자는 `approveLabel`, `denyLabel`, `editLabel`, `alwaysLabel`로, `permission-request`의 미리 보기 제목은 `previewTitle`로 바꿉니다.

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
- `permission-request`의 `risk="destructive"`는 항상 허용을 제공하지 않습니다. 허용 기간이 끝났을 때 실제 권한을 거두는 일은 서버가 합니다.
- `chat-composer`의 `approval`은 서버의 승인 상태를 그대로 넣습니다. 누르자마자 승인된 것처럼 바꾸지 않습니다. 음성 인식, 첨부, 모델, 앱은 해당 속성을 넣을 때만 나타납니다.
- `context-window`의 압축과 제거는 요청만 알립니다. 압축이 끝나면 줄어든 `parts`를 다시 넣습니다.
- `trace-waterfall`의 `start`, `end`, `now`는 추적을 시작한 뒤 흐른 ms이고, `startedAt`만 실제 시각입니다.
- `agent-activity-log`의 `replay`는 소개나 시연에만 씁니다. 실제 실행 화면에서는 새 기록을 `entries`에 더합니다.
- `jstyle check`는 `.tsx` 안의 스타일을 읽지 않으므로 색을 고친 뒤에는 밝은 화면과 다크 모드를 캡처로 확인합니다.
