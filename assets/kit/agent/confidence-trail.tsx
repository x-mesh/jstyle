import { ConfidenceTrail, type BeliefSource, type ConfidenceTrailLabels } from "../../react/confidence-trail";

const labels: Partial<ConfidenceTrailLabels> = { title: "판단이 바뀐 과정", yes: "배포 때문", no: "관련 없음", even: "판단 못 함", reading: "자료 읽는 중", none: "판단 없음" };
const sources: BeliefSource[] = [
  { id: "1", title: "배포 기록", domain: "배포 서버", belief: 62, note: "오류가 늘기 4분 전에 배포함" },
  { id: "2", title: "지역별 오류율", domain: "모니터링", belief: 78, note: "새 버전을 쓰는 지역만 오류가 늘어남" },
  { id: "3", title: "결제사 공지", domain: "결제사", belief: 71, note: "비슷한 시각에 짧은 장애가 있었음" },
  { id: "4", title: "되돌린 결과", domain: "배포 서버", belief: 93, note: "되돌리자 오류가 멈춤" },
];

export default function Demo() {
  return <ConfidenceTrail question="결제 오류가 배포 때문인가?" agent={{ id: "scout", name: "조사 담당" }} sources={sources} expected={4} labels={labels} />;
}
