import { useState } from "react";

import { RunWindow } from "../../react/run-window";

const time = (minutes: number) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}시간`, minutes % 60 && `${minutes % 60}분`].filter(Boolean).join(" ") || "0분";

export default function Demo() {
  const [[start, end], setWindow] = useState([600, 840]);
  return (
    <RunWindow
      title="실행할 시간"
      label="상품 색인 다시 만들기"
      range={[480, 1200]}
      start={start}
      end={end}
      now={702}
      step={15}
      agent={{ id: "scout", name: "색인 담당" }}
      onChange={(from, to) => setWindow([from, to])}
      labels={{ window: (name) => `${name} 실행 시간`, range: (from, to) => `${from}부터 ${to}까지`, length: time, startsIn: (m) => `${time(m)} 뒤 시작`, left: (m) => `${time(m)} 남음`, over: "끝남" }}
    />
  );
}
