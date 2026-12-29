import assert from "node:assert/strict";
import { test } from "node:test";
import { createChrome } from "../scripts/chrome.mjs";
import { pages as agentPages } from "../scripts/build_agent_page.mjs";

const pageUrl = new URL("../assets/kit/index.html", import.meta.url).href;

test("component kit: behaviors, keyboard, focus, and narrow reflow", { timeout: 60000 }, async () => {
  const browser = createChrome({ prefix: "jstyle-kit-test-" });
  let socket;
  let sequence = 0;
  const pending = new Map();
  const exceptions = [];
  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 10000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  try {
    socket = new WebSocket(await browser.launch());
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
      const call = pending.get(message.id);
      if (!call) return;
      pending.delete(message.id);
      clearTimeout(call.timer);
      if (message.error) call.reject(new Error(message.error.message));
      else call.resolve(message.result);
    };
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cdp = (method, params) => send(method, params, sessionId);
    const evaluate = async (expression) => {
      const response = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      assert.equal(response.exceptionDetails, undefined, JSON.stringify(response.exceptionDetails));
      return response.result.value;
    };
    const waitFor = async (expression) => {
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        if (await evaluate(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
      assert.fail(`Condition not reached: ${expression}`);
    };
    // The message tells a page that has not reloaded yet from a saved value that was lost.
    const assertScheme = async (expected) => {
      const state = await evaluate(`({
        scheme: document.documentElement.dataset.jkScheme,
        saved: localStorage.getItem("jk-doc-scheme"),
        beforeReload: window.beforeReload === true,
        readyState: document.readyState,
        url: location.href,
      })`);
      assert.equal(state.scheme, expected, `expected the ${expected} scheme: ${JSON.stringify(state)}`);
    };
    // Chrome now and then gives a document that has just opened an empty view of localStorage: it reads nothing there and
    // what it writes is lost, while the next document reads the storage normally. A document that cannot see the mark is
    // reloaded, so every save and every saved value below is checked in a document that sees the storage.
    const reloadOnce = async (settled) => {
      await evaluate("window.beforeReload = true");
      await cdp("Page.reload");
      await waitFor(`window.beforeReload !== true && ${settled}`);
    };
    const seesStorage = async (settled, seed = false) => {
      const sees = 'localStorage.getItem("jk-test-mark") === "1"';
      for (let attempt = 1; attempt <= 3 && !(await evaluate(sees)); attempt++) {
        // The first page writes the mark; it counts once a later document reads it back.
        if (seed) await evaluate('localStorage.setItem("jk-test-mark", "1")');
        await reloadOnce(settled);
      }
      assert.equal(await evaluate(sees), true, "localStorage stayed empty through three reloads");
    };
    const reload = async (settled) => {
      await reloadOnce(settled);
      await seesStorage(settled);
    };
    const click = async (selector) => {
      const point = await evaluate(`(async () => {
        const element = document.querySelector(${JSON.stringify(selector)});
        element.scrollIntoView({block:'center'});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const rect = element.getBoundingClientRect();
        return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
      })()`);
      await cdp("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
      await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
    };
    const key = async (value) => {
      const virtualKey = { ArrowRight: 39, ArrowDown: 40, End: 35, Escape: 27, Enter: 13 }[value];
      await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: value, code: value, windowsVirtualKeyCode: virtualKey, ...(value === "Enter" ? { text: "\r" } : {}) });
      await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: value, code: value, windowsVirtualKeyCode: virtualKey });
    };
    const text = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent.trim()`);
    const attr = (selector, name) => evaluate(`document.querySelector(${JSON.stringify(selector)}).getAttribute(${JSON.stringify(name)})`);

    await cdp("Page.enable");
    await cdp("Runtime.enable");
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    // A dark host (the Windows dark-theme CI job) must not switch the docs page; the dark scheme is tested explicitly.
    await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
    await cdp("Page.navigate", { url: pageUrl });
    await waitFor("document.readyState === 'complete' && window.jk && document.querySelectorAll('.doc-code').length > 0");
    await seesStorage("document.readyState === 'complete' && window.jk && document.querySelectorAll('.doc-code').length > 0", true);
    assert.equal(await evaluate("document.querySelectorAll('.doc-nav ol a').length"), await evaluate("document.querySelectorAll('.doc-section').length"));
    assert.ok(await evaluate("document.querySelectorAll('#doc-icon-grid figure').length") > 40);
    assert.equal(await evaluate("[...document.querySelectorAll('.doc-code code')].some((code) => /data-doc-|doc-result/.test(code.textContent))"), false);
    const snippet = await evaluate("document.querySelector('.doc-code code').textContent");
    await click(".doc-code summary");
    await waitFor("document.querySelector('.doc-code .doc-tok-tag') !== null");
    assert.equal(await evaluate("document.querySelector('.doc-code code').textContent"), snippet);
    await click(".doc-code summary");

    await click("#tab-job");
    assert.equal(await attr("#tab-job", "aria-selected"), "true");
    assert.equal(await evaluate("document.querySelector('#panel-job').hidden"), false);
    assert.equal(await evaluate("document.querySelector('#panel-info').hidden"), true);
    await key("ArrowRight");
    assert.equal(await evaluate("document.activeElement.id"), "tab-docs");
    assert.equal(await evaluate("document.querySelector('#panel-docs').hidden"), false);

    await click('[aria-controls="kit-acc-2"]');
    assert.equal(await evaluate("document.querySelector('#kit-acc-2').hidden"), false);
    await click('[aria-controls="kit-acc-1"]');
    assert.equal(await evaluate("document.querySelector('#kit-acc-1').hidden"), true);
    assert.equal(await evaluate("document.querySelector('#kit-dependency-2').hidden"), true);
    await click('[aria-controls="kit-dependency-2"]');
    assert.equal(await evaluate("document.querySelector('#kit-dependency-2').hidden"), false);
    await click('[aria-controls="kit-dependency-2"]');
    assert.equal(await evaluate("document.querySelector('#kit-dependency-2').hidden"), true);
    await click('[aria-controls="kit-dependency-list-2"]');
    assert.equal(await evaluate("document.querySelector('#kit-dependency-list-2').hidden"), false);
    assert.equal(await evaluate("document.querySelector('#kit-dependency-2').hidden"), true);
    await click('[aria-controls="kit-layout-tree-dashboard"]');
    assert.equal(await evaluate("document.querySelector('#kit-layout-tree-dashboard').hidden"), true);
    await key("Enter");
    assert.equal(await evaluate("document.querySelector('#kit-layout-tree-dashboard').hidden"), false);
    await click('[aria-controls="kit-tree-1 kit-tree-2"]');
    assert.equal(await evaluate("['kit-tree-1', 'kit-tree-2'].every((id) => document.getElementById(id).hidden)"), true);

    const previewColors = `(() => { const p = document.getElementById('doc-theme-preview'); return [getComputedStyle(p.querySelector('.jk-btn-primary')).backgroundColor, getComputedStyle(p.querySelector('.jk-btn-primary')).color, getComputedStyle(p.querySelector('.jk-badge-done')).backgroundColor]; })()`;
    const [defaultButton, , defaultBadge] = await evaluate(previewColors);
    await click('[data-doc-theme-switch] [value="purple"]');
    assert.equal(await evaluate("document.documentElement.dataset.jkTheme"), "purple");
    await waitFor(`${previewColors}[0] === 'rgb(145, 105, 255)'`);
    const [purpleButton, , purpleBadge] = await evaluate(previewColors);
    assert.equal(purpleButton, "rgb(145, 105, 255)");
    assert.notEqual(purpleButton, defaultButton);
    assert.equal(purpleBadge, defaultBadge);
    await click('[data-doc-theme-switch] [value="lime"]');
    assert.equal((await evaluate(previewColors))[1], "rgb(28, 42, 0)");
    await click('[data-doc-theme-switch] [value=""]');
    assert.equal(await evaluate("'jkTheme' in document.documentElement.dataset"), false);
    // A jk:change with no pressed button keeps the current theme.
    await click('[data-doc-theme-switch] [value="purple"]');
    await evaluate(`(() => { const group = document.querySelector('[data-doc-theme-switch]'); group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); group.dispatchEvent(new CustomEvent('jk:change', { bubbles: true, detail: {} })); })()`);
    assert.equal(await evaluate("document.documentElement.dataset.jkTheme"), "purple");
    await click('[data-doc-theme-switch] [value=""]');

    await click('#menu .jk-menu [value="완료율"]');
    assert.equal(await attr('#menu .jk-menu [value="완료율"]', "aria-pressed"), "true");
    assert.equal(await text("#menu .doc-result"), "켜진 항목: 멤버, 응답, 완료율");
    await click('#lists .jk-choice-list [value="PDF 보고서"]');
    assert.equal(await evaluate("document.querySelectorAll('#lists .jk-choice-list [aria-pressed=true]').length"), 1);
    assert.equal(await attr('#lists .jk-choice-list [value="PDF 보고서"]', "aria-pressed"), "true");

    await click('#lists .jk-nav-list [role=option]');
    await key("ArrowDown");
    assert.equal(await evaluate("document.activeElement.dataset.value"), "2026년 7월 1일");
    assert.equal(await evaluate("document.querySelector('#lists .jk-nav-list [aria-selected=true]').dataset.value"), "2026년 7월 1일");

    assert.equal(await evaluate("document.querySelector('[data-jk-checkall]').indeterminate"), true);
    await click("[data-jk-checkall]");
    assert.equal(await evaluate("[...document.querySelectorAll('input[name=kit-docs]')].every((input) => input.checked)"), true);
    await click('input[name="kit-docs"]');
    assert.equal(await evaluate("document.querySelector('[data-jk-checkall]').indeterminate"), true);
    assert.equal(await text("#choices .doc-example:nth-of-type(2) .doc-result"), "2개 선택됨");

    await click("#kit-memo");
    await cdp("Input.insertText", { text: "노트북은 맥으로" });
    assert.equal(await text("#kit-memo-count"), "8 / 200");

    assert.equal(await evaluate("document.querySelector('[data-jk-bulk]').hidden"), true);
    await click('input[name="kit-tasks"]');
    await click('[data-jk-checkall="kit-tasks"]');
    assert.equal(await evaluate("document.querySelector('[data-jk-bulk]').hidden"), false);
    assert.equal(await text("[data-jk-bulk-count]"), "3");
    await click("[data-jk-bulk-clear]");
    assert.equal(await evaluate("document.querySelector('[data-jk-bulk]').hidden"), true);
    assert.equal(await evaluate("document.querySelector('[data-jk-checkall=kit-tasks]').checked"), false);

    await click('.jk-days [value="화"]');
    assert.equal(await evaluate("document.querySelectorAll('.jk-days [aria-pressed=true]').length"), 4);
    await click('.jk-month-grid [value="11월 9일"]');
    assert.deepEqual(await evaluate("[...document.querySelectorAll('.jk-month-grid [aria-pressed=true]')].map((b) => b.value)"), ["11월 9일"]);
    await click(".jk-switch input:not(:disabled)");
    assert.equal(await evaluate("document.querySelector('.jk-switch input').checked"), false);

    await click('[data-jk="dialog"][aria-controls="kit-dialog"]');
    assert.equal(await evaluate("document.querySelector('#kit-dialog').open"), true);
    await click('#kit-dialog [value="confirm"]');
    assert.equal(await evaluate("document.querySelector('#kit-dialog').open"), false);
    await waitFor("document.querySelector('#dialogs .doc-result').textContent === '대화 상자 닫힘: confirm'");
    assert.equal(await evaluate("document.activeElement.dataset.jk"), "dialog");
    await click('[data-jk="dialog"][aria-controls="kit-dialog"]');
    await key("Escape");
    assert.equal(await evaluate("document.querySelector('#kit-dialog').open"), false);

    await click('#table [data-jk="cycle"][data-status="todo"]');
    assert.equal(await evaluate("[...document.querySelectorAll('#table [data-jk=cycle]')].map((b) => b.dataset.status + ':' + b.textContent).join(',')"), "doing:진행 중,doing:진행 중,done:완료");
    await click('#table [data-jk="cycle"][data-status="done"]');
    assert.equal(await text("#table [data-jk=cycle]:nth-of-type(1)"), "진행 중");
    assert.equal(await text("#kit-done-count"), "0");

    await click('#lists [data-jk="append"] input');
    await key("Enter");
    assert.equal(await evaluate("document.querySelectorAll('#kit-templates li').length"), 2);
    await cdp("Input.insertText", { text: "분기 회고" });
    await key("Enter");
    assert.equal(await evaluate("[...document.querySelectorAll('#kit-templates li')].at(-1).textContent.trim()"), "분기 회고");
    assert.equal(await evaluate("document.querySelector('#lists [data-jk=append] input').value"), "");
    assert.match(await text("#kit-templates-status"), /모두 3개/);
    await click('#rules [data-jk="append"]');
    assert.equal(await evaluate("document.querySelectorAll('#kit-rules .jk-query-row').length"), 3);
    assert.equal(await evaluate("document.activeElement === document.querySelector('#kit-rules .jk-query-row:last-child select')"), true);
    await click('.jk-form-panel [type=submit]');
    assert.equal(await attr("#lay-range", "aria-invalid"), "true");
    assert.equal(await evaluate("document.getElementById('lay-range-error').hidden"), false);
    assert.equal(await evaluate("document.activeElement.id"), "lay-range");
    await evaluate("(() => { const s = document.getElementById('lay-range'); s.value = '지난 7일'; s.dispatchEvent(new Event('input', { bubbles: true })); })()");
    assert.equal(await evaluate("document.getElementById('lay-range-error').hidden"), true);
    await click('.jk-form-panel [type=submit]');
    assert.match(await text("#layout .doc-result"), /모두 채웠습니다/);

    await click("#fx-trail .jk-fx-control");
    assert.equal(await attr("#fx-trail", "data-playing"), "true");
    assert.equal(await text("#fx-trail [data-jk-fx-label]"), "정지");
    assert.equal(await text("#fx-trail [data-jk-fx-icon]"), "Ⅱ");
    // An effect stays paused until the page learns that it scrolled into view, and that notice arrives a frame or more later.
    await waitFor("getComputedStyle(document.querySelector('#fx-trail .jk-fx-trail-card'), '::before').animationPlayState === 'running'");
    await click("#fx-trail .jk-fx-control");
    assert.equal(await attr("#fx-trail", "data-playing"), "false");
    await click("#fx-stagger .jk-fx-control");
    assert.equal(await attr("#fx-stagger", "data-started"), "true");
    await waitFor("document.getElementById('fx-stagger').dataset.playing === 'false'");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#fx-stagger .jk-fx-entry-complete')).opacity"), "1");

    await waitFor("document.querySelector('#kit-prompt [data-jk-typing-text]').textContent.length > 0");
    await click('[data-jk="typing-toggle"]');
    assert.equal(await attr('[data-jk="typing-toggle"]', "aria-pressed"), "true");
    const phrases = (await attr("#kit-prompt", "data-jk-phrases")).split("|");
    assert.ok(phrases.includes(await text("#kit-prompt [data-jk-typing-text]")), "pausing shows the current phrase in full");
    const heroPrimary = "getComputedStyle(document.querySelector('#kit-service-hero')).getPropertyValue('--jk-primary').trim()";
    assert.equal(await evaluate(heroPrimary), "#0abe3a");
    await click('.doc-nav [data-doc-theme-switch] [value="graphite"]');
    assert.equal(await evaluate(heroPrimary), "#454f5e");
    await click('.doc-nav [data-doc-theme-switch] [value="indigo"]');
    assert.equal(await evaluate(heroPrimary), "#4d48a7");
    await click('.doc-nav [data-doc-theme-switch] [value=""]');
    assert.equal(await evaluate(heroPrimary), "#0abe3a");
    await click('.doc-nav [data-doc-theme-switch] [value="orange"]');
    assert.equal(await evaluate("document.documentElement.dataset.jkTheme"), "orange");
    assert.equal(await attr('.doc-nav [data-doc-theme-switch] [value="orange"]', "aria-pressed"), "true");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#layout .jk-shell-brand i')).backgroundColor"), "rgb(255, 100, 50)");
    await waitFor("getComputedStyle(document.querySelector('#doc-theme-preview .jk-check input:checked')).backgroundColor === 'rgb(255, 100, 50)'");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#doc-theme-preview .jk-badge-done')).backgroundColor"), "rgb(10, 190, 58)");
    await click('.doc-nav [data-doc-theme-switch] [value=""]');

    await click("#lp-menu-button");
    assert.equal(await evaluate("document.getElementById('lp-menu').hidden"), false);
    await key("Escape");
    assert.equal(await evaluate("document.getElementById('lp-menu').hidden"), true);
    assert.equal(await evaluate("document.activeElement.id"), "lp-menu-button");
    await click("#lp-menu-button");
    await click(".jk-lp-reveal .jk-lp-title");
    assert.equal(await evaluate("document.getElementById('lp-menu').hidden"), true);

    assert.equal(await evaluate("document.getElementById('lp-faq-a2').inert"), true);
    await click("#lp-faq-q2");
    assert.equal(await evaluate("document.getElementById('lp-faq-a2').hasAttribute('data-open') && !document.getElementById('lp-faq-a2').inert"), true);

    await click("#lp-tab-team");
    assert.equal(await attr("#lp-tab-team", "aria-selected"), "true");
    assert.equal(await text("#lp-goal-count"), "목표 2개");
    await key("ArrowRight");
    assert.equal(await evaluate("document.activeElement.id"), "lp-tab-mine");
    await click('[aria-controls="lp-posts"] [data-jk-filter-value="article"]');
    assert.equal(await text("#lp-blog-count"), "글 2개");
    assert.equal(await evaluate("document.querySelectorAll('#lp-posts li:not([hidden])').length"), 2);

    assert.equal(await evaluate("getComputedStyle(document.getElementById('lp-email-error')).display"), "none");
    assert.equal(await evaluate("getComputedStyle(document.getElementById('lay-range-error')).display"), "none");
    await click("#lp-signup-form [type=submit]");
    assert.equal(await attr("#lp-email", "aria-invalid"), "true");
    await cdp("Input.insertText", { text: "name@" });
    await click("#lp-signup-form [type=submit]");
    assert.equal(await evaluate("document.getElementById('lp-email-error').hidden"), false);
    await evaluate("document.getElementById('lp-email').value = ''");
    await click("#lp-email");
    await cdp("Input.insertText", { text: "name@company.com" });
    await click("#lp-signup-form [type=submit]");
    assert.match(await text("#lp-signup-result"), /가정한 예제/);

    await evaluate("document.querySelector('[data-jk-reveal-line]').scrollIntoView({ block: 'center' })");
    await waitFor("document.querySelector('[data-jk-reveal-line]').hasAttribute('data-lit')");

    await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
    await click("#fx-curtain .jk-fx-control");
    assert.equal(await attr("#fx-curtain", "data-playing"), "false");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#fx-curtain .jk-fx-curtain-cover')).animationName"), "none");
    await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });

    await evaluate("(() => { const host = document.createElement('div'); host.innerHTML = '<button type=\"button\" id=\"late\" data-jk=\"disclosure\" aria-expanded=\"false\" aria-controls=\"late-panel\">x</button><p id=\"late-panel\" hidden>y</p>'; document.querySelector('.doc-main').append(host); jk.init(host); jk.init(host); })()");
    await click("#late");
    assert.equal(await evaluate("document.querySelector('#late-panel').hidden"), false);

    assert.equal(await evaluate("document.documentElement.dataset.jkScheme"), "light");
    assert.equal(await attr('[data-doc-scheme] button[value="system"]', "aria-pressed"), "true");
    // A dark .jk region under a light page must not inherit light values through var()-based tokens.
    assert.deepEqual(await evaluate(`(() => {
      const region = document.createElement("div");
      region.className = "jk";
      region.dataset.jkScheme = "dark";
      document.querySelector(".doc-main").append(region);
      const read = (name) => getComputedStyle(region).getPropertyValue(name).trim();
      const values = [read("--jk-surface"), read("--jk-primary-text"), read("--jk-primary-tint")];
      region.remove();
      return values;
    })()`), ["#1b1c1f", "#64c563", "#233025"]);
    const surface = "getComputedStyle(document.querySelector('.doc-example')).backgroundColor";
    assert.equal(await evaluate(surface), "rgb(255, 255, 255)");
    await click('[data-doc-scheme] button[value="dark"]');
    assert.equal(await evaluate("document.documentElement.dataset.jkScheme"), "dark");
    assert.equal(await evaluate(surface), "rgb(27, 28, 31)");
    assert.equal(await evaluate("getComputedStyle(document.body).backgroundColor"), "rgb(15, 16, 18)");
    // The default theme keeps white primary button text in both schemes.
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.jk-btn-primary')).color"), "rgb(255, 255, 255)");
    const primaryText = "getComputedStyle(document.documentElement).getPropertyValue('--jk-primary-text').trim()";
    await click('.doc-nav [data-doc-theme-switch] [value="indigo"]');
    assert.equal(await evaluate(primaryText), "#c3bdff");
    await click('.doc-nav [data-doc-theme-switch] [value="graphite"]');
    assert.equal(await evaluate(primaryText), "#c5cfdd");
    await reload("document.readyState === 'complete' && document.querySelectorAll('.doc-code').length > 0");
    assert.equal(await evaluate(primaryText), "#c5cfdd");
    assert.equal(await attr('.doc-nav [data-doc-theme-switch] [value="graphite"]', "aria-pressed"), "true");
    await click('.doc-nav [data-doc-theme-switch] [value=""]');
    assert.equal(await evaluate("document.documentElement.dataset.jkScheme"), "dark");
    assert.equal(await attr('[data-doc-scheme] button[value="dark"]', "aria-pressed"), "true");

    // 340px adds the margin that wider Windows Korean fonts take at 390px. Both schemes share the layout checks.
    for (const scheme of ["dark", "light"]) {
      await evaluate(`localStorage.setItem("jk-doc-scheme", "${scheme}")`);
      for (const width of [390, 340]) {
        await cdp("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 2, mobile: true });
        await reload("document.readyState === 'complete' && document.querySelectorAll('.doc-code').length > 0");
        await assertScheme(scheme);
        assert.equal(await evaluate("document.documentElement.scrollWidth"), width);
        assert.deepEqual(await evaluate("[...document.querySelectorAll('.doc-main *')].filter((element) => element.getBoundingClientRect().right > innerWidth + 1 && !element.closest('.jk-table-wrap, .jk-grid-wrap, .jk-org-wrap, .jk-shell-nav ul, .jk-fx, .jk-lp-marquee, .jk-lp-app, .doc-code pre, .jk-tabs')).map((element) => element.className)"), [], `Overflow at ${width}px in ${scheme}`);
      }
    }

    for (const { file } of agentPages) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await cdp("Page.navigate", { url: pageUrl.replace("index.html", `${file}.html`) });
      await waitFor("document.readyState === 'complete' && window.jk && document.querySelectorAll('.doc-code').length === document.querySelectorAll('.doc-section').length");
      assert.equal(await evaluate("document.querySelectorAll('.doc-nav ol a').length"), await evaluate("document.querySelectorAll('.doc-section').length"));
      await waitFor("[...document.querySelectorAll('[data-agent-demo] .doc-stack')].every((stack) => stack.childElementCount > 0)");
      assert.equal(await evaluate("document.querySelector('.doc-groups [aria-current=page]').parentElement.querySelectorAll('ol a').length"), await evaluate("document.querySelectorAll('.doc-section').length"));
      await seesStorage("document.readyState === 'complete' && window.jk && [...document.querySelectorAll('[data-agent-demo] .doc-stack')].every((stack) => stack.childElementCount > 0)");
      if (file === "agent") {
        assert.match(await text("#run-approval .doc-code code"), /from "@\/components\/ui\/run-approval"/);
        const zoom = "getComputedStyle(document.querySelector('#run-approval .doc-stack')).zoom";
        assert.equal(await evaluate(zoom), "1");
        await click('[data-doc-size-switch] button[value="l"]');
        assert.equal(await evaluate(zoom), "1.28");
        await reload("document.readyState === 'complete' && !!document.querySelector('#run-approval .ui-apc__btn--primary')");
        assert.equal(await evaluate(zoom), "1.28");
        assert.equal(await attr('[data-doc-size-switch] button[value="l"]', "aria-pressed"), "true");
        await click('[data-doc-size-switch] button[value="s"]');
        await click("#run-approval .ui-apc__btn--primary");
        await waitFor("document.querySelector('#run-approval').textContent.includes('승인함')");
        await click('[data-doc-theme-switch] [value="indigo"]');
        await waitFor("getComputedStyle(document.querySelector('#run-approval .ui-apc__btn--primary')).backgroundColor === 'rgb(77, 72, 167)'");
      }
      for (const scheme of ["dark", "light"]) {
        await evaluate(`localStorage.setItem("jk-doc-scheme", "${scheme}")`);
        await cdp("Emulation.setDeviceMetricsOverride", { width: 340, height: 844, deviceScaleFactor: 2, mobile: true });
        await reload("document.readyState === 'complete' && document.querySelectorAll('.doc-code').length > 0 && [...document.querySelectorAll('[data-agent-demo] .doc-stack')].every((stack) => stack.childElementCount > 0)");
        await assertScheme(scheme);
        assert.equal(await evaluate("document.documentElement.scrollWidth"), 340, `${file}.html overflow in ${scheme}`);
      }
    }

    // Scrolling past the end of a group adds the next one, up to the last, and the sidebar follows.
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp("Page.navigate", { url: pageUrl.replace("index.html", `${agentPages.at(-3).file}.html`) });
    await waitFor("document.readyState === 'complete' && document.querySelectorAll('.doc-code').length > 0");
    for (const page of agentPages.slice(-2)) {
      const added = `document.querySelector('[data-agent-demo="${page.items.at(-1).name}"]')`;
      assert.equal(await evaluate(`${added} === null`), true);
      await evaluate("scrollTo(0, document.documentElement.scrollHeight)");
      await waitFor(`${added}?.querySelector('.doc-stack').childElementCount > 0 && ${added}.querySelector('.doc-code') !== null`);
      await evaluate(`document.getElementById("${page.items[0].name}").scrollIntoView()`);
      await waitFor(`document.querySelector('.doc-groups [aria-current=page]').getAttribute('href') === '${page.file}.html' && document.querySelectorAll('.doc-groups ol:not([hidden]) a').length === ${page.items.length}`);
    }
    await click(`.doc-groups a[href="${agentPages.at(-3).file}.html"]`);
    await waitFor("scrollY < 100 && document.querySelectorAll('[data-doc-group]').length === 2");

    // The sidebar search covers the kit page and every agent page from either side.
    const find = (value) => evaluate(`(() => { const input = document.querySelector('.doc-search input'); input.value = ${JSON.stringify(value)}; input.dispatchEvent(new InputEvent('input', { bubbles: true })); return [...document.querySelectorAll('.doc-results a')].map((link) => link.getAttribute('href')); })()`);
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp("Page.navigate", { url: pageUrl });
    await waitFor("document.readyState === 'complete' && document.querySelectorAll('.doc-code').length > 0 && location.pathname.endsWith('index.html')");
    assert.equal((await find("run approval"))[0], "agent.html#run-approval");
    assert.equal((await find("버튼"))[0], "index.html#buttons");
    assert.deepEqual(await find("없는컴포넌트"), []);
    assert.equal(await text(".doc-results p"), "맞는 컴포넌트가 없습니다.");
    await find("confidence trail");
    await click(".doc-search input");
    await key("Enter");
    await waitFor("location.pathname.endsWith('agent-trace.html') && location.hash === '#confidence-trail'");
    await waitFor("document.readyState === 'complete' && Math.abs(document.querySelector('#confidence-trail').getBoundingClientRect().top) < 40");

    assert.deepEqual(exceptions, []);
  } finally {
    for (const call of pending.values()) clearTimeout(call.timer);
    await browser.stop(socket);
  }
});
