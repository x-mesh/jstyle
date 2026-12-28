import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import AgentActivityLog from "./agent-activity-log";
import AgentActivityLogSource from "./agent-activity-log.tsx?source";
import AgentPlan from "./agent-plan";
import AgentPlanSource from "./agent-plan.tsx?source";
import ToolCallCard from "./tool-call-card";
import ToolCallCardSource from "./tool-call-card.tsx?source";
import TraceWaterfall from "./trace-waterfall";
import TraceWaterfallSource from "./trace-waterfall.tsx?source";
import RunControls from "./run-controls";
import RunControlsSource from "./run-controls.tsx?source";
import ApprovalCard from "./approval-card";
import ApprovalCardSource from "./approval-card.tsx?source";
import PermissionRequest from "./permission-request";
import PermissionRequestSource from "./permission-request.tsx?source";
import ChatComposer from "./chat-composer";
import ChatComposerSource from "./chat-composer.tsx?source";
import CitedAnswer from "./cited-answer";
import CitedAnswerSource from "./cited-answer.tsx?source";
import ContextWindow from "./context-window";
import ContextWindowSource from "./context-window.tsx?source";

const demos: Record<string, [ComponentType, string]> = {
  "agent-activity-log": [AgentActivityLog, AgentActivityLogSource],
  "agent-plan": [AgentPlan, AgentPlanSource],
  "tool-call-card": [ToolCallCard, ToolCallCardSource],
  "trace-waterfall": [TraceWaterfall, TraceWaterfallSource],
  "run-controls": [RunControls, RunControlsSource],
  "approval-card": [ApprovalCard, ApprovalCardSource],
  "permission-request": [PermissionRequest, PermissionRequestSource],
  "chat-composer": [ChatComposer, ChatComposerSource],
  "cited-answer": [CitedAnswer, CitedAnswerSource],
  "context-window": [ContextWindow, ContextWindowSource],
};

for (const example of document.querySelectorAll<HTMLElement>("[data-agent-demo]")) {
  const [Demo, source] = demos[example.dataset.agentDemo!];
  // doc.js shows this text under "코드 보기" in place of the rendered markup.
  example.dataset.docSource = source;
  createRoot(example.querySelector(".doc-demo > div")!).render(<Demo />);
}
