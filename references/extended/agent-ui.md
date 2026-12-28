# 에이전트 화면 컴포넌트 (React)

AI 에이전트의 실행 과정과 현황, 승인, 대화처럼 [컴포넌트 키트](kit.md)에 없는 화면을 React로 만들 때 씁니다. React를 쓰지 않는 프로젝트에는 해당하지 않습니다.

실제로 움직이는 예제와 코드는 [에이전트 컴포넌트 페이지](../../assets/kit/agent.html)에 있습니다. `jstyle kit`으로 키트를 연 뒤 왼쪽 메뉴의 **에이전트 컴포넌트**를 누릅니다. 페이지는 기본 구성과 [실행 현황](../../assets/kit/agent-status.html)으로 나뉩니다. 컴포넌트나 예제(`assets/kit/agent/`)를 고치면 `node scripts/build_agent_page.mjs`로 페이지를 다시 만들고, 새 컴포넌트는 `assets/kit/agent/pages.json`에도 넣습니다.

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

여러 에이전트와 작업의 현황을 보일 때는 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-monitor` | 에이전트 한 명이 지금 하는 일과 비용을 보이고, 허락·멈춤·재개를 받을 때 | 끝난 일의 자세한 기록. `agent-activity-log`를 씁니다 |
| `running-now` | 다른 화면을 보는 동안에도 실행 중인 작업 수와 확인 요청을 보일 때 | 작업이 주된 내용인 화면. `agent-task-card`나 `agent-queue`를 씁니다 |
| `agent-tree` | 하위 에이전트가 여러 단계로 나뉘고 비용을 가지별로 합산할 때 | 에이전트 사이의 시간 관계. `agent-lanes`를 씁니다 |
| `agent-lanes` | 최근 몇 분에서 한두 시간 동안 에이전트들이 동시에 한 일을 볼 때 | 하루가 넘는 범위. `workflow-run-timeline`을 씁니다 |
| `workflow-run-timeline` | 같은 워크플로의 여러 실행을 하루나 며칠 범위로 겹쳐 볼 때 | 호출 단위의 분석. `trace-waterfall`을 씁니다 |
| `agent-checkpoints` | 저장한 지점으로 되돌리고 다시 시도한 흐름을 보일 때 | 되돌릴 수 없는 기록 |
| `agent-task-card` | 보드나 목록에서 작업 한 건의 하위 작업과 담당을 보일 때 | 사람만 맡는 업무. 키트의 카드를 씁니다 |
| `agent-task-queue` | 에이전트 한 명이 이어서 할 일의 순서를 바꾸게 할 때 | 여러 작업자가 나눠 처리하는 대기열 |
| `agent-fleet` | 주 에이전트 여럿을 카드로 훑고 하나씩 펼쳐 볼 때 | 주 에이전트가 하나이고 단계가 깊을 때. `agent-tree`를 씁니다 |
| `agent-graph` | 에이전트와 도구 사이의 호출 관계와 빈도를 볼 때 | 순서와 걸린 시간. `trace-waterfall`을 씁니다 |
| `agent-board` | 에이전트의 일이 어느 프로젝트와 결과물로 이어졌는지 볼 때 | 진행 상태만 볼 때. `agent-task-card`를 씁니다 |
| `agent-queue` | 운영자가 여러 작업자의 진행, 밀림, 호출 한도를 볼 때 | 일반 사용자에게 보이는 할 일 목록 |

사람에게 묻거나 에이전트가 스스로 판단하는 과정을 보여 줄 때는 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `decision-card` | 에이전트의 질문에 보기를 고르거나 직접 답할 때 | 도구 실행을 허락할 때. `approval-card`를 씁니다 |
| `approval-gates` | 여러 에이전트의 승인 요청을 한곳에서 차례로 처리하고 입력을 고쳐 승인할 때 | 요청이 하나일 때. `approval-card`를 씁니다 |
| `decision-inbox` | 단추 두 개로 끝나는 짧은 결정을 모아 둘 때 | 선택지가 셋 이상일 때. `decision-card`를 씁니다 |
| `decision-tree` | 선택지마다 따라오는 결과를 비교해야 할 때 | 결과 설명이 필요 없는 질문. `decision-card`를 씁니다 |
| `agent-handoff` | 에이전트 사이에 넘어간 자료와 빠진 자료를 확인할 때 | 하위 에이전트의 계층. `agent-tree`를 씁니다 |
| `autonomy-dial` | 묻지 않고 실행할 작업의 범위를 설정할 때 | 한 번의 권한 요청. `permission-request`를 씁니다 |
| `confidence-gate` | 자동 처리 기준을 옮기며 오답이 얼마나 걸러지는지 볼 때 | 요청 하나의 판단 과정. `decision-loop`를 씁니다 |
| `decision-loop` | 요청 하나가 점수, 기준, 규칙을 거쳐 어디로 가는지 보일 때 | 판단이 여러 단계로 이어질 때. `decision-pipeline`을 씁니다 |
| `decision-pipeline` | 이어지는 판단 단계의 값, 점수, 시간, 비용을 보일 때 | 모델과 도구 호출의 분석. `trace-waterfall`을 씁니다 |
| `decision-table` | 정해 둔 규칙과 요청에 맞은 규칙을 보일 때 | 모델이 점수로 판단할 때. `decision-loop`를 씁니다 |
| `agent-ledger` | 에이전트가 바꾼 것을 골라 되돌리게 할 때 | 실행 과정의 기록. `agent-activity-log`를 씁니다 |
| `guardrail-funnel` | 운영자가 검사 단계별 차단 수와 사례를 볼 때 | 사용자에게 보이는 거절 안내 |

에이전트가 생각하고 답하는 과정이나 답변을 평가하고 고치는 화면을 만들 때는 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `ai-answer` | 출처 번호, 평가, 이어서 물을 질문까지 한 답변에 담을 때 | 문장마다 근거를 대조할 때. `cited-answer`를 씁니다 |
| `response-stream` | 작성 중인 답변을 멈추거나 이어 쓰게 할 때 | 이미 끝난 답변만 보일 때. `ai-answer`를 씁니다 |
| `thinking-state` | 답하기 전에 거친 단계를 짧게 보일 때 | 단계별 시간과 모델까지 보일 때. `reasoning-summary`를 씁니다 |
| `reasoning-summary` | 모델별 추론 시간, 토큰, 비용을 요약할 때 | 호출 하나하나의 분석. `trace-waterfall`을 씁니다 |
| `message-actions` | 답변 아래에 복사, 다시 답하기, 평가를 둘 때 | 답변 자체. `ai-answer`에는 이 단추가 들어 있습니다 |
| `prompt-library` | 빈칸이 있는 프롬프트를 골라 쓰게 할 때 | 자유롭게 묻는 입력란. `chat-composer`를 씁니다 |
| `prompt-history` | 질문을 고쳐 다시 물은 갈래를 보일 때 | 실행 상태를 되돌릴 때. `agent-checkpoints`를 씁니다 |
| `agent-steering` | 실행 중인 작업에 지시를 더할 때 | 실행 전의 계획 확인. `agent-plan`을 씁니다 |
| `voice-session` | 음성 대화의 상태와 응답 시간을 보일 때 | 녹음한 파일의 재생 |
| `deep-research-progress` | 여러 출처를 읽고 보고서를 쓰는 과정을 보일 때 | 짧은 검색 한 번. `thinking-state`를 씁니다 |
| `away-summary` | 돌아온 사람에게 그동안의 일을 요약할 때 | 답을 기다리는 결정만 모을 때. `decision-inbox`를 씁니다 |

모델과 비용, 에이전트가 읽고 기억하는 내용을 보일 때는 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `model-router` | 모델별 요청 비율과 대체 모델을 정해 배포할 때 | 대화에서 모델 하나를 고를 때 |
| `model-cascade` | 작은 모델부터 차례로 넘긴 효과를 비교할 때 | 요청 한 건의 실패 과정. `fallback-chain`을 씁니다 |
| `fallback-chain` | 요청 한 건이 어떤 모델을 거쳤는지 보일 때 | 여러 요청의 통계. `model-cascade`를 씁니다 |
| `model-usage` | 제공처와 모델별 사용량을 비교할 때 | 실행 한 번의 비용. `cost-waterfall`을 씁니다 |
| `token-budget` | 실행마다 쓴 토큰을 한도와 비교할 때 | 지금 대화가 쓴 양. `context-window`를 씁니다 |
| `cost-waterfall` | 실행 한 번에서 비용이 늘어난 단계를 찾을 때 | 시간이 오래 걸린 단계. `trace-waterfall`을 씁니다 |
| `cache-flow` | 캐시가 줄인 모델 호출을 보일 때 | 캐시 항목의 관리 |
| `context-compaction` | 압축할 때가 됐는지, 무엇을 요약했는지 목록으로 보일 때 | 크기 비교. `context-map`을 씁니다 |
| `context-map` | 무엇이 자리를 많이 차지하는지 견줄 때 | 항목을 직접 빼게 할 때. `context-window`를 씁니다 |
| `memory-panel` | 사용자가 기억을 고치고 지우게 할 때 | 의견에서 만든 규칙의 확인. `feedback-memory`를 씁니다 |
| `feedback-memory` | 의견과 거기서 만든 규칙을 함께 보일 때 | 의견과 관계없는 기억. `memory-panel`을 씁니다 |
| `tool-activity` | 날짜별로 많이 쓴 도구를 볼 때 | 호출 한 건의 내용. `tool-call-card`를 씁니다 |

모델을 고르고 사용량과 한도를 살피는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `model-picker` | 대화에서 모델 하나를 고르게 할 때 | 요청을 여러 모델에 나눌 때. `model-router`를 씁니다 |
| `model-fit` | 사용자의 컴퓨터에서 모델을 돌리는 앱에서 메모리를 견줄 때 | 서버에서만 도는 모델 |
| `model-pull` | 모델 파일을 내려받는 과정을 보일 때 | 일반 파일 올리기와 내려받기 |
| `usage-meter` | 요금제에서 쓴 양과 남은 한도를 보일 때 | 실행마다 쓴 양. `token-budget`을 씁니다 |
| `token-forecast` | 지난 사용량에 이어 예측을 보일 때 | 예측값이 없는 추이 |
| `token-flow` | 토큰이 어디서 와서 어떤 결과가 됐는지 보일 때 | 단계별 비용. `cost-waterfall`을 씁니다 |
| `latency-range` | 시간대별 답변 시간을 목표와 비교할 때 | 요청 한 건의 구간별 시간. `trace-waterfall`을 씁니다 |
| `rate-limit-planner` | 예약 작업이 분당 한도를 넘지 않게 시각을 나눌 때 | 지금 실행 중인 작업의 상태 |
| `context-relay` | 컨텍스트가 찬 에이전트가 다음 에이전트에 넘기는 과정을 보일 때 | 역할이 다른 에이전트 사이의 인계. `agent-handoff`를 씁니다 |
| `memory-graph` | 기억과 도구가 많지 않고 관계를 함께 보일 때 | 기억을 고치거나 많이 늘어놓을 때. `memory-panel`을 씁니다 |

일의 순서와 인계를 그림으로 보이는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-loop` | 정해진 단계를 되풀이하며 돌아간 횟수와 이유를 보일 때 | 되풀이가 없는 단계. `agent-plan`을 씁니다 |
| `self-review-loop` | 초안을 점수로 검토해 고쳐 쓰는 과정을 보일 때 | 점수가 없는 검토 |
| `agent-state-machine` | 정해진 상태 사이를 오가는 에이전트의 현재 위치를 보일 때 | 상태가 10개를 넘을 때 |
| `agent-sequence` | 누가 누구에게 무엇을 요청하고 답했는지 따질 때 | 구간별 걸린 시간. `trace-waterfall`을 씁니다 |
| `agent-router` | 들어온 요청을 담당 에이전트나 사람에게 나눌 때 | 요청을 모델에 나눌 때. `model-router`를 씁니다 |
| `handoff-relay` | 끝난 인계 과정을 다시 재생할 때 | 지금 작업을 넘길 때. `agent-handoff`를 씁니다 |
| `handoff-swimlanes` | 담당별로 나눈 작업의 앞뒤 관계와 승인 지점을 보일 때 | 시각이 중요한 일정. `agent-lanes`를 씁니다 |
| `agent-branches` | 하위 에이전트가 갈라지고 합쳐진 시점을 보일 때 | 사건을 글로 읽을 때. `agent-activity-log`를 씁니다 |
| `critical-path` | 어떤 작업을 줄여야 전체가 빨리 끝나는지 볼 때 | 실제 작업을 바꾸는 편집 화면 |
| `flow-builder` | 사용자가 자동 실행 흐름을 직접 만들 때 | 이미 돌아간 흐름. `workflow-run-timeline`을 씁니다 |

