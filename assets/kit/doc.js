"use strict";
(() => {
  // Snippets are read from the live demo before kit.js runs, so they show the initial markup.
  const dedent = (text) => {
    const lines = text.replace(/^\n+|\s+$/g, "").split("\n");
    const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.match(/^ */)[0].length));
    return lines.map((line) => line.slice(indent)).join("\n");
  };
  // Pages served over plain http have no navigator.clipboard.
  const copyText = async (text) => {
    if (navigator.clipboard) return navigator.clipboard.writeText(text);
    const back = document.activeElement;
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position:fixed;opacity:0";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    back?.focus({ preventScroll: true });
    if (!copied) throw new Error("copy failed");
  };
  // One named group per color; text no group matches stays plain.
  const HTML_TOKENS = /(?<comment><!--[\s\S]*?-->)|(?<tag><\/?[A-Za-z][\w-]*|\/?>)|(?<string>(?<==)"[^"]*")|(?<attr>[\w:-]+(?=="))/g;
  const TSX_TOKENS = new RegExp([
    String.raw`(?<comment>\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*)`,
    String.raw`(?<string>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\`(?:\\[\s\S]|\$\{(?:[^{}]|\{[^{}]*\})*\}|[^\`\\])*\`)`,
    String.raw`(?<tag>(?<![\w)\]])<\/?[A-Za-z][\w.]*|<\/?>|\/>)`,
    String.raw`(?<keyword>(?<![\w.$-])(?:import|from|export|default|const|let|function|return|if|else|for|of|in|while|switch|case|break|continue|new|typeof|instanceof|type|interface|extends|as|async|await|try|catch|finally|throw|void|null|undefined|true|false)(?![\w$-]|\s*[:=](?![=>])))`,
    String.raw`(?<attr>(?<![\w.$-])[A-Za-z][\w-]*(?==["{]))`,
    String.raw`(?<number>(?<![\w.$#-])\d[\d_]*(?:\.\d+)?(?![\w$]))`,
    String.raw`(?<call>(?<![\w$])[A-Za-z_$][\w$]*(?=\())`,
  ].join("|"), "g");
  const highlight = (element) => {
    const code = element.textContent;
    const parts = [];
    let end = 0;
    for (const match of code.matchAll(code.startsWith("<") ? HTML_TOKENS : TSX_TOKENS)) {
      const span = document.createElement("span");
      span.className = `doc-tok-${Object.keys(match.groups).find((name) => match.groups[name] !== undefined)}`;
      span.textContent = match[0];
      parts.push(code.slice(end, match.index), span);
      end = match.index + match[0].length;
    }
    element.replaceChildren(...parts, code.slice(end));
  };
  let codes = 0;
  const addCode = (example) => {
    const demo = example.querySelector(".doc-demo");
    const code = example.dataset.docSource ?? dedent(demo.innerHTML).replace(/ data-doc-[a-z-]+="[^"]*"/g, "");
    const block = document.createElement("div");
    block.className = "doc-code";
    block.innerHTML = `<details><summary>코드 보기</summary><pre><code id="doc-code-${codes++}"></code></pre></details><button type="button" class="jk-btn doc-copy">복사</button>`;
    block.querySelector("code").textContent = code;
    block.querySelector("details").addEventListener("toggle", () => highlight(block.querySelector("code")), { once: true });
    block.querySelector(".doc-copy").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      try {
        await copyText(code);
        button.textContent = "복사됨";
      } catch {
        button.textContent = "복사 실패";
      }
      setTimeout(() => { button.textContent = "복사"; }, 1600);
    });
    example.append(block);
  };
  document.querySelectorAll(".doc-example:not([data-doc-nocode])").forEach(addCode);

  // Foundation boards print the live token values so the table cannot drift from kit.css.
  const luminance = (hex) => {
    const digits = hex.length === 3 ? [...hex].map((d) => d + d) : hex.match(/../g);
    const [r, g, b] = digits.map((d) => parseInt(d, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // Black or white, whichever has the higher WCAG contrast. Mid-tone theme colors reach 4.5:1 only with pure black.
  const isLight = (value) => {
    const hex = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!hex) return true;
    const bg = luminance(hex[1]);
    return (bg + 0.05) / 0.05 >= 1.05 / (bg + 0.05);
  };
  const printTokens = () => document.querySelectorAll("[data-token]").forEach((element) => {
    const token = element.dataset.token;
    const value = getComputedStyle(element).getPropertyValue(token).trim();
    const label = element.querySelector("code") || element;
    if (element.matches(".doc-theme span")) {
      element.style.setProperty("--c", `var(${token})`);
      element.style.color = isLight(value) ? "#000" : "#fff";
      element.textContent = value;
      return;
    }
    element.style.setProperty(element.matches(".doc-sw") ? "--c" : "--v", `var(${token})`);
    label.textContent = value;
  });

  // Docs-only scheme switch. The inline <head> script applies the saved choice before the first paint.
  const schemeGroup = document.querySelector("[data-doc-scheme]");
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const savedScheme = () => {
    try { return localStorage.getItem("jk-doc-scheme") || "system"; } catch { return "system"; }
  };
  const applyScheme = (choice) => {
    const dark = choice === "dark" || (choice === "system" && systemDark.matches);
    document.documentElement.dataset.jkScheme = dark ? "dark" : "light";
    schemeGroup.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.value === choice)));
    printTokens();
  };
  schemeGroup.addEventListener("click", (event) => {
    const button = event.target.closest("button[value]");
    if (!button) return;
    try { localStorage.setItem("jk-doc-scheme", button.value); } catch { /* Private windows can block storage; the choice still applies to this visit. */ }
    applyScheme(button.value);
  });
  systemDark.addEventListener("change", () => { if (savedScheme() === "system") applyScheme("system"); });
  applyScheme(savedScheme());

  // Agent pages only: scales the demos; the copied code keeps the small size.
  const sizeGroup = document.querySelector("[data-doc-size-switch]");
  if (sizeGroup) {
    const root = document.documentElement;
    const markSize = () => sizeGroup.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.value === root.dataset.docSize)));
    sizeGroup.addEventListener("click", (event) => {
      const button = event.target.closest("button[value]");
      if (!button) return;
      const reading = [...document.querySelectorAll(".doc-section")].find((section) => section.getBoundingClientRect().bottom > 120);
      const top = reading?.getBoundingClientRect().top;
      root.dataset.docSize = button.value;
      if (reading) scrollBy(0, reading.getBoundingClientRect().top - top);
      try { localStorage.setItem("jk-doc-size", button.value); } catch { /* Private windows can block storage; the choice still applies to this visit. */ }
      markSize();
    });
    markSize();
  }

  const links = [...document.querySelectorAll(".doc-nav ol a")];
  const sections = links.map((link) => document.querySelector(link.hash));
  const nav = document.querySelector(".doc-nav > :is(ol, ul)");
  // Scrolls only the lists; scrollIntoView would also move the page.
  const reveal = (link) => {
    const box = nav.getBoundingClientRect();
    const row = link.getBoundingClientRect();
    if (row.top < box.top) nav.scrollTop += row.top - box.top - 16;
    else if (row.bottom > box.bottom) nav.scrollTop += row.bottom - box.bottom + 16;
    const strip = link.parentElement.closest("ol");
    if (!strip) return;
    const side = strip.getBoundingClientRect();
    if (row.left < side.left) strip.scrollLeft += row.left - side.left - 16;
    else if (row.right > side.right) strip.scrollLeft += row.right - side.right + 16;
  };
  const revealGroup = (group) => {
    reveal(group.lastElementChild);
    reveal(group.firstElementChild);
  };
  const group = document.querySelector(".doc-groups [aria-current=page]")?.parentElement;
  if (group) revealGroup(group);
  let enterGroup = () => {};
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      enterGroup(entry.target);
      links.forEach((link, index) => {
        link.setAttribute("aria-current", String(sections[index] === entry.target));
        if (sections[index] === entry.target) reveal(link);
      });
    });
  }, { rootMargin: "0px 0px -70% 0px" });
  sections.forEach((section) => observer.observe(section));

  // Agent pages: near the end of a group the next group is added below, so scrolling never stops between groups.
  if (group) {
    const fileOf = (link) => link.pathname.split("/").pop().replace(/\.html$/, "");
    const loaded = [{ file: fileOf(group.firstElementChild), item: group, title: document.title, start: document.querySelector(".doc-intro"), sections: [...sections] }];
    let current = loaded[0];
    let loading = false;
    const setUrl = (page, hash = "") => {
      // A page opened from file:// cannot change its address; the scroll position still works.
      try { history.replaceState(history.state, "", `${page.file}.html${hash}`); } catch { /* Keep the first group's address. */ }
    };
    enterGroup = (section) => {
      const page = loaded.find((entry) => entry.sections.includes(section));
      setUrl(page, section === loaded[0].sections[0] ? "" : `#${section.id}`);
      if (page === current) return;
      current.item.firstElementChild.removeAttribute("aria-current");
      current.item.querySelector("ol").hidden = true;
      current = page;
      page.item.firstElementChild.setAttribute("aria-current", "page");
      page.item.querySelector("ol").hidden = false;
      document.title = page.title;
      revealGroup(page.item);
    };
    document.addEventListener("doc:added", ({ detail }) => {
      const item = loaded.at(-1).item.nextElementSibling;
      const start = document.querySelector(`[data-doc-group="${detail.file}"]`);
      const page = { file: detail.file, item, title: `jstyle kit · ${detail.title}`, start, sections: [] };
      const list = document.createElement("ol");
      list.hidden = true;
      for (let section = start.nextElementSibling; section; section = section.nextElementSibling) {
        const row = document.createElement("li");
        const link = document.createElement("a");
        link.href = `${detail.file}.html#${section.id}`;
        link.textContent = section.querySelector("h2").textContent;
        row.append(link);
        list.append(row);
        links.push(link);
        sections.push(section);
        page.sections.push(section);
        addCode(section.querySelector(".doc-example"));
      }
      item.append(list);
      loaded.push(page);
      loading = false;
      page.sections.forEach((section) => observer.observe(section));
    });
    addEventListener("scroll", () => {
      const next = loaded.at(-1).item.nextElementSibling;
      if (loading || !next || document.documentElement.scrollHeight - innerHeight - scrollY > 1500) return;
      loading = true;
      const script = document.createElement("script");
      script.src = `${fileOf(next.firstElementChild)}.js`;
      script.addEventListener("error", () => { script.remove(); loading = false; });
      document.head.append(script);
    }, { passive: true });
    // A link to a group that is already on the page scrolls there instead of loading it again.
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (!link || link.closest(".doc-demo") || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const place = link.hash && document.getElementById(link.hash.slice(1));
      const page = loaded.find((entry) => (link.hash ? entry.sections.includes(place) : entry.file === fileOf(link)));
      if (!page) return;
      event.preventDefault();
      (place || page.start).scrollIntoView();
      enterGroup(page.sections[0]);
      setUrl(page, link.hash);
    });
  }

  // The agent demos render after the browser has scrolled to the hash and push the section down.
  const target = document.getElementById(location.hash.slice(1));
  if (target) {
    const settle = new ResizeObserver(() => target.scrollIntoView());
    settle.observe(document.querySelector(".doc-main"));
    const stop = () => settle.disconnect();
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(type, stop, { once: true, passive: true });
    setTimeout(stop, 1500);
  }

  const sidebar = document.querySelector(".doc-nav");
  const input = sidebar.querySelector(".doc-search input");
  const results = sidebar.querySelector(".doc-results");
  const list = results.querySelector("ul");
  const compact = (text) => text.toLowerCase().replace(/[\s·,-]/g, "");
  const index = window.jstyleSearch.map((entry) => ({ ...entry, name: compact(entry.title + entry.note), all: compact(entry.title + entry.note + entry.words) }));
  const search = (event) => {
    const terms = input.value.split(/\s+/).map(compact).filter(Boolean);
    const found = index.filter((entry) => terms.every((term) => entry.all.includes(term)));
    // While a Korean syllable is being composed it can match nothing for a moment; keep the last results.
    if (terms.length && !found.length && event?.isComposing) return;
    const rank = (entry) => (compact(entry.title).startsWith(terms[0]) ? 0 : terms.every((term) => entry.name.includes(term)) ? 1 : 2);
    found.sort((a, b) => rank(a) - rank(b));
    sidebar.classList.toggle("is-searching", terms.length > 0);
    results.hidden = !terms.length;
    results.querySelector("p").textContent = found.length ? `${found.length}개 찾음` : "맞는 컴포넌트가 없습니다.";
    list.replaceChildren(...(terms.length ? found : []).map((entry) => {
      const link = document.createElement("a");
      const note = document.createElement("small");
      link.href = entry.href;
      note.textContent = entry.note;
      link.append(entry.title, note);
      const item = document.createElement("li");
      item.append(link);
      return item;
    }));
    results.scrollTop = 0;
  };
  const clear = () => { input.value = ""; search(); };
  input.addEventListener("input", search);
  input.addEventListener("compositionend", search);
  list.addEventListener("click", (event) => {
    if (event.target.closest("a") && !event.metaKey && !event.ctrlKey && !event.shiftKey) setTimeout(clear);
  });
  sidebar.querySelector(".doc-search").addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    const items = [...list.querySelectorAll("a")];
    const at = items.indexOf(document.activeElement);
    if (event.key === "Escape" && input.value) {
      clear();
      input.focus();
    } else if (event.key === "Enter" && event.target === input && items.length) items[0].click();
    else if (event.key === "ArrowDown" && items.length) items[Math.min(at + 1, items.length - 1)].focus();
    else if (event.key === "ArrowUp" && at >= 0) (items[at - 1] ?? input).focus();
    else return;
    event.preventDefault();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.target.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    input.focus();
  });

  const themeButtons = [...document.querySelectorAll("[data-doc-theme-switch] button")];
  const markTheme = (theme) => themeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.value === theme)));
  markTheme(document.documentElement.dataset.jkTheme ?? "");

  document.addEventListener("jk:change", (event) => {
    if (event.target.hasAttribute("data-doc-theme-switch")) {
      const theme = event.target.querySelector("[aria-pressed=true]")?.value;
      if (theme === undefined) return;
      if (theme) document.documentElement.dataset.jkTheme = theme;
      else delete document.documentElement.dataset.jkTheme;
      try { localStorage.setItem("jk-doc-theme", theme); } catch { /* Private windows can block storage; the choice still applies to this visit. */ }
      markTheme(theme);
      printTokens();
      return;
    }
    const output = event.target.closest(".doc-example")?.querySelector("[data-doc-result]");
    if (!output) return;
    const { detail } = event;
    if (event.target.dataset.jk === "pressed") output.textContent = `켜진 항목: ${detail.values.join(", ") || "없음"}`;
    else if (event.target.dataset.jk === "listbox") output.textContent = `선택: ${detail.value}`;
    else if (event.target.dataset.jkCheckall) output.textContent = `${detail.checked}개 선택됨`;
    else if (event.target.tagName === "DIALOG") output.textContent = `대화 상자 닫힘: ${detail.value || "바깥 영역"}`;
    else if (event.target.dataset.jk === "validate") output.textContent = detail.valid ? "필수 항목을 모두 채웠습니다. 실제 화면에서는 여기서 보냅니다." : `빈 필수 항목 ${detail.invalid}개로 보내지 않았습니다.`;
    else if (event.target.dataset.jk === "cycle") {
      const table = event.target.closest("table");
      document.getElementById("kit-done-count").textContent = String(table.querySelectorAll('[data-status="done"]').length);
      output.textContent = `상태를 ${detail.label}(으)로 바꿨습니다.`;
    }
  });
})();
