import { ToolActivity, type ActivityDay, type ToolActivityLabels } from "../../react/tool-activity";

const labels: Partial<ToolActivityLabels> = { title: "도구 사용", calls: (n) => `${n.toLocaleString("ko")}번 호출`, days: (n) => `최근 ${n}일`, today: (n) => `오늘 ${n}번` };
const names = ["월", "화", "수", "목", "금", "토", "일"];
const days: ActivityDay[] = Array.from({ length: 28 }, (_, i) => {
  const quiet = i % 7 > 4;
  return { label: `${Math.floor(i / 7) + 1}주 ${names[i % 7]}`, counts: { read: quiet ? 4 : 30 + ((i * 13) % 34), edit: quiet ? 0 : 8 + ((i * 7) % 22), run: quiet ? 2 : 14 + ((i * 11) % 40), web: (i * 5) % 9 } };
});

export default function Demo() {
  return <ToolActivity tools={[{ id: "read", name: "파일 읽기", color: "#3b82f6" }, { id: "edit", name: "파일 수정", color: "#f59e0b" }, { id: "run", name: "명령 실행", color: "#14b8a6" }, { id: "web", name: "웹 검색", color: "#ec4899" }]} days={days} labels={labels} />;
}
