import { createEngine } from './frame-core/engine.js';
import { setLang } from './frame-core/i18n.js';

setLang('ko');
const byId = id => document.getElementById(id);
const preview = byId('preview');
const engines = new Map();
let variant = 'plan';
let mode = 'interact';
let moveMode = 'flow';

const engine = () => engines.get(variant);
const frame = () => document.querySelector('iframe[data-variant="' + variant + '"]');

function update() {
  const state = engine()?.getState();
  const editable = mode === 'select' && Boolean(state?.selection);
  const freeMove = byId('free-move');
  freeMove.hidden = mode !== 'select';
  freeMove.setAttribute('aria-pressed', moveMode === 'free');
  const editHint = moveMode === 'free'
    ? '요소를 원하는 방향으로 끌어 옮기세요.'
    : '요소를 선택하거나 끌어서 순서를 바꾸세요.';
  const hint = mode === 'select' ? editHint : '직접 편집을 켜고 요소를 클릭하세요.';
  byId('selection').textContent = editable ? state.selections.at(-1).path : hint;
  for (const id of ['text', 'up', 'down']) byId(id).disabled = !editable;
  byId('undo').disabled = !state?.canUndo;
  byId('changes').replaceChildren(...(state?.changes || []).filter(change => !change.undone && !change.lost).map(change => {
    const item = document.createElement('li');
    item.textContent = change.label + ' · ' + change.desc;
    return item;
  }));
}

function openVariant(next) {
  variant = next;
  if (!frame()) {
    const target = next === 'plan' ? preview : document.createElement('iframe');
    target.dataset.variant = next;
    target.title = next === 'plan' ? '계획 시안' : '보드 시안';
    target.addEventListener('load', () => {
      engines.get(next)?.destroy();
      const editor = createEngine({
        doc: target.contentDocument,
        win: target.contentWindow,
        source: next === 'plan' ? '할 일 · 계획' : '할 일 · 보드',
        initialMode: 'interact',
        modeKeys: () => false,
        onNotice: notice => { byId('status').textContent = notice; },
        onChange: () => { if (variant === next) update(); }
      });
      engines.set(next, editor);
      editor.init();
      if (variant === next) syncMode();
    });
    target.src = './preview.html?variant=' + next;
    if (!target.isConnected) preview.parentElement.append(target);
  }
  document.querySelectorAll('iframe[data-variant]').forEach(item => {
    const shown = item.dataset.variant === variant;
    item.hidden = !shown;
    item.style.display = shown ? '' : 'none';
  });
  document.querySelectorAll('[data-variant][aria-pressed]').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.variant === variant);
  });
  syncMode();
  engine()?.refresh();
  update();
}

function syncMode() {
  const editor = engine();
  editor?.setMoveMode(moveMode);
  editor?.setMode(mode);
}

document.querySelectorAll('button[data-variant]').forEach(button => {
  button.onclick = () => openVariant(button.dataset.variant);
});
document.querySelectorAll('button[data-mode]').forEach(button => {
  button.onclick = () => {
    mode = button.dataset.mode;
    document.querySelectorAll('button[data-mode]').forEach(option => {
      option.setAttribute('aria-pressed', option === button);
    });
    syncMode();
    update();
  };
});
byId('free-move').onclick = () => {
  moveMode = moveMode === 'free' ? 'flow' : 'free';
  engine()?.setMoveMode(moveMode);
  update();
};
byId('text').onclick = () => engine()?.editText(engine().selectedId);
byId('up').onclick = () => engine()?.moveWithin(-1);
byId('down').onclick = () => engine()?.moveWithin(1);
byId('undo').onclick = () => engine()?.undo();
byId('feedback').onsubmit = async event => {
  event.preventDefault();
  const editor = engine();
  const note = byId('note').value.trim();
  const state = editor?.getState();
  const status = byId('status');
  if (!state || (!note && !state.applied)) {
    status.textContent = '의견을 적거나 시안에서 요소를 바꿔 주세요.';
    return;
  }
  const button = event.submitter;
  button.disabled = true;
  const request = {
    note, variant, selection: state.selections,
    diff: state.diff, viewport: frame().clientWidth
  };
  try {
    const response = await fetch('feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Jstyle-Token': new URLSearchParams(location.search).get('t') || '' },
      body: JSON.stringify(request)
    });
    if (!response.ok) throw new Error('feedback failed');
    const result = await response.json();
    status.textContent = result.state === 'queued' ? 'Codex 대기열에 접수됐습니다.' : '의견을 로컬에 저장했습니다. 세션 접수는 확인되지 않았습니다.';
  } catch {
    status.textContent = '의견을 보내지 못했습니다. 입력을 그대로 두었습니다.';
  } finally {
    button.disabled = false;
  }
};
openVariant('plan');
