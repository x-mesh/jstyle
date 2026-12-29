(() => {
  "use strict";
  // Element picker for jstyle explorer candidates. It runs inside a sandboxed
  // preview frame and stays idle until the explorer turns it on. Element
  // lookup and the summary format follow frame-mesh (src/core/engine.js
  // chatSelection, src/core/handoff.js elementPath) so an agent reads the same
  // shape from both tools.
  if (window.parent === window) return;
  const UNIT_TAGS = new Set(["li", "button", "img", "a", "input", "select", "textarea", "table", "tr", "td", "th", "figure", "video", "audio", "canvas", "svg", "iframe", "header", "footer", "nav", "main", "section", "article", "aside", "form", "fieldset", "details", "summary", "dialog", "ul", "ol", "dl", "blockquote", "pre", "hr"]);
  const REPLACED_TAGS = new Set(["img", "input", "button", "select", "textarea", "video", "audio", "canvas", "svg", "iframe", "object", "embed", "picture"]);
  const STYLE_KEYS = ["display", "width", "height", "padding-top", "padding-right", "padding-bottom", "padding-left", "margin-top", "margin-bottom", "gap", "font-size", "font-weight", "line-height", "color", "background-color", "border-radius"];
  const TEXT_LEN = 400;
  const CHILDREN_MAX = 10;
  const MASK_MIN_SIZE = 24;
  const MASK_COVER_RATIO = 0.8;
  const UI = "data-jstyle-ui";
  // One color for every mark: a thin line while hovering, a thick one when selected, a numbered badge when saved.
  const ACCENT = "#7c3aed";
  const SWALLOWED = ["mousedown", "mouseup", "auxclick", "submit", "touchstart", "touchend", "dragstart"];
  // Direct edits: the explorer owns the list and sends it whole; this frame only shows it, so a
  // preview that was removed and built again comes back with the same edits.
  const EDIT_PROPS = ["color", "background-color", "font-size", "font-weight", "padding-top", "padding-right", "padding-bottom", "padding-left", "row-gap", "column-gap", "border-radius", "display", "translate"];
  const EDIT_TEXT_MAX = 2000;
  const COLORS_MAX = 12;
  const RULES_MAX = 20000;
  let on = false;
  let hover = null;
  let selected = null;
  let editItems = [];
  let restores = [];
  // From the deepest element at the last click up to body, for the inner and outer steps.
  let chain = [];
  let drag = null;
  // The click that ends a drag must not pick again.
  let dragged = false;
  let marks = [];
  let peek = null;
  let lastPeek = [null, 0];
  let lastMarks = [];
  // The explorer shows this frame scaled down; outlines and labels grow by 1/scale so they stay readable.
  let scale = 1;
  const px = (value) => `${value / scale}px`;

  const live = document.currentScript?.hasAttribute("data-jstyle-live");
  let parentOrigin = "*";
  const post = (message) => window.parent.postMessage({ jstyle: "pick", ...message }, parentOrigin);
  // Same limits as jstyle serve, so one long id or a deep tree does not get the whole send refused.
  const clip = (text, limit) => (text.length > limit ? `${text.slice(0, limit - 1)}…` : text);
  const clipPath = (text) => (text.length > 2000 ? `… ${text.slice(text.length - 1997)}` : text);

  function describe(el) {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : "";
    const classes = Array.from(el.classList).slice(0, 2).map((name) => `.${name}`).join("");
    return clip(`${tag}${id}${classes}`, 300);
  }

  function elementPath(el) {
    const parts = [];
    for (let cur = el; cur && cur.tagName && cur.tagName.toLowerCase() !== "html"; cur = cur.parentElement) {
      const tag = cur.tagName.toLowerCase();
      if (cur.id) {
        parts.unshift(`${tag}#${cur.id}`);
        break;
      }
      const parent = cur.parentElement;
      const same = parent ? Array.from(parent.children).filter((child) => child.tagName === cur.tagName) : [cur];
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(cur) + 1})` : tag);
    }
    return parts.join(" > ");
  }

  function hasVisibleBox(el) {
    const cs = getComputedStyle(el);
    const bg = cs.backgroundColor;
    const alpha = bg.startsWith("rgba") ? parseFloat(bg.slice(bg.lastIndexOf(",") + 1)) : 1;
    if (bg !== "transparent" && alpha > 0) return true;
    if (cs.backgroundImage !== "none" || cs.boxShadow !== "none") return true;
    return ["borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth"].some((key) => parseFloat(cs[key]) > 0);
  }

  const isUnit = (el) => el === document.body || UNIT_TAGS.has(el.tagName.toLowerCase()) || hasVisibleBox(el);

  // An empty absolute box that covers its parent, such as a link overlay, is passed through.
  function isMaskLike(el) {
    if (el === document.body || REPLACED_TAGS.has(el.tagName.toLowerCase())) return false;
    if (el.children.length || el.textContent.trim()) return false;
    const cs = getComputedStyle(el);
    if (cs.position !== "absolute" && cs.position !== "fixed") return false;
    const r = el.getBoundingClientRect();
    if (r.width < MASK_MIN_SIZE || r.height < MASK_MIN_SIZE) return false;
    const ref = el.offsetParent || el.parentElement;
    if (!ref) return false;
    const rr = ref.getBoundingClientRect();
    return r.width >= rr.width * MASK_COVER_RATIO && r.height >= rr.height * MASK_COVER_RATIO;
  }

  function hitAt(x, y) {
    return document.elementsFromPoint(x, y).find((node) => node.nodeType === 1 && document.body.contains(node) && !node.closest(`[${UI}]`) && !isMaskLike(node));
  }

  function unitAt(x, y) {
    const hit = hitAt(x, y);
    for (let cur = hit; cur; cur = cur.parentElement) if (isUnit(cur)) return cur;
    return hit ?? null;
  }

  function childOutline(el) {
    const kids = [...el.children].filter((child) => !child.hasAttribute(UI) && child.tagName !== "SCRIPT" && child.tagName !== "STYLE");
    if (!kids.length) return undefined;
    const lines = kids.slice(0, CHILDREN_MAX).map((child) => {
      if (!child.checkVisibility()) return clip(`${describe(child)} (hidden)`, 300);
      const r = child.getBoundingClientRect();
      return clip(`${describe(child)} ${Math.round(r.width)}x${Math.round(r.height)} ${getComputedStyle(child).display}`, 300);
    });
    if (kids.length > CHILDREN_MAX) lines.push(`+${kids.length - CHILDREN_MAX}`);
    return lines;
  }

  function summary(el) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      label: describe(el),
      path: clipPath(elementPath(el)),
      size: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: (el.innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, TEXT_LEN) || undefined,
      parent: el.parentElement && el.parentElement !== document.documentElement ? { label: describe(el.parentElement), path: clipPath(elementPath(el.parentElement)) } : null,
      styles: Object.fromEntries(STYLE_KEYS.map((key) => [key, cs.getPropertyValue(key)])),
      children: childOutline(el),
    };
  }

  function tag(text, color) {
    const node = document.createElement("span");
    node.textContent = text;
    node.style.cssText = /^\d+$/.test(text)
      ? `position:absolute;left:${px(-9)};top:${px(-9)};min-width:${px(18)};padding:0 ${px(5)};box-sizing:border-box;border-radius:${px(9)};background:${color};color:#fff;font:700 ${px(11)}/${px(18)} system-ui,sans-serif;text-align:center`
      : `position:absolute;left:${px(-2)};top:${px(-20)};padding:${px(1)} ${px(6)};border-radius:${px(3)};background:${color};color:#fff;font:600 ${px(11)}/${px(16)} ui-monospace,Menlo,Consolas,monospace;white-space:nowrap`;
    return node;
  }

  function box(color, label, fill = true, line = 2) {
    const node = document.createElement("div");
    node.setAttribute(UI, "");
    node.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;border:${px(line)} solid ${color};border-radius:${px(2)};background:${fill ? `${color}14` : "none"}`;
    if (label) node.append(tag(label, color));
    document.documentElement.append(node);
    return node;
  }

  function place(node, el) {
    const r = el.getBoundingClientRect();
    Object.assign(node.style, { display: r.width || r.height ? "block" : "none", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  }

  function find(path) {
    try {
      return document.querySelector(path);
    } catch {
      return null;
    }
  }

  function drawMarks(items) {
    marks.forEach((mark) => mark.node.remove());
    marks = [];
    for (const item of items) {
      const el = find(item.path);
      if (el) marks.push({ el, node: box(ACCENT, String(item.n), false, 1) });
    }
    marks.forEach((mark) => place(mark.node, mark.el));
  }

  // The element a row of the review panel points at: its saved mark, drawn heavier.
  function setPeek(path, n) {
    peek?.node.remove();
    peek = null;
    lastPeek = [path, n];
    const el = typeof path === "string" ? find(path) : null;
    if (!el) return;
    peek = { el, node: box(ACCENT, n > 0 ? String(n) : "", true, 2) };
    place(peek.node, peek.el);
  }

  function setSelected(path) {
    selected?.node.remove();
    const el = typeof path === "string" ? find(path) : null;
    selected = el ? { el, node: box(ACCENT, describe(el), false) } : null;
    if (selected) place(selected.node, el);
  }

  // "Same" elements share the tag and every class; without a class, the parent has to match too.
  function alike(el) {
    const same = (a, b) => a.tagName === b.tagName && a.getAttribute("class") === b.getAttribute("class");
    return [...document.body.getElementsByTagName(el.tagName)].filter((node) => same(node, el)
      && (el.classList.length > 0 || (node.parentElement && el.parentElement && same(node.parentElement, el.parentElement))));
  }

  const isTextLeaf = (el) => el !== document.body && !el.children.length && el.textContent.trim().length > 0
    && (!REPLACED_TAGS.has(el.tagName.toLowerCase()) || el.tagName === "BUTTON");

  function clearEdits() {
    while (restores.length) restores.pop()();
  }

  function holdStyle(node, prop, value) {
    const old = [node.style.getPropertyValue(prop), node.style.getPropertyPriority(prop)];
    restores.push(() => (old[0] ? node.style.setProperty(prop, ...old) : node.style.removeProperty(prop)));
    node.style.setProperty(prop, value, "important");
  }

  // translate has no effect on an inline box, and a transition would make the element trail the pointer.
  function readyToMove(node, keepDisplay) {
    holdStyle(node, "transition", "none");
    if (!keepDisplay && getComputedStyle(node).display === "inline") holdStyle(node, "display", "inline-block");
  }

  function applyEdits() {
    clearEdits();
    // Every target is found before the first change, so one edit cannot move another one's element.
    const work = editItems.map((item) => {
      const el = find(item.path);
      return { item, el, all: el && item.scope === "same" ? alike(el) : [el] };
    });
    for (const { item, el, all } of work) {
      if (!el) continue;
      for (const { prop, after } of item.edits) {
        if (prop === "text") {
          if (!isTextLeaf(el)) continue;
          const nodes = [...el.childNodes];
          restores.push(() => el.replaceChildren(...nodes));
          el.textContent = after;
        } else if (EDIT_PROPS.includes(prop)) {
          for (const node of all) {
            const value = node.style.getPropertyValue(prop);
            const priority = node.style.getPropertyPriority(prop);
            restores.push(() => (value ? node.style.setProperty(prop, value, priority) : node.style.removeProperty(prop)));
            if (prop === "translate") readyToMove(node, item.edits.some((edit) => edit.prop === "display"));
            node.style.setProperty(prop, after, "important");
          }
        }
      }
    }
  }

  // Custom property names are read once per set of stylesheets and within a rule budget, so a large design system does not stall every pick.
  let customNames = { sheets: -1, names: [] };
  function readCustomNames() {
    if (customNames.sheets === document.styleSheets.length) return customNames.names;
    const names = new Set();
    let budget = RULES_MAX;
    const walk = (list) => {
      for (const rule of list) {
        if (--budget < 0) return;
        if (rule.style) for (const name of rule.style) if (name.startsWith("--")) names.add(name);
        if (rule.cssRules) walk(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch {
        // A stylesheet from another origin cannot be read; the used colors below still cover it.
      }
    }
    customNames = { sheets: document.styleSheets.length, names: [...names] };
    return customNames.names;
  }

  // The draft's own colors: custom properties first, then the colors its elements use most.
  function pageColors() {
    const names = readCustomNames();
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement("i");
    probe.setAttribute(UI, "");
    document.documentElement.append(probe);
    const found = new Map();
    for (const name of names) {
      const raw = root.getPropertyValue(name).trim();
      if (!raw || !CSS.supports("color", raw)) continue;
      probe.style.color = raw;
      const css = getComputedStyle(probe).color;
      if (!found.has(css)) found.set(css, { value: `var(${name})`, css });
      if (found.size >= COLORS_MAX) break;
    }
    probe.remove();
    if (found.size < COLORS_MAX) {
      const used = new Map();
      for (const node of [...document.body.querySelectorAll("*")].slice(0, 2000)) {
        const cs = getComputedStyle(node);
        for (const css of [cs.color, cs.backgroundColor]) if (css !== "rgba(0, 0, 0, 0)") used.set(css, (used.get(css) ?? 0) + 1);
      }
      for (const [css] of [...used].sort((a, b) => b[1] - a[1])) {
        if (found.size >= COLORS_MAX) break;
        if (!found.has(css)) found.set(css, { value: css, css });
      }
    }
    return [...found.values()].filter(({ value, css }) => value.length <= 200 && css.length <= 200);
  }

  // The edit that already covers this element, directly or through "all like it".
  const ownerOf = (el, path) => editItems.findLast((item) => item.path === path) ?? editItems.findLast((item) => {
    const first = item.scope === "same" && find(item.path);
    return first && alike(first).includes(el);
  });

  // The translate of an element in px; a percentage counts against its own size.
  function offsetOf(el) {
    const value = getComputedStyle(el).translate;
    if (!value || value === "none") return [0, 0];
    const parts = value.match(/calc\([^)]*\)|\S+/g) ?? [];
    return [el.offsetWidth ?? 0, el.offsetHeight ?? 0].map((size, i) => [...(parts[i] ?? "").matchAll(/([+-]?)\s*([\d.]+)(px|%)/g)]
      .reduce((sum, [, sign, n, unit]) => sum + (sign === "-" ? -1 : 1) * n * (unit === "%" ? size / 100 : 1), 0));
  }

  function editInfo(el) {
    const path = elementPath(el);
    if (el === document.body || path.length > 2000) return undefined;
    const owner = ownerOf(el, path);
    // "before" is the draft's own value, so the edits step aside while it is read. A running
    // transition would still report the edited value.
    clearEdits();
    const transition = [el.style.getPropertyValue("transition"), el.style.getPropertyPriority("transition")];
    el.style.setProperty("transition", "none", "important");
    const cs = getComputedStyle(el);
    const info = {
      values: Object.fromEntries(EDIT_PROPS.map((prop) => [prop, cs.getPropertyValue(prop)])),
      offset: offsetOf(el),
      text: isTextLeaf(el) && el.textContent.length <= EDIT_TEXT_MAX ? el.textContent.replace(/\s+/g, " ").trim() : undefined,
      gap: /flex|grid/.test(cs.display),
      media: REPLACED_TAGS.has(el.tagName.toLowerCase()) && !["BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(el.tagName),
      same: alike(el).length,
      colors: pageColors(),
      edited: owner?.path,
      inner: chain.indexOf(el) > 0,
      outer: Boolean(el.parentElement) && el.parentElement !== document.body,
    };
    if (transition[0]) el.style.setProperty("transition", ...transition);
    else el.style.removeProperty("transition");
    applyEdits();
    return info;
  }

  function pick(el, moved) {
    // The explorer keeps comment mode on and anchors its note bubble to this box.
    const r = el.getBoundingClientRect();
    post({ type: "picked", element: summary(el), rect: { x: r.left, y: r.top, w: r.width, h: r.height }, edit: editInfo(el), moved });
  }

  function chainFrom(x, y) {
    chain = [];
    for (let cur = hitAt(x, y); cur && cur !== document.body; cur = cur.parentElement) chain.push(cur);
  }

  const edges = (r) => ({ x: [r.left, (r.left + r.right) / 2, r.right], y: [r.top, (r.top + r.bottom) / 2, r.bottom] });

  // A press inside the selected element moves that one, so an inner or outer element can be moved too.
  function pressDrag(event) {
    // Another finger or pen leaves the drag in progress alone.
    if (!event.isPrimary) return;
    // A release that never arrived leaves a drag open; the next press closes it.
    endDrag(false);
    drag = null;
    dragged = false;
    if (event.button !== 0) return;
    const hit = hitAt(event.clientX, event.clientY);
    const el = selected && hit && selected.el.contains(hit) ? selected.el : unitAt(event.clientX, event.clientY);
    if (!el || el === document.body || el === document.documentElement) return;
    drag = { el, id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function startDrag() {
    const { el } = drag;
    const path = elementPath(el);
    const owner = ownerOf(el, path);
    const first = owner?.scope === "same" ? find(owner.path) : null;
    drag.all = first ? alike(first) : [el];
    drag.item = owner ?? { path, edits: [] };
    drag.base = offsetOf(el);
    drag.rect = el.getBoundingClientRect();
    const near = [...(el.parentElement?.children ?? [])].filter((node) => !drag.all.includes(node) && !node.hasAttribute(UI)).map((node) => node.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (el.parentElement) near.push(el.parentElement.getBoundingClientRect());
    drag.lines = [drag.rect, ...near].map((r) => ({ r, at: edges(r) }));
    drag.guides = ["x", "y"].map(() => {
      const node = document.createElement("div");
      node.setAttribute(UI, "");
      node.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;display:none";
      node.style.background = ACCENT;
      document.documentElement.append(node);
      return node;
    });
    drag.all.forEach((node) => readyToMove(node, false));
    drag.all.forEach((node) => holdStyle(node, "translate", drag.base.map((n) => `${n}px`).join(" ")));
    drag.started = true;
    chainFrom(drag.x, drag.y);
    setHover(null);
    setSelected(path);
    document.documentElement.style.cursor = "grabbing";
    post({ type: "drag", on: true });
  }

  function moveDrag(event) {
    let delta = [event.clientX - drag.x, event.clientY - drag.y];
    if (!drag.started) {
      if (Math.hypot(...delta) * scale < 4) return;
      startDrag();
    }
    if (event.shiftKey) delta = Math.abs(delta[0]) > Math.abs(delta[1]) ? [delta[0], 0] : [0, delta[1]];
    const free = event.altKey;
    const snapped = ["x", "y"].map((axis, i) => {
      const mine = edges(drag.rect)[axis];
      let best = null;
      if (!free && !(event.shiftKey && delta[i] === 0)) {
        for (const line of drag.lines) for (const to of line.at[axis]) for (const from of mine) {
          const gap = to - from - delta[i];
          if (Math.abs(gap) * scale <= 4 && (!best || Math.abs(gap) < Math.abs(best.gap))) best = { gap, to, r: line.r };
        }
      }
      delta[i] = best ? delta[i] + best.gap : Math.round(delta[i]);
      return best;
    });
    drag.value = drag.base.map((n, i) => Math.round(n + delta[i]));
    drag.all.forEach((node) => node.style.setProperty("translate", drag.value.map((n) => `${n}px`).join(" "), "important"));
    const now = drag.el.getBoundingClientRect();
    snapped.forEach((best, i) => {
      const node = drag.guides[i];
      if (!best) {
        node.style.display = "none";
        return;
      }
      const [from, to] = i === 0 ? [Math.min(now.top, best.r.top), Math.max(now.bottom, best.r.bottom)] : [Math.min(now.left, best.r.left), Math.max(now.right, best.r.right)];
      Object.assign(node.style, i === 0
        ? { display: "block", left: `${best.to}px`, top: `${from}px`, width: px(1), height: `${to - from}px` }
        : { display: "block", left: `${from}px`, top: `${best.to}px`, width: `${to - from}px`, height: px(1) });
    });
    replace();
  }

  function endDrag(keep) {
    const done = drag;
    drag = null;
    if (!done?.started) return;
    dragged = true;
    done.guides.forEach((node) => node.remove());
    document.documentElement.style.cursor = on ? "crosshair" : "";
    post({ type: "drag", on: false });
    if (done.late) editItems = done.late;
    if (!keep || !done.value) {
      applyEdits();
      replace();
      return;
    }
    // Shown here at once; the explorer answers with the same edit in its own list.
    const after = done.value.map((n) => `${n}px`).join(" ");
    const owner = editItems.find((old) => old.path === done.item.path);
    const item = { ...done.item, edits: [...(owner ?? done.item).edits.filter((edit) => edit.prop !== "translate"), { prop: "translate", after }] };
    editItems = [...editItems.filter((old) => old !== owner), item];
    pick(done.el, done.value);
    replace();
  }

  function setHover(el) {
    if (!el) {
      hover?.node.remove();
      hover = null;
      return;
    }
    if (hover?.el === el) return;
    hover?.node.remove();
    hover = { node: box(ACCENT, describe(el), true, 1), el };
    place(hover.node, el);
  }

  function setOn(value) {
    on = value;
    document.documentElement.style.cursor = on ? "crosshair" : "";
    if (!on) {
      endDrag(false);
      setHover(null);
    }
  }

  const swallow = (event) => {
    if (!on) return;
    event.preventDefault();
    event.stopPropagation();
  };
  SWALLOWED.forEach((type) => addEventListener(type, swallow, true));
  addEventListener("pointerdown", (event) => {
    if (!on) return;
    swallow(event);
    pressDrag(event);
    if (drag?.id === event.pointerId) document.documentElement.setPointerCapture(event.pointerId);
  }, true);
  addEventListener("pointermove", (event) => {
    if (!on) return;
    if (drag?.started && event.pointerId === drag.id && event.buttons === 0) endDrag(true);
    else if (drag && event.pointerId === drag.id) moveDrag(event);
    if (drag?.started) return;
    const inside = selected && selected.el.contains(hitAt(event.clientX, event.clientY) ?? null);
    document.documentElement.style.cursor = inside ? "move" : "crosshair";
    setHover(inside ? null : unitAt(event.clientX, event.clientY));
  }, true);
  addEventListener("pointerup", (event) => {
    if (drag && event.pointerId === drag.id) endDrag(true);
  }, true);
  addEventListener("pointercancel", (event) => {
    if (drag && event.pointerId === drag.id) endDrag(false);
  }, true);
  // A double click goes to the innermost element, such as the title inside a card.
  addEventListener("dblclick", (event) => {
    if (!on) return;
    swallow(event);
    if (!dragged && chain[0]) pick(chain[0]);
  }, true);
  addEventListener("click", (event) => {
    if (!on) return;
    swallow(event);
    if (dragged) {
      dragged = false;
      return;
    }
    const el = unitAt(event.clientX, event.clientY);
    if (!el) return;
    chainFrom(event.clientX, event.clientY);
    pick(el);
  }, true);
  // A srcdoc document resolves "#..." against the explorer's own address, so following such a link
  // loads the explorer inside this frame; a <base href="about:srcdoc"> does not help, because Chrome
  // still loads the document again. The navigation is stopped and replayed as a fragment move within
  // about:srcdoc, unless the candidate cancels the click. The decision waits for the bubble phase so
  // that every way of cancelling (preventDefault, an inline "return false") is already applied.
  const fragmentOf = (event) => {
    // The path, not event.target, so that a link inside a shadow root is found too.
    const link = event.composedPath().find((node) => node instanceof Element && node.matches("a[href]"));
    const href = link?.getAttribute("href");
    return href?.startsWith("#") ? href : null;
  };
  const held = new WeakSet();
  function hold(event, href) {
    if (held.has(event) || event.defaultPrevented) return;
    held.add(event);
    const cancel = Event.prototype.preventDefault;
    let cancelled = false;
    // Listeners that run after this point still see their own cancel, which decides the replay.
    Object.defineProperty(event, "preventDefault", { value: () => { cancelled = true; } });
    Object.defineProperty(event, "defaultPrevented", { get: () => cancelled });
    Object.defineProperty(event, "returnValue", { get: () => !cancelled, set: (value) => { if (!value) cancelled = true; } });
    cancel.call(event);
    setTimeout(() => {
      if (!cancelled) location.hash = href.slice(1);
    });
  }
  addEventListener("click", (event) => {
    const href = !on && fragmentOf(event);
    if (!href) return;
    // A candidate that stops the click keeps it from reaching the bubble listener below.
    for (const name of ["stopPropagation", "stopImmediatePropagation"]) {
      const stop = event[name];
      Object.defineProperty(event, name, { value: () => { stop.call(event); hold(event, href); } });
    }
    const bubble = Object.getOwnPropertyDescriptor(Event.prototype, "cancelBubble");
    Object.defineProperty(event, "cancelBubble", {
      get: () => bubble.get.call(event),
      set: (value) => {
        bubble.set.call(event, value);
        if (value) hold(event, href);
      },
    });
  }, true);
  addEventListener("click", (event) => {
    const href = !on && fragmentOf(event);
    if (href) hold(event, href);
  });
  addEventListener("keydown", (event) => {
    if (on && event.key === "Escape") {
      swallow(event);
      post({ type: "cancel" });
      return;
    }
    // The explorer's command list opens from inside a draft too. Every other key stays with the draft.
    // In a text box on a Mac, Ctrl+K deletes to the end of the line, so only Cmd+K opens the list there.
    const own = !event.metaKey && /Mac|iPhone|iPad/.test(navigator.platform) && event.target?.closest?.("textarea,input,select,[contenteditable]");
    if (!own && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.code === "KeyK") {
      event.preventDefault();
      post({ type: "command" });
    }
  }, true);
  // While commenting, this frame takes the pointer, so board zoom gestures are handed to the explorer.
  addEventListener("wheel", (event) => {
    if (!on || !(event.shiftKey || event.ctrlKey)) return;
    event.preventDefault();
    post({ type: "wheel", dx: event.deltaX, dy: event.deltaY, ctrl: event.ctrlKey, x: event.clientX, y: event.clientY });
  }, { passive: false });
  const replace = () => {
    marks.forEach((mark) => place(mark.node, mark.el));
    if (hover) place(hover.node, hover.el);
    if (selected) place(selected.node, selected.el);
    if (peek) place(peek.node, peek.el);
  };
  addEventListener("scroll", replace, { capture: true, passive: true });
  addEventListener("resize", replace, { passive: true });
  addEventListener("message", (event) => {
    if (event.source !== window.parent || event.data?.jstyle !== "explorer") return;
    if (live) {
      if (!/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(event.origin)) return;
      if (parentOrigin !== "*" && parentOrigin !== event.origin) return;
      parentOrigin = event.origin;
    }
    if (event.data.type === "pick") setOn(Boolean(event.data.on));
    else if (event.data.type === "marks" && Array.isArray(event.data.items)) {
      lastMarks = event.data.items.filter((item) => typeof item?.path === "string");
      drawMarks(lastMarks);
    } else if (event.data.type === "edits" && Array.isArray(event.data.items)) {
      const items = event.data.items.filter((item) => typeof item?.path === "string" && Array.isArray(item.edits));
      // A list that arrives while the pointer holds an element waits for the release.
      if (drag?.started) {
        drag.late = items;
        return;
      }
      editItems = items;
      applyEdits();
      setSelected(event.data.selected);
      if (selected) setHover(null);
      replace();
    } else if (event.data.type === "peek") {
      setPeek(event.data.path, Number(event.data.n) || 0);
    } else if (event.data.type === "step" && selected) {
      const at = chain.indexOf(selected.el);
      const next = event.data.inner ? chain[at - 1] : selected.el.parentElement;
      if (next?.isConnected && next !== document.body) pick(next);
    } else if (event.data.type === "scale" && event.data.k > 0 && event.data.k !== scale) {
      scale = event.data.k;
      drawMarks(lastMarks);
      if (peek) setPeek(...lastPeek);
      if (selected) setSelected(elementPath(selected.el));
      if (hover) {
        const el = hover.el;
        setHover(null);
        setHover(el);
      }
    }
  });
  post({ type: "ready" });
})();
