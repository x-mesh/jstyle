import { useState } from "react";
import { UsageMeter, type UsageMeterLabels } from "../../react/usage-meter";

const labels: Partial<UsageMeterLabels> = { title: "팀 사용량", of: (total) => `/ ${total} 크레딧`, usage: (used, total) => `${total} 크레딧 중 ${used} 사용`, period: "기간", resets: (days, date) => `${days}일 뒤 초기화 · ${date.toLocaleDateString("ko", { month: "long", day: "numeric" })}`, upgrade: "요금제 바꾸기", topUp: "크레딧 추가" };
const resetAt = Date.now() + 9 * 86_400_000;

export default function Demo() {
  const [total, setTotal] = useState(5_000);
  return (
    <UsageMeter
      plan="팀 요금제"
      total={total}
      used={[{ label: "코드 작성", value: 2_640 }, { label: "문서 요약", value: 1_120 }, { label: "검색", value: 510 }]}
      limits={[{ label: "사용자", used: 8, total: 10 }, { label: "프로젝트", used: 14, total: null }, { label: "저장 공간", used: 3.2, total: 20, unit: "GB", decimals: 1 }]}
      daily={["월", "화", "수", "목", "금", "토", "일"].map((label, i) => ({ label, value: [610, 740, 580, 820, 690, null, 90][i] }))}
      resetAt={resetAt}
      onUpgrade={() => setTotal((n) => n + 5_000)}
      labels={labels}
    />
  );
}
