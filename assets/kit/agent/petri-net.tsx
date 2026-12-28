import { PetriNet } from "../../react/petri-net";

export default function Demo() {
  return (
    <PetriNet
      name="환불 처리 흐름"
      places={[
        { id: "new", label: "들어온 요청", col: 0, row: 0, tokens: 2 },
        { id: "read", label: "내용 확인됨", col: 2, row: 0 },
        { id: "paid", label: "결제 확인됨", col: 2, row: 1 },
        { id: "done", label: "환불 완료", col: 3, row: 1, kind: "end" },
      ]}
      transitions={[
        { id: "check", label: "요청과 결제 확인", col: 1, row: 0, agent: { id: "desk", name: "접수 담당" }, inputs: ["new"], outputs: ["read", "paid"] },
        { id: "refund", label: "환불 승인", col: 3, row: 0, person: { name: "민지" }, inputs: ["read", "paid"], outputs: ["done"] },
      ]}
      run={["check", "refund", "check", "refund"]}
      loop={false}
      labels={{ start: "시작", pause: "멈춤", resume: "계속", reset: "처음으로", approve: "승인", asks: "승인 필요", works: "처리 중", ready: "준비됨", waits: "기다림", finished: "모두 끝남", tokens: (n) => `${n}건`, stuck: (step) => `“${step}”에 처리할 건이 없음` }}
    />
  );
}
