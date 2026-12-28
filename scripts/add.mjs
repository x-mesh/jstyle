#!/usr/bin/env node
// Copies React components of the kit into a project; the project owns the copies from then on.
//
//     node scripts/add.mjs agent-activity-log --to src/components/ui
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = path.resolve(fileURLToPath(new URL("../assets/react", import.meta.url)));

const HELP = `usage: jstyle add [이름...] [--to <폴더>] [--force]

에이전트 화면용 React 컴포넌트를 프로젝트로 복사합니다. 이름 없이 실행하면 목록을 보여 줍니다.
복사한 파일은 react만 불러오며 React 19 이상이 필요합니다. 키트(kit.css)가 있으면 키트의 색·모서리·글꼴을 따르고, 없으면 자체 값을 씁니다.

  --to <폴더>  복사할 폴더. 없으면 src 폴더가 있을 때 src/components/ui, 아니면 components/ui
  --force      내용이 다른 기존 파일을 덮어씀

쓴 파일의 경로는 stdout, 안내는 stderr로 나옵니다.
종료 코드: 0 완료, 1 내용이 다른 파일이 있어 아무것도 쓰지 않음, 2 잘못된 인수
`;

function parseArgs(argv) {
  const opts = { names: [], to: null, force: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") opts.help = true;
    else if (arg === "--force") opts.force = true;
    else if (arg === "--to") {
      if (!argv[i + 1]) throw new Error("--to에 폴더가 필요합니다");
      opts.to = argv[++i];
    } else if (arg.startsWith("--to=") && arg.length > 5) opts.to = arg.slice(5);
    else if (arg.startsWith("-")) throw new Error(`알 수 없는 선택지입니다: ${arg}`);
    else opts.names.push(arg);
  }
  opts.names = [...new Set(opts.names)];
  return opts;
}

// Major version of react in the nearest package.json, or null when it names none.
function reactMajor(from) {
  for (let dir = from; ;) {
    const file = path.join(dir, "package.json");
    if (fs.existsSync(file)) {
      const { dependencies, peerDependencies, devDependencies } = JSON.parse(fs.readFileSync(file, "utf8"));
      const range = dependencies?.react ?? devDependencies?.react ?? peerDependencies?.react;
      const major = /\d+/.exec(range ?? "");
      return major ? Number(major[0]) : null;
    }
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

export function run(argv, { cwd = process.cwd(), stdout = process.stdout, stderr = process.stderr } = {}) {
  const { react, components } = JSON.parse(fs.readFileSync(path.join(SOURCE, "registry.json"), "utf8"));
  let opts;
  try { opts = parseArgs(argv); } catch (error) { stderr.write(`add: ${error.message}\n${HELP}`); return 2; }
  if (opts.help) { stdout.write(HELP); return 0; }
  if (!opts.names.length) {
    const width = Math.max(...Object.keys(components).map((name) => name.length));
    for (const [name, summary] of Object.entries(components)) stdout.write(`${name.padEnd(width)}  ${summary}\n`);
    return 0;
  }
  const unknown = opts.names.filter((name) => !Object.hasOwn(components, name));
  if (unknown.length) { stderr.write(`add: 없는 컴포넌트입니다: ${unknown.join(", ")}\n목록: jstyle add\n`); return 2; }

  const folder = path.resolve(cwd, opts.to ?? path.join(fs.existsSync(path.join(cwd, "src")) ? "src" : "", "components", "ui"));
  const plan = opts.names.map((name) => {
    const target = path.join(folder, `${name}.tsx`);
    const text = fs.readFileSync(path.join(SOURCE, `${name}.tsx`), "utf8");
    const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null;
    return { target, text, state: current === null ? "new" : current === text ? "same" : "differs" };
  });
  const shown = (file) => path.relative(cwd, file) || file;
  const differs = plan.filter((item) => item.state === "differs");
  if (differs.length && !opts.force) {
    stderr.write(`add: 내용이 다른 파일이 있어 아무것도 쓰지 않았습니다: ${differs.map((item) => shown(item.target)).join(", ")}\n덮어쓰려면 --force, 다른 곳에 두려면 --to <폴더>\n`);
    return 1;
  }
  fs.mkdirSync(folder, { recursive: true });
  for (const { target, text, state } of plan) {
    if (state === "same") { stderr.write(`이미 같은 파일입니다: ${shown(target)}\n`); continue; }
    fs.writeFileSync(target, text);
    stdout.write(`${shown(target)}\n`);
  }
  const major = reactMajor(folder);
  if (major !== null && major < react) stderr.write(`주의: 이 프로젝트의 React는 ${major}입니다. 스타일을 한 번만 넣는 기능이 React ${react}부터 동작합니다.\n`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = run(process.argv.slice(2));
