import { useState } from "react";
import { DecisionTable, type DecisionRequest, type DecisionTableLabels } from "../../react/decision-table";

const labels: Partial<DecisionTableLabels> = {
  policies: { U: "규칙 하나만 맞아야 함", F: "처음 맞은 규칙 적용", P: "우선순위가 가장 높은 규칙 적용", A: "맞은 규칙 가운데 아무거나 적용", C: "맞은 규칙 모두 적용" }, recent: "최근 요청",
};
const requests: DecisionRequest[] = [
  { id: "1", name: "하늘산업", source: "갱신 대기", values: { plan: "기업", seats: 240, renewal: true } },
  { id: "2", name: "바다학교", source: "신규 문의", values: { plan: "팀", seats: 32, renewal: false } },
];

export default function Demo() {
  const [picked, setPicked] = useState("1");
  return (
    <DecisionTable
      name="문의 배정"
      version="7판"
      agent={{ id: "router", name: "배정" }}
      inputs={[{ id: "plan", label: "요금제" }, { id: "seats", label: "좌석", format: (value) => `${value}개` }, { id: "renewal", label: "갱신 예정", format: (value) => (value ? "예" : "아니요") }]}
      outputs={[{ id: "team", label: "담당" }, { id: "discount", label: "할인" }]}
      rules={[
        { id: "big", when: { plan: "기업", seats: "> 200" }, then: { team: "전담 영업", discount: { text: "18%", tone: "warn" } }, note: "가장 먼저 확인" },
        { id: "renew", when: { plan: "기업" }, then: { team: "전담 영업", discount: "12%" } },
        { id: "team", when: { plan: "팀", seats: "> 50" }, then: { team: "일반 영업", discount: "8%" } },
        { id: "rest", when: {}, then: { team: "일반 영업", discount: "없음" } },
      ]}
      request={requests.find((request) => request.id === picked)}
      history={requests}
      onPick={setPicked}
      labels={labels}
    />
  );
}
