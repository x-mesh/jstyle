// The skill stays usable after relocation: links resolve inside the folder,
// packaged text has no Han characters, and the library page's links work.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { HTMLParser } from "../scripts/lib/html-parser.mjs";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const inside = (target) => {
  const relative = path.relative(ROOT, target);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
};

test("skill references resolve without installation paths", () => {
  const markdown = (dir) => fs.readdirSync(dir).filter((name) => name.endsWith(".md")).sort().map((name) => path.join(dir, name));
  const sources = [path.join(ROOT, "SKILL.md"), ...["references", "references/extended", "references/eval"].flatMap((dir) => markdown(path.join(ROOT, dir)))];
  for (const source of sources) {
    for (const [, target] of fs.readFileSync(source, "utf8").matchAll(/\]\(([^)]+)\)/g)) {
      if (target.includes("://")) continue;
      const resolved = fs.realpathSync.native(path.resolve(path.dirname(source), target.split("#")[0]));
      assert.ok(inside(resolved), `${path.basename(source)}: ${target}`);
      assert.ok(fs.statSync(resolved).isFile(), `${path.basename(source)}: ${target}`);
    }
  }
});

// Mirrors Path.glob for the patterns package.json uses: "dir/", "dir/*.ext" or a file.
function packaged() {
  const { files } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const out = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.add(full);
    }
  };
  for (const pattern of files) {
    const star = pattern.indexOf("*");
    if (star < 0) {
      const target = path.join(ROOT, pattern);
      if (!fs.existsSync(target)) continue;
      if (fs.statSync(target).isDirectory()) walk(target);
      else out.add(target);
      continue;
    }
    const dir = path.join(ROOT, path.dirname(pattern));
    const suffix = pattern.slice(star + 1);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (name.endsWith(suffix) && fs.statSync(full).isFile()) out.add(full);
    }
  }
  return [...out].sort();
}

test("the kit guide names sections that the kit page has", () => {
  const page = fs.readFileSync(path.join(ROOT, "assets", "kit", "index.html"), "utf8");
  const sections = new Set([...page.matchAll(/<section class="doc-section" id="([^"]+)"/g)].map((m) => m[1]));
  const guide = fs.readFileSync(path.join(ROOT, "references", "extended", "kit.md"), "utf8");
  const named = [...guide.matchAll(/\| `#([a-z-]+)` \|/g)].map((m) => m[1]);
  assert.ok(named.length >= 30, `the choosing table has ${named.length} rows`);
  assert.deepEqual(named.filter((id) => !sections.has(id)), []);
});

test("packaged text has no Han characters", () => {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (const file of packaged()) {
    let text;
    try {
      text = decoder.decode(fs.readFileSync(file));
    } catch {
      continue;
    }
    assert.ok(!/[\u3400-\u4dbf\u4e00-\u9fff]/.test(text), `Use Korean or English in packaged text: ${path.relative(ROOT, file)}`);
  }
});

test("library resources and navigation resolve", () => {
  const source = path.join(ROOT, "assets", "extended", "index.html");
  const targets = [];
  const ids = new Set();
  const parser = new (class extends HTMLParser {
    handleStarttag(tag, attrs) {
      const values = new Map(attrs);
      if (values.has("id")) ids.add(values.get("id"));
      for (const key of ["href", "src"]) if (values.has(key)) targets.push(values.get(key));
    }
  })();
  parser.feed(fs.readFileSync(source, "utf8"));
  for (const target of targets) {
    if (target.startsWith("#")) {
      assert.ok(ids.has(target.slice(1)), target);
      continue;
    }
    assert.ok(!target.includes("://"), target);
    const resolved = fs.realpathSync.native(path.resolve(path.dirname(source), target));
    assert.ok(inside(resolved), target);
    assert.ok(fs.statSync(resolved).isFile(), target);
  }
});

const linked = (doc) => [...fs.readFileSync(path.join(ROOT, doc), "utf8").matchAll(/\]\(([^)]+)\)/g)]
  .filter(([, target]) => !target.includes("://"))
  .map(([, target]) => path.resolve(ROOT, path.dirname(doc), target.split("#")[0]));