끝난 실행을 되짚어 느린 곳과 실패 원인을 찾는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-flame-graph` | 시간, 토큰, 비용이 어느 구간에 몰렸는지 볼 때 | 구간의 앞뒤 순서가 중요할 때. `trace-waterfall`을 씁니다 |
| `plan-vs-actual` | 계획한 시간과 실제 시간을 단계별로 비교할 때 | 계획한 시간이 없는 작업 |
| `agent-timing` | 사람과 에이전트가 서로 기다린 시간을 볼 때 | 작업 이름과 막힌 이유를 볼 때. `agent-lanes`를 씁니다 |
| `agent-time-split` | 쓴 시간을 종류별 비율로 볼 때 | 언제 썼는지가 중요할 때 |
| `inference-trace` | 직접 돌리는 모델의 응답이 느린 구간을 찾을 때 | 여러 호출로 된 실행 |
| `tool-calls-network` | 호출의 요청과 응답 내용을 하나씩 확인할 때 | 진행 상황만 알리는 화면. `tool-activity`를 씁니다 |
| `tool-call-lens` | 응답 시간이 느려진 시간대를 찾을 때 | 호출이 10건도 안 될 때 |
| `root-cause-tree` | 실패 원인 후보와 확인한 근거를 보일 때 | 원인이 하나로 분명할 때 |
| `belief-trail` | 자료를 읽으며 예, 아니요 판단이 바뀐 과정을 보일 때 | 답이 셋 이상인 질문 |
| `rewind-branches` | 저장한 시점으로 돌아가 다시 시도한 과정을 보일 때 | 동시에 돌린 하위 에이전트. `agent-branches`를 씁니다 |

여러 에이전트와 사람이 함께 일하는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-crew` | 팀의 구조를 보면서 한 명씩 지시할 때 | 비용을 가지별로 합산할 때. `agent-tree`를 씁니다 |
| `agent-group` | 좁은 자리에 여러 에이전트를 접어 둘 때 | 팀 구조가 두 단계를 넘을 때. `agent-crew`를 씁니다 |
| `agent-inbox` | 맡긴 일을 상태별로 모아 허락하고 다시 시도할 때 | 결과 내용을 읽고 고쳐야 할 때. `review-center`를 씁니다 |
| `agent-mailroom` | 들어온 요청을 분류해 담당에게 전달하는 과정을 보일 때 | 분류 규칙과 확신하는 정도를 볼 때. `agent-router`를 씁니다 |
| `delegate-board` | 사람이 작업을 에이전트에게 나눠 맡길 때 | 이미 진행 중인 일을 넘길 때. `agent-handoff`를 씁니다 |
| `collaboration-stream` | 에이전트끼리 나눈 대화를 읽고 끼어들 때 | 사람과 에이전트의 일대일 대화 |
| `agent-consensus` | 여러 에이전트가 고른 답과 합의 여부를 보일 때 | 점수로 순위를 매길 때 |
| `conflict-radar` | 여러 에이전트가 같은 파일을 고쳤는지 볼 때 | 줄 단위의 병합. 코드 편집기를 씁니다 |
| `blocked-on-you` | 사람의 답을 기다리느라 멈춘 시간을 보일 때 | 바로 답할 질문 목록. `decision-inbox`를 씁니다 |
| `review-center` | 쌓인 결과를 차례로 승인하고, 고치고, 거절할 때 | 도구 실행 한 건의 허락. `approval-card`를 씁니다 |

