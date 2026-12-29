import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

interface Page {
  file: string;
  title: string;
  html: string;
}

/**
 * Renders each demo of a page. scripts/build_agent_page.mjs writes the call.
 * When doc.js loads the script into another group's page, the sections are added below that page first.
 */
export function mount(demos: Record<string, [ComponentType, string]>, page: Page) {
  const find = (name: string) => document.querySelector<HTMLElement>(`[data-agent-demo="${name}"]`);
  const names = Object.keys(demos);
  const added = !find(names[0]);
  if (added) document.querySelector(".doc-main")!.insertAdjacentHTML("beforeend", page.html);
  for (const name of names) {
    const [Demo, source] = demos[name];
    const example = find(name)!;
    // doc.js shows this text under "코드 보기" in place of the rendered markup.
    example.dataset.docSource = source;
    createRoot(example.querySelector(".doc-demo > div")!).render(<Demo />);
  }
  if (added) document.dispatchEvent(new CustomEvent("doc:added", { detail: { file: page.file, title: page.title } }));
}
