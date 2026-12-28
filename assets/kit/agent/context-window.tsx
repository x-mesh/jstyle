import { useState } from "react";
import { ContextWindow, type ContextPart } from "../../react/context-window";

export default function Demo() {
  const [parts, setParts] = useState<ContextPart[]>([
    { id: "system", label: "시스템", tokens: 12_000, locked: true },
    { id: "files", label: "파일", items: [{ id: "a", label: "schema.sql", tokens: 14_000 }, { id: "b", label: "README.md", tokens: 8_000 }] },
    { id: "chat", label: "대화", tokens: 30_000, compact: true },
    { id: "tools", label: "도구", tokens: 9_000 },
    { id: "memory", label: "기억", tokens: 9_000 },
  ]);
  const update = (id: string, change: (part: ContextPart) => ContextPart) =>
    setParts((prev) => prev.map((part) => (part.id === id ? change(part) : part)));
  return (
    <ContextWindow
      title="컨텍스트"
      model="Opus"
      limit={100_000}
      parts={parts}
      onRemoveItem={(id, itemId) => update(id, (part) => ({ ...part, items: part.items?.filter((item) => item.id !== itemId) }))}
      onCompact={(id) => update(id, (part) => ({ ...part, tokens: 8_000, compact: false }))}
      labels={{ left: (tokens) => `${tokens} 남음`, remove: "제거", compact: "압축", locked: "고정" }}
    />
  );
}
