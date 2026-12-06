import { randomBytes, timingSafeEqual } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sessionAddress, sessionRelay } from '../../scripts/lib/session-relay.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const frameMesh = process.argv[2];
const port = Number(process.env.JSTYLE_WORKBENCH_PORT ?? '8877');
if (!frameMesh || !Number.isInteger(port) || port < 1 || port > 65535) {
  process.stderr.write('사용법: node assets/visual-workbench/server.mjs <frame-mesh 체크아웃 경로>\n');
  process.exit(1);
}
const engineRoot = path.resolve(frameMesh, 'src/core');
const host = '127.0.0.1';
const origin = `http://${host}:${port}`;
const token = randomBytes(24).toString('hex');
const address = sessionAddress('codex');
const relay = address ? sessionRelay(address) : null;
const assetNames = ['index.html', 'style.css', 'workbench.js', 'preview.html', 'preview.js'];
const engineNames = ['engine.js', 'handoff.js', 'history.js', 'i18n.js', 'keys.js', 'props.js', 'tokens.js'];
const allowed = new Set([...assetNames, ...engineNames.map(name => 'frame-core/' + name)]);
const limit = 96 * 1024;
const feedbackRoot = fileURLToPath(new URL('../../.jstyle/visual-workbench/feedback', import.meta.url));

try {
  await Promise.all(engineNames.map(name => access(path.join(engineRoot, name))));
} catch {
  process.stderr.write('지정한 frame-mesh 체크아웃에서 src/core 모듈을 읽을 수 없습니다.\n');
  process.exit(1);
}

function authorized(req) {
  const presented = req.headers['x-jstyle-token'];
  return req.headers.origin === origin && typeof presented === 'string'
    && presented.length === token.length && Buffer.byteLength(presented) === token.length
    && timingSafeEqual(Buffer.from(presented), Buffer.from(token));
}

async function saveFeedback(req, res) {
  if (!authorized(req)) {
    res.writeHead(403).end();
    return;
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of req) {
    length += chunk.length;
    if (length > limit) {
      res.writeHead(413).end();
      return;
    }
    chunks.push(chunk);
  }
  let record;
  try {
    const { note, variant, selection, diff, viewport } = JSON.parse(Buffer.concat(chunks));
    if (typeof note !== 'string' || note.length > 2000 || !['plan', 'board'].includes(variant)
      || !Array.isArray(selection) || !Array.isArray(diff) || !Number.isInteger(viewport)) {
      throw new TypeError('invalid feedback');
    }
    record = { kind: 'visual-workbench-feedback', note, variant, selection, diff, viewport };
  } catch {
    res.writeHead(400).end();
    return;
  }
  await mkdir(feedbackRoot, { recursive: true, mode: 0o700 });
  const file = path.join(feedbackRoot, randomBytes(16).toString('hex') + '.json');
  await writeFile(file, JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  const result = relay ? await relay(record, file) : { state: 'saved' };
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.headers.host !== `${host}:${port}`) {
    res.writeHead(403).end();
    return;
  }
  const pathname = (req.url || '').split('?')[0];
  try {
    if (req.method === 'POST' && pathname === '/feedback') {
      await saveFeedback(req, res);
      return;
    }
    const asset = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (req.method !== 'GET' || !allowed.has(asset)) {
      res.writeHead(404).end();
      return;
    }
    const type = asset.endsWith('.js') ? 'text/javascript' : asset.endsWith('.css') ? 'text/css' : 'text/html';
    const file = asset.startsWith('frame-core/')
      ? path.join(engineRoot, path.basename(asset))
      : path.join(root, asset);
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(body);
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(port, host, () => process.stdout.write(origin + '/?t=' + token + '\n'));
