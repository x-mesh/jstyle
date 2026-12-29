import { HardwareFit, type FitModel, type HardwareFitLabels } from "../../react/hardware-fit";

const labels: Partial<HardwareFitLabels> = { title: "이 컴퓨터에서 돌릴 수 있는 모델", free: (free, total) => `${total} 중 ${free} 남음`, quant: "압축 정도", summary: (fit, total, quant) => `${quant}: ${total}개 중 ${fit}개 가능`, verdict: { fit: "여유 있음", tight: "빠듯함", over: "메모리 부족" } };
const models: FitModel[] = [
  { id: "8b", name: "작은 모델 8B", params: 8 },
  { id: "32b", name: "코드 모델 32B", params: 32 },
  { id: "70b", name: "큰 모델 70B", params: 70 },
];

export default function Demo() {
  return <HardwareFit models={models} machine={{ name: "작업용 노트북", total: 64, free: 42 }} quants={[{ id: "q4", label: "4비트", bits: 4.5 }, { id: "q8", label: "8비트", bits: 8.5 }]} labels={labels} />;
}