const sectionNames = (doc) => [...fs.readFileSync(path.join(ROOT, doc), "utf8").replace(/^```[\s\S]*?^```$/gm, "").matchAll(/^## (.+)$/gm)].map((m) => m[1]);

test("a full redesign studies the past and records the decision", () => {
  const redesign = "references/extended/redesign.md";
  for (const [doc, targets] of [
    ["SKILL.md", [redesign]],
    ["references/extended/existing-projects.md", [redesign]],
    [redesign, ["references/style-explorer.md", "references/task-explore.md", "references/extended/design-system.md", "references/extended/kit.md"]],
    ["references/extended/kit.md", [redesign]],
  ]) {
    const found = linked(doc);
    for (const target of targets) assert.ok(found.includes(path.join(ROOT, target)), `${doc} does not link ${target}`);
  }
  const system = fs.readFileSync(path.join(ROOT, "references", "extended", "design-system.md"), "utf8");
  const template = system.match(/^```markdown\n([\s\S]*?)^```$/m)[1];
  const headings = [...template.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(["결정 기록", "기준 시스템"].filter((name) => !headings.includes(name)), []);
  assert.deepEqual(sectionNames(redesign), ["과거 찾기", "바꾼 이유와 요소 나누기", "시안 비교", "결정 기록"]);
  const text = fs.readFileSync(path.join(ROOT, redesign), "utf8");
  for (const marker of ["- 지킬 조건:", "- 버릴 것:", "- 새로 풀 것:", "이유 모름", '"baseline": true']) assert.ok(text.includes(marker), marker);
  const compare = text.split(/^## /m).find((section) => section.startsWith("시안 비교"));
  const options = [...compare.matchAll(/^\d+\. (.+)$/gm)].map((m) => m[1]);
  assert.equal(options.length, 2, "only the current screen and the new options are required");
  assert.match(options[0], /^현재 화면/);
  assert.match(options[1], /^새 안: .*셋/);
  for (const rule of ["과거의 장점을 모은 안이나 지금 배치를 다듬은 안은 새 안으로 세지 않습니다", "화면의 주인공, 첫 조작, 정보를 읽는 순서", "480px"]) assert.ok(compare.includes(rule), rule);
});

test("a new product finishes the front before the backend", () => {
  const front = "references/extended/frontend-first.md";
  const system = "references/extended/design-system.md";
  for (const [doc, target] of [["SKILL.md", front], [front, "references/extended/interactions.md"], [system, front]]) {
    assert.ok(linked(doc).includes(path.join(ROOT, target)), `${doc} does not link ${target}`);
  }
  const template = fs.readFileSync(path.join(ROOT, system), "utf8").match(/^```markdown\n([\s\S]*?)^```$/m)[1];
  assert.ok(!/^## .*화면 계약/m.test(template));
  assert.ok(fs.readFileSync(path.join(ROOT, front), "utf8").includes("screen-contract.md"));
  assert.deepEqual(sectionNames(front), ["그리기 전에", "화면 완성", "승인", "화면 계약", "백엔드를 붙인 뒤"]);
  const contract = fs.readFileSync(path.join(ROOT, front), "utf8").match(/^```markdown\n([\s\S]*?)^```$/m)[1];
  for (const field of ["데이터", "빈 값", "권한", "동작", "실패", "백엔드가 정할 것"]) assert.ok(contract.includes(`- ${field}:`), field);
});

test("screen layouts pair a good layout with a common failure", () => {
  const layouts = "references/screen-layouts.md";
  for (const [doc, target] of [["SKILL.md", layouts], [layouts, "references/extended/workspaces.md"], [layouts, "references/direction-persuasion.md"]]) {
    assert.ok(linked(doc).includes(path.join(ROOT, target)), `${doc} does not link ${target}`);
  }
  const sections = fs.readFileSync(path.join(ROOT, layouts), "utf8").split(/^## /m).slice(1);
  for (const type of ["목록", "상세", "편집", "대시보드", "랜딩"]) {
    const matching = sections.filter((section) => section.split("\n")[0].includes(type));
    assert.equal(matching.length, 1, type);
    for (const marker of ["좋은 배치", "흔한 실패", "이유"]) {
      assert.equal(matching[0].split("\n").filter((line) => line.startsWith(`- ${marker}:`)).length, 1, `${type}: ${marker}`);
    }
  }
});

test("the skill comparison keeps fixed tasks and a blind method", () => {
  const bench = "tests/bench/skill-compare.md";
  const text = fs.readFileSync(path.join(ROOT, bench), "utf8");
  assert.ok(!/[\u3400-\u4dbf\u4e00-\u9fff]/.test(text));
  const links = linked(bench);
  for (const target of links) assert.ok(inside(target) && fs.statSync(target).isFile(), target);
  assert.ok(links.includes(path.join(ROOT, "references", "style-explorer.md")));
  const sections = new Map(text.split(/^## /m).slice(1).map((section) => [section.split("\n")[0], section]));
  assert.deepEqual(["비교할 스킬 버전", "과제 자료", "고정 과제", "비교 방법"].filter((name) => !sections.has(name)), []);
  const tasks = sections.get("고정 과제").split(/^### /m).slice(1);
  assert.ok(tasks.length >= 5 && tasks.length <= 7, `${tasks.length} tasks`);
  assert.ok(tasks.some((task) => task.startsWith("기존 화면 다듬기\n")));
  for (const task of tasks) {
    for (const marker of ["요청", "시작 자료", "볼 것"]) {
      assert.equal(task.split("\n").filter((line) => line.startsWith(`- ${marker}:`)).length, 1, `${task.split("\n")[0]}: ${marker}`);
    }
  }
  assert.ok(!packaged().includes(path.join(ROOT, bench)));
  assert.ok(!linked("SKILL.md").includes(path.join(ROOT, bench)));

  const fixture = "tests/bench/uneven-dashboard.html";
  assert.ok(text.includes(fixture));
  assert.ok(!packaged().includes(path.join(ROOT, fixture)));
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, fixture), "utf8"), /https?:|(?:src|href)\s*=\s*["']?\/\/|@import|\bimport\b|url\(\s*["']?\/\/|<script[^>]*\ssrc=|<link[^>]*stylesheet/i);
});

test("the tool guide explains the gap report", () => {
  const tools = fs.readFileSync(path.join(ROOT, "references", "tools.md"), "utf8");
  for (const marker of ["`unevenGap`", "`--gaps`", "`gapsOmitted`"]) assert.ok(tools.includes(marker), marker);
});
