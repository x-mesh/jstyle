import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { html, pages, searchIndex, sourceHash } from "../scripts/build_agent_page.mjs";
import { checkSource, loadKitTokens } from "../scripts/check.mjs";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const CLI = path.join(ROOT, "bin", "jstyle.mjs");
const REACT = path.join(ROOT, "assets", "react");
const { components } = JSON.parse(fs.readFileSync(path.join(REACT, "registry.json"), "utf8"));
const names = Object.keys(components);
const source = (name) => fs.readFileSync(path.join(REACT, `${name}.tsx`), "utf8");

function project(t, react = "^19.0.0") {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "jstyle-add-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  fs.mkdirSync(path.join(folder, "src"));
  fs.writeFileSync(path.join(folder, "package.json"), JSON.stringify({ dependencies: { react } }));
  return folder;
}
const add = (cwd, ...args) => spawnSync(process.execPath, [CLI, "add", ...args], { cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });

test("the registry lists every component file", () => {
  const files = fs.readdirSync(REACT).filter((name) => name.endsWith(".tsx")).map((name) => name.slice(0, -4));
  assert.deepEqual(files.sort(), [...names].sort());
});

test("the kit's agent pages show every component once with current scripts", () => {
  assert.deepEqual(pages.flatMap((page) => page.items.map(({ name }) => name)).sort(), [...names].sort());
  const kit = path.join(ROOT, "assets", "kit");
  const stale = "is out of date. Run: node scripts/build_agent_page.mjs";
  for (const name of ["agent-react", ...pages.map(({ file }) => file)]) {
    const built = /source:(\w+)/.exec(fs.readFileSync(path.join(kit, `${name}.js`), "utf8"))?.[1];
    assert.equal(built, sourceHash(), `assets/kit/${name}.js ${stale}`);
  }
  assert.equal(fs.readFileSync(path.join(kit, "agent-search.js"), "utf8").replaceAll("\r\n", "\n"), searchIndex(), `assets/kit/agent-search.js ${stale}`);
  for (const page of pages) assert.equal(fs.readFileSync(path.join(kit, `${page.file}.html`), "utf8").replaceAll("\r\n", "\n"), html(page), `assets/kit/${page.file}.html ${stale}`);
});

test("components stand alone and follow the kit in both schemes", () => {
  const roots = new Map();
  for (const name of names) {
    const code = source(name).replaceAll("\r\n", "\n");
    const root = /<style href="([\w-]+)"/.exec(code)?.[1];
    assert.ok(root, `${name}: style href`);
    assert.equal(roots.get(root), undefined, `${name} and ${roots.get(root)} share the style href ${root}`);
    roots.set(root, name);
    for (const [, variable] of code.matchAll(/var\((--[\w-]+)\)/g)) {
      assert.match(code, new RegExp(`${variable}(?:"(?: as string)?\\]?)?\\s*:`), `${name}: ${variable} has no fallback and is not set here`);
    }
    for (const [rule] of code.matchAll(/:where\([^)]*\.dark[^{]*/g)) assert.ok(rule.includes('[data-jk-scheme="dark"]'), `${name}: ${rule}`);
    const css = /const \w*css\w* = (?:\/\* css \*\/ )?`([\s\S]*?)`;/i.exec(code)[1].replace(/\/\*[\s\S]*?\*\//g, "");
    const controls = new Set([...code.matchAll(/<(?:button|input|textarea|select)\b[^>]*?className="([\w-]+__[\w-]+)/g)].map((m) => m[1]));
    for (const [, prelude] of css.matchAll(/([^{}]+)\{/g)) {
      if (prelude.includes("@")) continue;
      for (const selector of prelude.split(",").map((part) => part.trim())) {
        const control = /^\.([\w-]+?)(?:--[\w-]+)?(?=[:.[]|$)/.exec(selector)?.[1];
        assert.ok(!controls.has(control), `${name}: ${selector} loses to the kit's button reset; write .${root} ${selector}`);
      }
    }
  }
});

test("components import only react", () => {
  for (const name of names) {
    assert.deepEqual([...source(name).matchAll(/from "([^"]+)"/g)].map((m) => m[1]), ["react"], name);
  }
});

test("component styles follow the kit rules", () => {
  const kit = loadKitTokens();
  for (const name of names) {
    const css = /const \w*css = `([\s\S]*?)`;/i.exec(source(name))?.[1];
    assert.ok(css, `${name} has no style block`);
    const errors = checkSource(css, { kit, useKit: true }).filter((finding) => finding.level === "error");
    assert.deepEqual(errors.map((finding) => `${finding.rule} ${finding.prop}: ${finding.value}`), [], name);
    for (const [, token] of css.matchAll(/var\(\s*(--jk-[\w-]+)/g)) assert.ok(kit.tokens.has(token), `${name} reads ${token}, which the kit does not set`);
  }
});

test("add without a name lists the components", (t) => {
  const result = add(project(t));
  assert.equal(result.status, 0);
  for (const name of names) assert.match(result.stdout, new RegExp(`^${name} `, "m"));
});

test("add copies into src/components/ui and is safe to repeat", (t) => {
  const folder = project(t);
  const target = path.join(folder, "src", "components", "ui", "approval-card.tsx");
  const first = add(folder, "approval-card");
  assert.equal(first.status, 0);
  assert.equal(first.stdout.trim(), path.relative(folder, target));
  assert.equal(first.stderr, "");
  assert.equal(fs.readFileSync(target, "utf8"), source("approval-card"));
  const again = add(folder, "approval-card");
  assert.equal(again.status, 0);
  assert.equal(again.stdout, "");
});

test("add writes nothing when one file was edited, unless forced", (t) => {
  const folder = project(t);
  const edited = path.join(folder, "ui", "approval-card.tsx");
  fs.mkdirSync(path.dirname(edited));
  fs.writeFileSync(edited, "mine");
  const refused = add(folder, ...names, "--to", "ui");
  assert.equal(refused.status, 1);
  assert.deepEqual(fs.readdirSync(path.dirname(edited)), ["approval-card.tsx"]);
  assert.equal(fs.readFileSync(edited, "utf8"), "mine");
  assert.equal(add(folder, ...names, "--to=ui", "--force").status, 0);
  assert.equal(fs.readFileSync(edited, "utf8"), source("approval-card"));
});

test("add rejects names outside the registry and warns about an older React", (t) => {
  const folder = project(t, "~18.3.1");
  for (const bad of ["nope", "../registry", "toString"]) assert.equal(add(folder, bad).status, 2, bad);
  assert.equal(add(folder, "approval-card", "--to").status, 2);
  assert.ok(!fs.existsSync(path.join(folder, "src", "components")));
  const old = add(folder, "approval-card");
  assert.equal(old.status, 0);
  assert.match(old.stderr, /React는 18/);
});

test("a copied component does not make check treat a project as a kit project", (t) => {
  const folder = project(t);
  add(folder, ...names);
  const result = spawnSync(process.execPath, [CLI, "check", path.join(folder, "src"), "--json"], { encoding: "utf8" });
  assert.equal(JSON.parse(result.stdout).kit, false);
});
