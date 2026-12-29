import { TokenStreams, type TokenStreamsLabels, type TokenLink } from "../../react/token-streams";

const labels: Partial<TokenStreamsLabels> = { total: (n) => `모두 ${n} 토큰`, tokens: (n) => `${n} 토큰`, price: (amount) => `100만당 ${amount}` };
const links: TokenLink[] = [
  { from: "docs", to: "small", tokens: 48_000, cost: 0.04 },
  { from: "chat", to: "small", tokens: 9_000, cost: 0.01 },
  { from: "chat", to: "large", tokens: 13_000, cost: 0.2 },
  { from: "small", to: "large", tokens: 16_000, cost: 0.24 },
  { from: "small", to: "sent", tokens: 41_000 },
  { from: "large", to: "sent", tokens: 21_000 },
  { from: "large", to: "again", tokens: 8_000 },
];

export default function Demo() {
  return (
    <TokenStreams
      title="상담 답변에 쓴 토큰"
      sources={[{ id: "docs", label: "도움말 문서", kind: "file" }, { id: "chat", label: "고객 대화", kind: "user" }]}
      models={[{ id: "small", label: "작은 모델", price: 0.8 }, { id: "large", label: "큰 모델", price: 15 }]}
      outcomes={[{ id: "sent", label: "보낸 답변" }, { id: "again", label: "다시 쓴 답변", tone: "retried" }]}
      links={links}
      labels={labels}
    />
  );
}
