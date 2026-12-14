// In-page checks the review bot runs on every screen. This file is injected into the page with
// page.addScriptTag, so it must stay plain browser JavaScript with no imports.
// window.__review.audit(opts) returns a list of findings: { check, severity, message, selector }.
(function () {
  const parseColor = (s) => {
    const m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const blend = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });

  // The colour behind an element: walk up, blending translucent layers. A gradient counts as its
  // first colour stop, which is an approximation and is marked as such in the finding.
  function backgroundOf(el) {
    const layers = [];
    let approx = false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      const img = cs.backgroundImage;
      if (img && img !== "none") {
        const stop = parseColor((/rgba?\([^)]+\)/.exec(img) || [])[0]);
        if (stop) {
          layers.push(stop);
          approx = true;
          if (stop.a >= 1) break;
        }
      }
      const c = parseColor(cs.backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 1) break;
      }
    }
    let out = { r: 11, g: 15, b: 20, a: 1 }; // page background
    for (let i = layers.length - 1; i >= 0; i--) out = blend(layers[i], out);
    return { color: out, approx };
  }

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    // Content of a closed <details> menu still has a box in Chrome, but nobody can see it.
    if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
    if (el.closest("details:not([open]) > :not(summary)")) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
  };

  // A short, readable name for an element in the report.
  function describe(el) {
    const tid = el.getAttribute("data-testid");
    if (tid) return `[data-testid=${tid}]`;
    const label = el.getAttribute("aria-label");
    const text = (el.innerText || el.getAttribute("alt") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    if (label || text) return `${el.tagName.toLowerCase()}${cls} "${label || text}"`;
    // Nothing readable: say where it sits, so the report can still point at it.
    const parent = el.parentElement;
    const where = parent ? (parent.getAttribute("data-testid") || (typeof parent.className === "string" ? parent.className.trim().split(/\s+/)[0] : "") || parent.tagName.toLowerCase()) : "";
    const html = el.outerHTML.replace(/\s+/g, " ").slice(0, 60);
    return `${el.tagName.toLowerCase()}${cls} in ${where} (${html})`;
  }

  const intersect = (a, b) => {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  };

  function audit(opts) {
    const phone = !!opts.phone;
    const findings = [];
    const add = (check, severity, message, el) => findings.push({ check, severity, message, selector: el ? describe(el) : "" });
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const all = Array.from(document.querySelectorAll("body *")).filter(visible);

    // 1. Contrast of every element that holds its own text.
    const seen = new Set();
    for (const el of all) {
      const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!own) continue;
      if (el.closest("[aria-hidden=true]")) continue;
      const cs = getComputedStyle(el);
      const fg = parseColor(cs.color);
      if (!fg) continue;
      const { color: bg, approx } = backgroundOf(el);
      const r = ratio(blend(fg, bg), bg);
      const size = parseFloat(cs.fontSize);
      const bold = Number(cs.fontWeight) >= 700;
      const large = size >= 24 || (bold && size >= 18.66);
      const need = large ? 3 : 4.5;
      const disabled = el.closest("button:disabled, [aria-disabled=true]");
      if (r < need && !disabled) {
        const key = describe(el);
        if (seen.has(key)) continue;
        seen.add(key);
        add("contrast", r < need - 1.5 ? "high" : "medium", `Contrast ${r.toFixed(2)}:1, needs ${need}:1${approx ? " (background is a gradient, approximate)" : ""}`, el);
      }
    }

    // 2. Tap and click targets. WCAG 2.2 asks for 24px; phones should get 44px.
    const minTap = phone ? 44 : 24;
    for (const el of all) {
      if (!el.matches("button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=radio]")) continue;
      if (el.matches("input[type=range]")) continue;
      const r = el.getBoundingClientRect();
      if (r.width < minTap - 0.5 || r.height < minTap - 0.5) {
        add("tap-target", phone ? "medium" : "low", `${Math.round(r.width)}x${Math.round(r.height)}px, smaller than ${minTap}x${minTap}px`, el);
      }
    }

    // 3. Things that overlap. Only "atoms" (controls, cards, seats, badges) are compared, and
    //    pairs that are meant to stack (cards in one hand, a seat and its own parts) are skipped.
    const atoms = all.filter(
      (el) =>
        el.matches("button, input, select, img, [data-testid], .bet, .pot, .dealer, .tag, .nameplate, [data-review-atom]") &&
        !el.closest("[data-review-ignore-overlap]"),
    );
    const rects = atoms.map((el) => el.getBoundingClientRect());
    for (let i = 0; i < atoms.length; i++) {
      for (let j = i + 1; j < atoms.length; j++) {
        const a = atoms[i];
        const b = atoms[j];
        if (a.contains(b) || b.contains(a)) continue;
        if (a.parentElement === b.parentElement && a.tagName === "IMG" && b.tagName === "IMG") continue;
        const sa = a.closest("[data-testid^=seat-]");
        const sb = b.closest("[data-testid^=seat-]");
        if (sa && sa === sb) continue;
        const area = intersect(rects[i], rects[j]);
        if (!area) continue;
        const smaller = Math.min(rects[i].width * rects[i].height, rects[j].width * rects[j].height);
        if (area / smaller > 0.15) {
          add("overlap", area / smaller > 0.5 ? "high" : "medium", `${Math.round((100 * area) / smaller)}% of the smaller one is covered by ${describe(b)}`, a);
        }
      }
    }

    // 4. Overflow: sideways scrolling, and form fields or buttons that stick out of their box.
    if (document.documentElement.scrollWidth > vw + 1) {
      add("overflow", "high", `The page scrolls sideways: ${document.documentElement.scrollWidth}px wide in a ${vw}px window`, null);
    }
    for (const el of all) {
      if (!el.matches("input, select, button, img")) continue;
      const box = el.parentElement && el.parentElement.closest(".panel, form, section, [data-review-box]");
      if (!box) continue;
      const r = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (r.right > b.right + 1 || r.left < b.left - 1) add("overflow", "medium", `Sticks out of its container ${describe(box)} by ${Math.round(Math.max(r.right - b.right, b.left - r.left))}px`, el);
    }
    // Text cut off with an ellipsis or clipped.
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (cs.overflow === "visible" && cs.textOverflow !== "ellipsis") continue;
      if (el.scrollWidth > el.clientWidth + 1 && el.innerText && el.innerText.trim() && !el.matches("input, select, textarea")) {
        if (el.children.length === 0) add("truncated", "low", `Text is cut off: "${el.innerText.trim().slice(0, 30)}"`, el);
      }
    }

    // 5. Poker-specific: when it's your turn, the whole action area must be on screen without scrolling.
    const actions = document.querySelector("[role=group][aria-label='Your action']");
    if (actions && visible(actions)) {
      const r = actions.getBoundingClientRect();
      if (r.bottom > vh + 1 || r.top < 0) add("above-the-fold", "high", `The action controls end at ${Math.round(r.bottom)}px but the window is ${vh}px tall, so the player has to scroll to act`, actions);
    }
    // Anything important cut off by the window edges.
    for (const el of all) {
      if (!el.matches("[data-testid^=seat-], .pot, .board")) continue;
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.right > vw + 1) add("offscreen", "high", `Partly outside the window (left ${Math.round(r.left)}, right ${Math.round(r.right)})`, el);
    }

    return findings;
  }

  // Cumulative layout shift since the last reset, from the browser's own layout-shift entries.
  window.__review = Object.assign(window.__review || {}, { audit });
})();
