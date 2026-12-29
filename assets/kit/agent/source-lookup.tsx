import { SourceLookup } from "../../react/source-lookup";

export default function Demo() {
  return (
    <SourceLookup
      model={{ id: "reader", name: "문서 읽기", subtitle: "청구서와 계약서" }}
      docs={[
        {
          id: "invoice", title: "청구서 8441", meta: "PDF 1쪽",
          text: "한빛상사가 원두 1,200kg을 납품합니다. 대금은 30일 안에 지급하며 기한은 2027년 1월 14일입니다. 받는 곳은 부산 2물류센터입니다.",
          fields: [
            { id: "vendor", label: "거래처", type: "글", value: "한빛상사", quote: "한빛상사" },
            { id: "amount", label: "수량", type: "숫자", value: "1,200kg", quote: "1,200kg" },
            { id: "due", label: "지급 기한", type: "날짜", value: "2027-01-14", quote: "2027년 1월 14일" },
            { id: "tax", label: "세율", type: "숫자", value: "10%", from: { source: "세무 자료", record: "일반 세율" } },
          ],
        },
        {
          id: "change", title: "변경 계약", meta: "DOCX 2쪽",
          text: "제3조의 지급 기한을 30일에서 45일로 바꿉니다. 나머지 조건은 그대로 둡니다.",
          fields: [
            { id: "clause", label: "바뀐 조항", type: "글", value: "제3조", quote: "제3조" },
            { id: "due", label: "지급 기한", type: "글", value: "30일", flag: { fixed: "45일" }, quote: "45일" },
            { id: "sign", label: "서명한 날", type: "날짜" },
          ],
        },
      ]}
      labels={{ documents: "문서", fields: "뽑은 값", quote: "근거", notFound: "본문에 없는 근거", noSource: "본문에 없음", reading: "읽는 중", wrong: (value) => `틀린 값으로 표시됨. 올바른 값: ${value}`, fieldCount: (n) => `이 문서에서 ${n}개`, docCount: (n) => `문서 ${n}개` }}
    />
  );
}
