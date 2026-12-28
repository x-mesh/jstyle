import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

/** Renders each demo of a page. scripts/build_agent_page.mjs writes the call. */
export function mount(demos: Record<string, [ComponentType, string]>) {
  for (const example of document.querySelectorAll<HTMLElement>("[data-agent-demo]")) {
    const [Demo, source] = demos[example.dataset.agentDemo!];
    // doc.js shows this text under "코드 보기" in place of the rendered markup.
    example.dataset.docSource = source;
    createRoot(example.querySelector(".doc-demo > div")!).render(<Demo />);
  }
}
