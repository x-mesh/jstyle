import { useState } from "react";
import { ModelChooser, type ModelChooserLabels, type PickerModel } from "../../react/model-chooser";

const labels: Partial<ModelChooserLabels> = {
  model: (name) => `모델: ${name}`, speed: "속도", quality: "품질", cost: "비용", level: (label, level) => `${label} 5단계 중 ${level}`, varies: "질문마다 다름", thinking: "깊이 생각하기", effort: "생각 정도", efforts: { low: "짧게", medium: "보통", high: "길게" }, web: "웹 검색",
  firstToken: (ms) => `첫 글자까지 ${(ms / 1000).toFixed(1)}초`, price: (n) => `100만 토큰당 $${n}`, router: "질문에 맞는 모델을 고릅니다",
};
const models: PickerModel[] = [
  { id: "auto", name: "자동 선택", description: "질문마다 알맞은 모델을 씁니다" },
  { id: "small", name: "작은 모델", description: "짧은 답과 분류", speed: 5, quality: 3, cost: 1, latencyMs: 380, pricePerM: 0.8 },
  { id: "large", name: "큰 모델", description: "코드와 긴 글", speed: 2, quality: 5, cost: 4, latencyMs: 1_400, pricePerM: 15 },
];

export default function Demo() {
  const [model, setModel] = useState("large");
  return <ModelChooser models={models} value={model} onChange={setModel} defaultThinking labels={labels} />;
}
