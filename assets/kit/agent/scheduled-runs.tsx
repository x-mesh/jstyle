import { ScheduledRuns, type ScheduledRunsLabels, type ScheduledTask } from "../../react/scheduled-runs";

const tasks: ScheduledTask[] = [
  { id: "faq", title: "문의 모으기", usage: 30, agent: "가온", at: { day: 1, session: 2 } },
  { id: "price", title: "가격 새로 읽기", usage: 22, agent: "가온", at: { day: 3, session: 1 } },
  { id: "eval", title: "답변 시험", usage: 55, agent: "나래" },
  { id: "notes", title: "배포 안내 번역", usage: 18, agent: "나래" },
  { id: "index", title: "색인 다시 만들기", usage: 65, agent: "다온" },
];
const labels: Partial<ScheduledRunsLabels> = {
  title: "이번 주 일정", mode: "배치 방법", auto: "자동", manual: "직접", stack: "대기", empty: "모두 배치했습니다", emptyFor: (agent) => `${agent}에게 남은 일이 없습니다`,
  noRoom: "남은 자리가 없습니다", only: (agent) => `${agent} 일만 보기`, usage: (n) => `${n}%`, over: (n) => `${n}% 넘음`, place: "여기에 놓기",
  placeOn: (task, day, session) => `${task}: ${day}요일 ${session}에 놓기`, held: (task) => `${task} 선택함. 놓을 칸을 고르세요. 취소하려면 Escape를 누르세요.`, placed: (task, day, session) => `${task}: ${day}요일 ${session}에 놓음`,
};

export default function Demo() {
  return <ScheduledRuns tasks={tasks} days={["월", "화", "수", "목", "금"]} sessions={["07:00", "12:00", "17:00"]} now={{ day: 1, session: 0 }} labels={labels} />;
}
