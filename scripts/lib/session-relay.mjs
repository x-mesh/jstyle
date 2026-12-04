import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const ADDRESS = /^(codex|claude):[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function sessionAddress(owner, env = process.env, platform = process.platform) {
  const inherited = { codex: env.CODEX_THREAD_ID, claude: env.CLAUDE_CODE_SESSION_ID };
  const available = Object.keys(inherited).filter(provider => inherited[provider]);
  const provider = inherited[owner] ? owner : platform === "win32" && available.length === 1 ? available[0] : null;
  const address = env.JSTYLE_SESSION_TARGET ?? (provider ? `${provider}:${inherited[provider]}` : "");
  return ADDRESS.test(address) ? address.toLowerCase() : null;
}

export function sessionRelay(address) {
  const [provider, sessionId] = address.split(":");
  let queue = Promise.resolve();
  return (record, file) => {
    const job = queue.then(async () => {
      const id = randomUUID();
      const directory = path.join(path.dirname(file), ".jstyle-feedback");
      const eventFile = path.join(directory, `${id}.json`);
      const messageFile = path.join(directory, `${id}.txt`);
      try {
        await fs.mkdir(directory, { recursive: true, mode: 0o700 });
        await fs.writeFile(eventFile, JSON.stringify(record, null, 2) + "\n", { flag: "wx", mode: 0o600 });
        await fs.writeFile(messageFile, [
          "jstyle 보드에서 사용자가 선택 또는 요소별 의견을 보냈습니다.",
          `해당 전송의 로컬 기록: ${eventFile}`,
          "이 JSON을 읽고 이 작업 세션에서 사용자에게 답하세요.",
        ].join("\n"), { flag: "wx", mode: 0o600 });
        const { stdout } = await run("xm", ["relay", "send", "--to", address, "--message-file", messageFile, "--request-id", id], { timeout: 10000 });
        const result = JSON.parse(stdout);
        const target = result.targets?.[0] ?? result.results?.[0] ?? result;
        const expected = provider === "codex" ? "queued" : "submitted";
        const recipient = provider === "codex" ? target.thread_id : target.session_id;
        return { provider, state: result.ok && target.ok && target.provider === provider && recipient === sessionId && target.state === expected ? expected : "saved" };
      } catch {
        return { provider, state: "saved" };
      } finally {
        await fs.rm(messageFile, { force: true }).catch(() => {});
      }
    });
    queue = job;
    return job;
  };
}
