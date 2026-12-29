import { FootnotedAnswer } from "../../react/footnoted-answer";

export default function Demo() {
  return (
    <FootnotedAnswer
      pagesRead={3}
      defaultOpen="1"
      segments={[
        { text: "세 업체가 최종 평가를 통과했습니다.", cite: ["1"] },
        { text: "가동률은 두 번째 업체가 가장 높았습니다.", cite: ["2"] },
      ]}
      sources={[
        { id: "1", title: "평가 보고서", site: "example.com", url: "https://example.com", quote: "최종 평가를 통과한 업체는 세 곳이다.", highlight: ["세 곳"] },
        { id: "2", title: "월간 가동률", site: "example.org", quote: "두 번째 업체의 가동률은 99.98%였다.", highlight: ["99.98%"] },
      ]}
      labels={{ sources: (n) => `출처 ${n}개`, pagesRead: (n) => `${n}쪽 읽음`, open: "원문 열기", close: "닫기", source: (n, site) => `출처 ${n ?? ""}: ${site}` }}
    />
  );
}