조직과 진행 상황을 보여 주는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-org-chart` | 사람과 에이전트의 보고 관계와 질문을 받을 담당자를 보일 때 | 실행 중인 하위 작업만 볼 때. `agent-tree`를 씁니다 |
| `agent-roadmap` | 날짜로 정한 일정과 지연을 볼 때 | 몇 분 안에 끝나는 실행. `workflow-run-timeline`을 씁니다 |
| `agent-metro-map` | 여러 에이전트가 같은 단계를 나눠 지나갈 때 | 단계가 한 줄로만 이어질 때. `agent-trail`을 씁니다 |
| `agent-trail` | 에이전트 한 개의 단계를 순서대로 보이고 허락을 받을 때 | 순서를 바꾸거나 고칠 계획. `agent-plan`을 씁니다 |
| `agent-workbench` | 요청 하나에 쓰인 파일과 도구를 함께 보일 때 | 여러 요청을 한꺼번에 볼 때. `agent-board`를 씁니다 |
| `agent-recap` | 돌아온 사람이 그동안 생긴 일을 바로 처리할 때 | 글로 된 짧은 요약. `away-summary`를 씁니다 |
| `agent-findings` | 여러 에이전트가 점검하면서 찾은 문제를 모을 때 | 결과를 승인하거나 고칠 때. `review-center`를 씁니다 |
| `agent-issue-stack` | 좁은 자리에 문제를 한 장씩 보일 때 | 문제를 비교하거나 찾아야 할 때. 표를 씁니다 |
| `agent-overlap-map` | 사람마다 돌리는 에이전트의 작업이 겹치는지 볼 때 | 파일별로 어느 쪽을 쓸지 고를 때. `conflict-radar`를 씁니다 |
| `agent-island` | 다른 일을 하는 동안 상태를 작게 띄울 때 | 자세한 상태를 늘 보여야 할 때. `agent-monitor`를 씁니다 |

바뀐 내용을 확인하거나 결과를 비교하는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `inline-diff` | 고친 글을 읽으면서 한 곳씩 반영할 때 | 여러 파일의 코드를 검토할 때. `review-center`를 씁니다 |
| `diff-timeline` | 실행 하나에서 파일을 고친 순서와 양을 볼 때 | 저장한 커밋의 기록. `commit-trail`을 씁니다 |
| `commit-trail` | 사람과 에이전트의 커밋을 이어서 볼 때 | 아직 저장하지 않은 수정. `diff-timeline`을 씁니다 |
| `repo-map` | 여러 에이전트가 지금 있는 파일을 볼 때 | 겹친 수정을 정리할 때. `conflict-radar`를 씁니다 |
| `change-summary` | 기간 사이에 달라진 지표를 짧게 알릴 때 | 값의 흐름을 봐야 할 때. 차트를 씁니다 |
| `parallel-attempts` | 같은 일을 여러 방법으로 하고 점수로 고를 때 | 답을 둘씩 견줄 때. `judge-bracket`을 씁니다 |
| `judge-bracket` | 심사 모델이 답을 둘씩 견줘 하나를 남길 때 | 점수가 이미 있을 때. `parallel-attempts`를 씁니다 |
| `experiment-card` | 사용자에게 나눠 보인 안의 지표를 비교할 때 | 에이전트의 시도를 비교할 때. `parallel-attempts`를 씁니다 |
| `extraction-review` | 문서에서 뽑은 값을 근거와 대조할 때 | 글을 고칠 때. `inline-diff`를 씁니다 |
| `fan-out-grid` | 같은 종류의 일을 수십 개 넘게 동시에 할 때 | 일이 몇 개뿐일 때. `agent-task-queue`를 씁니다 |

에이전트가 일하는 환경과 도구를 보여 주는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `computer-use` | 에이전트가 화면을 직접 조작하고 사람이 이어받을 때 | 화면 없이 도구만 부를 때. `tool-call-card`를 씁니다 |
| `tool-access-map` | 에이전트마다 가진 도구와 호출을 함께 볼 때 | 호출의 시간 순서를 볼 때. `tool-calls-network`를 씁니다 |
| `scheduled-runs` | 한 주의 일을 시간별 한도에 맞춰 놓을 때 | 실행 하나의 시간만 정할 때. `run-window`를 씁니다 |
| `run-window` | 하루 중 실행할 시간대를 고를 때 | 여러 날에 나눠 놓을 때. `scheduled-runs`를 씁니다 |
| `run-transit` | 작업 하나가 어디까지 왔는지 짧게 보일 때 | 단계가 여럿일 때. `agent-plan`을 씁니다 |
| `taint-flow` | 외부 자료가 답에 섞인 경로를 설명할 때 | 단순한 호출 순서를 볼 때. `agent-sequence`를 씁니다 |
| `source-map` | 문서에서 뽑은 값의 근거를 찾을 때 | 틀린 값을 사례로 저장할 때. `extraction-review`를 씁니다 |

글을 함께 쓰거나 자료를 찾아보는 화면은 다음에서 고릅니다.

| 이름 | 쓰는 곳 | 쓰지 않는 곳 |
| --- | --- | --- |
| `agent-cursors` | 여러 에이전트가 한 문서를 고칠 때 | 끝난 변경을 검토할 때. `change-summary`를 씁니다 |
| `writing-assistant` | 글 하나를 짧은 대화로 다듬을 때 | 모델과 도구를 고르는 대화 창일 때. `chat-composer`를 씁니다 |
| `smart-recommendation` | 추천 하나에 이유와 대안을 붙일 때 | 사람의 답을 기다리는 질문일 때. `decision-card`를 씁니다 |
| `thinking-loader` | 기다리는 동안 한 줄만 보일 때 | 단계와 출처까지 보일 때. `thinking-state`를 씁니다 |
| `rerank-list` | 검색 결과의 순서가 바뀐 이유를 보일 때 | 답에 붙은 출처를 보일 때. `cited-answer`를 씁니다 |
| `agent-finder` | 에이전트와 파일을 폴더처럼 찾아볼 때 | 실행 상태를 한눈에 볼 때. `agent-tree`를 씁니다 |
| `petri-net` | 여러 건이 모이고 갈라지는 흐름을 설명할 때 | 단계가 한 줄로 이어질 때. `agent-plan`을 씁니다 |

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
- `chat-composer`의 승인 방식 메뉴는 `approvalMode`나 `onApprovalModeChange`를 넣을 때 나타납니다. 한국어 화면에서는 `approvalModes`도 넣습니다. 고른 방식은 화면 표시일 뿐이므로, 작업을 실행하는 서버가 같은 규칙으로 막아야 합니다.
- `chat-composer`의 `approval`은 서버의 승인 상태를 그대로 넣습니다. 누르자마자 승인된 것처럼 바꾸지 않습니다. 음성 인식, 첨부, 모델, 앱은 해당 속성을 넣을 때만 나타납니다.
- `context-window`의 압축과 제거는 요청만 알립니다. 압축이 끝나면 줄어든 `parts`를 다시 넣습니다.
- `agent-lanes`의 `handoffTo`에는 받을 에이전트의 `id`나 이름을 넣습니다. 받은 쪽이 그 뒤에 시작한 첫 작업까지 점선으로 잇습니다. `tools`에 `{ name, icon }`을 넣으면 막대에 아이콘이 나옵니다.
- `trace-waterfall`의 `start`, `end`, `now`는 추적을 시작한 뒤 흐른 ms이고, `startedAt`만 실제 시각입니다.
- `agent-activity-log`의 `replay`는 소개나 시연에만 씁니다. 실제 실행 화면에서는 새 기록을 `entries`에 더합니다.
- 실행 현황 컴포넌트의 멈춤, 취소, 승인, 되돌리기, 순서 변경은 요청만 알립니다. 서버가 처리한 뒤 바뀐 상태를 다시 넣습니다.
- `agent-monitor`의 `pausedFor`에는 지금까지 멈춰 있던 시간을 넣습니다. 넣지 않으면 재개한 뒤 멈춘 시간까지 실행 시간에 더해집니다.
- `agent-queue`의 밀림 추이는 `jobs`의 `enqueuedAt`과 `startedAt`으로 계산하므로, 최근에 끝난 작업도 함께 넣습니다.
- 판단과 승인 컴포넌트의 답, 기준, 권한, 되돌리기는 요청만 알립니다. 실제 권한 확인과 실행 여부는 서버가 다시 확인합니다.
- `autonomy-dial`은 `risk: "destructive"`인 작업을 모두 맡기기 단계에서도 항상 묻습니다. 되돌릴 수 없는 작업에는 이 값을 넣습니다. 화면은 단계와 잠근 작업만 알리므로, 실행하는 쪽에서도 같은 규칙을 지켜야 합니다.
- `decision-tree`의 `onChoose`가 Promise를 돌려주면 끝날 때까지 기다리고, 실패하면 결정을 열어 둡니다. 실패한 이유는 앱이 따로 알립니다.
- `agent-ledger`의 `dependsOn`을 빠뜨리면 그 작업에 기댄 변경이 남은 채 되돌려집니다.
- `agent-handoff`의 인계는 끌어 놓기로만 할 수 있습니다. 키보드로도 넘겨야 하는 화면에는 담당자를 고르는 메뉴를 함께 둡니다.
- `decision-pipeline`의 `ms`는 밀리초입니다. 전체 시간은 단계별 시간을 더한 값입니다.
- `ai-answer`와 `response-stream`에는 지금까지 받은 글 전체를 넣습니다. 새로 받은 부분만 넣으면 다른 답변으로 보고 처음부터 다시 보여 줍니다.
- `thinking-state`는 받은 단계를 차례로 보여 줄 뿐 실제 진행을 알지 못합니다. 단계가 더 남았으면 `running`을 넣습니다.
- `message-actions`의 다시 답하기와 소리 내어 읽기는 `onRegenerate`와 `onSpeak`를 넣어야 나옵니다. 읽는 중인지는 `speaking`으로 알려 줍니다.
- `agent-steering`과 `reasoning-summary`의 시간은 밀리초이고, `deep-research-progress`의 `elapsed`는 초입니다.
- `voice-session`은 소리를 녹음하거나 재생하지 않습니다. 소리 크기는 앱이 0에서 1 사이의 `levels`로 넣습니다.
- `model-router`는 `live`와 다를 때만 배포할 수 있습니다. 배포가 끝나면 새 정책을 `live`에 다시 넣습니다. 실패는 `onDeploy`가 돌려준 Promise를 거부해 알립니다.
- `model-router`의 `p95`는 초이고, `model-cascade`의 `latencyMs`는 밀리초입니다. `costPer1k`는 사람도 1,000건 기준입니다.
- `model-usage`의 `previous`는 기준별로 넣습니다. 숫자 하나만 넣으면 처음 보이는 기준에서만 비교합니다.
- `context-compaction`과 `context-map`은 압축하지 않습니다. 압축이 끝나면 앱이 줄어든 내용을 다시 넣습니다.
- `memory-panel`에 `onChange`를 넣으면 앱이 넣은 목록만 보입니다. 넣지 않으면 바뀐 내용이 화면에만 남고 저장되지 않습니다.
- `context-relay`와 `model-pull`은 넣은 상태만 그립니다. 진행 상황이 바뀔 때마다 앱이 새 값을 넣습니다. `context-relay`의 인계 메모는 넘기는 쪽이 `handing-off`나 `retired`일 때 받는 쪽에 나옵니다.
- `rate-limit-planner`의 시각은 자정부터 센 분입니다. `today`를 넣으면 그날 돌지 않는 작업은 계산에서 빠집니다. 그래프는 예상값이므로 실제 한도는 서버에서 지켜야 합니다.
- `usage-meter`의 단추는 `onUpgrade`를, 기간 단추는 `onPeriodChange`를 넣어야 나옵니다.
- `model-pull`의 `eta`는 초입니다.
- `memory-graph`의 `onToggle`은 바뀐 뒤의 사용 여부를 세 번째 값으로 넘깁니다. 추가 창은 `catalog`나 `onAddFiles`를 넣어야 열립니다.
- `agent-branches`의 `start`, `end`, `duration`, `labels.time`은 밀리초가 아니라 초입니다.
- `handoff-relay`는 스스로 재생합니다. 실제 진행에 맞추려면 `time`에 밀리초를 넣습니다. 그러면 재생 단추가 사라집니다. 끝난 뒤의 문구는 `labels.summary(시간, 인계 횟수)`로 바꿉니다.
- `agent-state-machine`은 승인해도 스스로 옮겨 가지 않습니다. 앱이 `current`를 바꿔야 합니다. 같은 상태로 다시 들어오면 승인 단추가 다시 나옵니다.
- `handoff-swimlanes`의 승인 단추는 `kind`가 `gate`이고 상태가 `waiting`이거나 비어 있을 때만 나옵니다.
- `critical-path`에서 바꾼 시간과 담당은 가정일 뿐입니다. 실제로 반영하려면 `onChange`로 받아 앱이 처리합니다.
- `flow-builder`의 실행 단추는 `onRun`을, 멈춤 단추는 `onStop`을 넣어야 나옵니다. 기본 단계 이름은 영어이므로 `templates`와 `triggers`를 함께 넣습니다.
- `agent-timing`과 `rewind-branches`의 시각은 밀리초가 아니라 초입니다. `labels.time`도 초를 받습니다. `agent-timing`은 `now` 뒤의 구간과 전달을 숨기므로, 전체 기록을 넣고 `now`만 움직이면 실행이 재생됩니다.
- `agent-flame-graph`의 `tokens`와 `cost`에는 그 구간이 직접 쓴 양만 넣습니다. 하위 구간의 양은 컴포넌트가 더합니다.
- `tool-calls-network`와 `agent-flame-graph`의 `now`는 실행을 시작한 뒤 지난 밀리초이고, `startedAt`은 시작한 시각입니다. 둘 중 하나만 넣습니다.
- `tool-call-lens`의 `range`를 넣으면 앱이 기간을 정합니다. `onRangeChange`에서 `range`를 바꿔야 기간 단추가 동작합니다. 날짜 표기는 `labels.locale`을 따릅니다.
- `plan-vs-actual`의 `steps`에는 먼저 끝나야 하는 단계를 앞에 넣습니다. 예상 완료 시각은 서로 기다리지 않는 단계가 동시에 진행된다고 보고 계산합니다.
- `belief-trail`의 `belief`는 확신하는 정도가 아니라 "예"일 가능성(0~100)입니다.
- `agent-crew`의 지시 단추는 `onSteer`를 넣어야 나옵니다. 인계 움직임은 `handoffs`에 새 항목을 더할 때만 나옵니다.
- `agent-consensus`의 `quorum`은 사람 수가 아니라 비율(0~1)입니다. 이 비율을 넘어야 합의입니다.
- `agent-inbox`에 `onApprove` 같은 함수를 넣지 않으면 바뀐 상태가 화면에만 남습니다.
- `delegate-board`는 배정을 저장하지 않습니다. `onAssign`에서 `tasks`를 바꿉니다. 자동으로 나누기 스위치도 `onModeChange`만 부르고, 나누는 일은 앱이 합니다.
- `conflict-radar`는 줄이 겹치지 않아도 두 에이전트가 같은 파일을 고치면 겹침으로 봅니다.
- `review-center`의 단축키는 컴포넌트 안에 초점이 있을 때만 동작합니다. 고친 내용은 `onDecide`의 `text`와 `fields`로 옵니다.
- `agent-org-chart`는 `escalations`의 `to`가 없으면 가장 가까운 사람에게 질문을 보냅니다. 답한 질문은 앱이 목록에서 뺍니다.
- `agent-roadmap`의 날짜는 `YYYY-MM-DD`이고 `progress`는 0~1입니다. 한국어 화면에서는 `labels.day`와 `labels.month`도 넣습니다.
- `agent-metro-map`의 `at`에는 시각이 아니라 역의 `id`를 넣습니다. `duration`은 초입니다. 역 이름이 선과 겹치면 `labelSide`를 `above-left`나 `above-right`로 바꿉니다.
- `agent-trail`의 `duration`은 밀리초입니다. 허락과 거절 단추는 `onApprove`, `onDecline`을 넣어야 나옵니다. 진행 중인 단계의 시간은 `startedAt`(시작 시각)부터 셉니다.
- `agent-recap`은 `onAction`이 돌려준 Promise가 실패하면 카드를 되돌리고 알립니다. `action`이 없는 확인 카드는 `review`로 부르고 상태를 바꾸지 않습니다.
- `agent-issue-stack`은 `autoPlay`가 기본으로 켜져 있습니다. 동작 줄이기를 켠 사람에게는 자동으로 넘기지 않습니다.
- `agent-island`의 `Escape`는 컴포넌트 안에 초점이 있을 때만 동작합니다. `elapsed`는 초입니다.
- `inline-diff`는 결정할 때마다 `onChange`로 전체 글을, 모두 결정하면 `onDone`으로 최종 글을 줍니다. 되돌리면 `onChange`만 다시 부릅니다.
- `diff-timeline`의 `at`, `elapsed`, `duration`은 초입니다.
- `commit-trail`은 `time`이 없으면 시간을 표시하지 않습니다. 한국어 화면에서는 `labels.ago`도 넣습니다.
- `repo-map`에서 지금 고치거나 읽는 파일은 `agents`의 `file`과 `action`으로 정합니다. `edits`는 지금까지 고친 기록입니다.
- `change-summary`의 `tone`은 색만 정합니다. 화살표는 `direction`을 넣어야 나옵니다.
- `parallel-attempts`는 `picked`에 `null`을 넣으면 아무것도 고르지 않은 상태로 둡니다. 넣지 않으면 점수가 가장 높은 것을 고릅니다.
- `judge-bracket`의 `verdicts`는 `"회전:경기"` 형식의 키를 0부터 셉니다. 답이 2, 4, 8, 16개가 아니면 뒤쪽 답이 한 회전을 건너뜁니다.
- `experiment-card`의 `confidence`는 0~100입니다. `winner`만 넣고 `onWinnerChange`를 빼면 고를 수 없습니다.
- `extraction-review`의 깃발은 `onSaveCase`를 넣어야 나옵니다. `right`는 사람이 올바른 값을 적었을 때만 들어옵니다.
- `fan-out-grid`는 `now`가 없으면 진행 중인 일의 시간을 계산하지 않습니다. `start`, `end`, `now`는 같은 기준의 밀리초입니다.
- `computer-use`의 `cursor`는 화면 크기에 대한 백분율입니다. 에이전트가 조작하는 동안 `children`은 누를 수 없습니다. `click` 숫자를 바꾸면 누른 표시가 나옵니다.
- `tool-access-map`의 다시 실행 버튼은 `onReplay`를 넣어야 나옵니다. 입력이 객체면 고친 JSON을 객체로 바꿔 줍니다.
- `scheduled-runs`는 놓을 때 `onPlace`, 이미 놓은 일을 옮길 때 `onMove`를 부릅니다. 앱이 `at`을 바꾸면 그 자리를 따릅니다.
- `run-window`의 `range`, `start`, `end`, `now`는 자정부터 센 분입니다. 자정을 넘으면 1440보다 큰 값을 넣습니다.
- `run-transit`의 `progress`는 0~1이고 `eta`와 `took`은 밀리초입니다.
- `taint-flow`는 `untrusted`인 곳에서 온 글을 섞인 것으로 봅니다. 걸러 낸 답에는 `tainted: false`를 넣습니다.
- `source-map`은 값을 하나씩 채우며 다음 문서로 넘어갑니다. 바로 모두 보이려면 `autoPlay={false}`를 넣습니다. 선택을 풀면 `onSelect`에 `null`이 들어옵니다.
- `agent-cursors`는 문서를 바꾸지 않습니다. `onAccept`에서 `acceptSuggestion`으로 새 글과 남은 제안을 만들어 넣습니다. 그사이 글이 바뀐 제안은 반영되지 않습니다.
- `agent-finder`는 열기, 미리 보기와 복사를 스스로 합니다. 멈춤, 다시 시도, 삭제 같은 일은 `onAction`을 넣어야 메뉴에 나옵니다.
- `writing-assistant`는 `respond`가 반드시 필요합니다. 말로 입력하는 버튼은 브라우저가 음성 인식을 지원할 때만 나옵니다.
- `thinking-loader`는 `phase`를 넣지 않으면 시간에 따라 문구를 넘깁니다. 실제 상태를 보이려면 `phase`를 바꿉니다.
- `petri-net`의 `run`은 실행할 순서입니다. 앞에 처리할 건이 없으면 멈추고 이유를 보입니다. `person`이 있는 일은 승인을 기다립니다. `places`와 `transitions`는 서로 다른 열에 번갈아 놓습니다. 화면에 나오자마자 시작하려면 `autoPlay`를 넣습니다.
- `rerank-list`의 `similarity`와 `relevance`는 0~1입니다. 질문의 `topK`가 컴포넌트의 `topK`보다 먼저입니다.
- 걸린 시간은 기본값이 `24m 0s`처럼 영어 단위입니다. 한국어 화면에서는 `labels.time`에 `(ms) => "24분"`처럼 바꾸는 함수를 넣습니다. `agent-ledger`는 `labels.ago`입니다.
- `jstyle check`는 `.tsx` 안의 스타일을 읽지 않으므로 색을 고친 뒤에는 밝은 화면과 다크 모드를 캡처로 확인합니다.
