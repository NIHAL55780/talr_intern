// ==UserScript==
// @name         LinkedIn Post Analyzer (Talr)
// @namespace    https://github.com/talr-ai
// @version      0.5.1
// @description  Analyze LinkedIn posts via local FastAPI — floating bar always visible on linkedin.com
// @author       Talr
// @match        https://www.linkedin.com/*
// @match        https://linkedin.com/*
// @noframes
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @connect      127.0.0.1
// @connect      localhost
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const API_DEFAULT = "http://127.0.0.1:8000";
  const HOST_ID = "talr-host";
  const BADGE_ID = "talr-badge";
  const BAR_ID = "talr-bar";
  const PANEL_ID = "talr-panel";

  /** Last post card the user clicked on the feed (best auto-read signal). */
  let selectedPostRoot = null;
  let lastClickTarget = null;
  let lastAnalyzeResult = null;

  try {
    run();
  } catch (err) {
    console.error("[Talr] boot failed:", err);
    alert(
      "Talr script failed to start. Open Tampermonkey → LinkedIn Post Analyzer → check for errors. Details in console.",
    );
  }

  function run() {
    injectStyles();
    mountUI();
    repeatMount();
    watchFeed();
    setupFeedClickTracker();
    console.info("[Talr] v0.5.1 — click post text, then Analyze post (auto)");
  }

  function setupFeedClickTracker() {
    document.addEventListener(
      "click",
      (e) => {
        if (isTalrEl(e.target)) return;
        lastClickTarget = e.target;
        const root = bestPostRootFromElement(e.target);
        if (!root) return;
        selectedPostRoot = root;
        const preview = extractText(root).slice(0, 40);
        setStatus(preview ? "Post selected ✓" : "Post selected (try Analyze)");
      },
      true,
    );
  }

  function isInViewport(el) {
    const r = el.getBoundingClientRect();
    return r.bottom > 80 && r.top < window.innerHeight - 80;
  }

  /** LinkedIn re-renders body; attach UI to <html> so it is not wiped. */
  function uiRoot() {
    let host = document.getElementById(HOST_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = HOST_ID;
      host.setAttribute("data-talr", "1");
      (document.documentElement || document.body).appendChild(host);
    }
    return host;
  }

  function apiBase() {
    return (GM_getValue("api_base", API_DEFAULT) || API_DEFAULT).replace(/\/$/, "");
  }

  function injectStyles() {
    try {
      GM_addStyle(`
        #${BAR_ID} {
          position: fixed !important;
          z-index: 2147483646 !important;
          right: 20px !important;
          bottom: 20px !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: flex-end !important;
          gap: 8px !important;
          font-family: system-ui, sans-serif !important;
        }
        #${BAR_ID} button {
          cursor: pointer;
          border: none;
          font-weight: 700;
          font-size: 14px;
          border-radius: 999px;
          padding: 12px 18px;
          box-shadow: 0 4px 20px rgba(0,0,0,.25);
        }
        #${BAR_ID} .talr-primary {
          background: #4f46e5 !important;
          color: #fff !important;
        }
        #${BAR_ID} .talr-secondary {
          background: #fff !important;
          color: #312e81 !important;
          border: 2px solid #4f46e5 !important;
        }
        #${BAR_ID} .talr-status {
          background: #fff;
          color: #334155;
          font-size: 12px;
          padding: 6px 10px;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          max-width: 260px;
          text-align: right;
        }
        #${PANEL_ID} {
          position: fixed !important;
          z-index: 2147483647 !important;
          top: 64px !important;
          right: 16px !important;
          width: min(400px, calc(100vw - 24px)) !important;
          max-height: 80vh !important;
          overflow: auto !important;
          background: #fff !important;
          border: 1px solid #cbd5e1 !important;
          border-radius: 12px !important;
          box-shadow: 0 12px 40px rgba(0,0,0,.2) !important;
          font-family: system-ui, sans-serif !important;
          font-size: 14px !important;
          color: #0f172a !important;
        }
        #${PANEL_ID} .talr-ph { padding: 12px 14px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-weight: 700; }
        #${PANEL_ID} .talr-pb { padding: 14px; }
        #${PANEL_ID} .talr-err { background: #fef2f2; color: #991b1b; padding: 10px; border-radius: 8px; }
        #${PANEL_ID} .talr-ok { color: #047857; }
        #${PANEL_ID} .talr-pre { white-space: pre-wrap; background: #f8fafc; padding: 10px; border-radius: 8px; max-height: 180px; overflow: auto; font-size: 13px; }
        #${PANEL_ID} label { display: block; font-size: 11px; font-weight: 700; color: #64748b; margin-top: 10px; text-transform: uppercase; }
        #${PANEL_ID} .talr-row { margin-top: 4px; }
        #${PANEL_ID} .talr-actions { margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap; }
        #${PANEL_ID} .talr-btn-send { background: #059669; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; }
        #${PANEL_ID} .talr-btn-copy { background: #fff; color: #4338ca; border: 1px solid #a5b4fc; padding: 8px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; }
        #${PANEL_ID} textarea.talr-paste {
          width: 100%; min-height: 100px; margin-top: 8px; padding: 8px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; box-sizing: border-box;
        }
      `);
    } catch (e) {
      console.warn("[Talr] GM_addStyle failed, using inline styles", e);
    }
  }

  function mountUI() {
    if (!document.documentElement) return;
    mountBadge();
    mountBar();
    mountPanel();
  }

  function mountBadge() {
    const root = uiRoot();
    if (document.getElementById(BADGE_ID)) return;
    const b = document.createElement("div");
    b.id = BADGE_ID;
    b.textContent = "TALR ACTIVE";
    b.style.cssText =
      "position:fixed!important;top:12px!important;left:12px!important;z-index:2147483647!important;" +
      "background:#16a34a!important;color:#fff!important;padding:8px 14px!important;" +
      "font:bold 13px system-ui!important;border-radius:8px!important;pointer-events:none!important;" +
      "box-shadow:0 4px 12px rgba(0,0,0,.3)!important;";
    root.appendChild(b);
  }

  function mountBar() {
    const root = uiRoot();
    const existing = document.getElementById(BAR_ID);
    if (existing && document.getElementById("talr-btn-view")) return;
    if (existing) existing.remove();

    const bar = document.createElement("div");
    bar.id = BAR_ID;
    bar.style.cssText =
      "position:fixed!important;right:20px!important;bottom:20px!important;z-index:2147483646!important;" +
      "display:flex!important;flex-direction:column!important;align-items:flex-end!important;gap:8px!important;";
    bar.innerHTML = `
      <div class="talr-status" id="talr-status">Talr ready</div>
      <button type="button" class="talr-primary" id="talr-btn-view">Analyze post (auto)</button>
      <button type="button" class="talr-secondary" id="talr-btn-paste">Paste post text</button>
    `;
    root.appendChild(bar);

    document.getElementById("talr-btn-view").addEventListener("click", onAnalyzeInView);
    document.getElementById("talr-btn-paste").addEventListener("click", onPasteAnalyze);
  }

  const PANEL_SHELL = `
      <div class="talr-ph">
        <span>Post Analyzer</span>
        <button type="button" id="talr-close" style="border:none;background:none;font-size:22px;cursor:pointer;">×</button>
      </div>
      <div class="talr-pb" id="talr-panel-body"></div>
    `;

  function mountPanel() {
    const root = uiRoot();
    let panel = document.getElementById(PANEL_ID);
    if (!panel) {
      panel = document.createElement("div");
      panel.id = PANEL_ID;
      panel.style.cssText =
        "display:none;position:fixed!important;top:64px!important;right:16px!important;z-index:2147483647!important;" +
        "width:min(400px,calc(100vw - 24px))!important;max-height:80vh!important;overflow:auto!important;" +
        "background:#fff!important;border:1px solid #cbd5e1!important;border-radius:12px!important;" +
        "box-shadow:0 12px 40px rgba(0,0,0,.2)!important;font:14px system-ui!important;color:#0f172a!important;";
      root.appendChild(panel);
    }
    if (!document.getElementById("talr-panel-body")) {
      panel.innerHTML = PANEL_SHELL;
    }
    setupPanelDelegation(panel);
  }

  function setupPanelDelegation(panel) {
    if (panel.dataset.talrBound === "1") return;
    panel.dataset.talrBound = "1";

    panel.addEventListener("click", async (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;

      if (t.id === "talr-close") {
        panel.style.display = "none";
        return;
      }

      if (t.id === "talr-paste-run") {
        const input = document.getElementById("talr-paste-input");
        const pasted = (input && input.value ? input.value : "").trim();
        if (pasted.length < 8) {
          showPanel('<div class="talr-err">Paste more of the post text.</div>');
          return;
        }
        analyzeText(pasted);
        return;
      }

      if (t.id === "talr-copy" && lastAnalyzeResult && lastAnalyzeResult.generated_email) {
        navigator.clipboard.writeText(lastAnalyzeResult.generated_email).then(
          () => {
            t.textContent = "Copied!";
          },
          () => {
            t.textContent = "Select draft above";
          },
        );
        return;
      }

      if (t.id === "talr-send" && lastAnalyzeResult && canSend(lastAnalyzeResult)) {
        const r = lastAnalyzeResult;
        if (!confirm("Send to " + r.email + "?")) return;
        t.disabled = true;
        t.textContent = "Sending…";
        try {
          await api("POST", "/send-email", {
            recipient_email: r.email,
            email_content: r.generated_email,
            subject: buildSubject(r),
          });
          const m = document.getElementById("talr-msg");
          if (m) {
            m.className = "talr-ok";
            m.textContent = "Email sent.";
          }
          setStatus("Email sent");
          t.textContent = "Sent";
        } catch (err) {
          const m = document.getElementById("talr-msg");
          if (m) {
            m.className = "talr-err";
            m.textContent = err instanceof Error ? err.message : "Send failed";
          }
          t.disabled = false;
          t.textContent = "Send email";
        }
      }
    });
  }

  function setStatus(msg) {
    const el = document.getElementById("talr-status");
    if (el) el.textContent = msg;
  }

  function showPanel(html) {
    mountPanel();
    const panel = document.getElementById(PANEL_ID);
    const body = document.getElementById("talr-panel-body");
    if (!panel || !body) {
      console.error("[Talr] panel mount failed");
      return;
    }
    body.innerHTML = html;
    panel.style.display = "block";
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function formatDetail(detail) {
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((x) => x.msg || JSON.stringify(x)).join("; ");
    return detail ? JSON.stringify(detail) : "Unknown error";
  }

  function api(method, path, body) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method,
        url: apiBase() + path,
        headers: { "Content-Type": "application/json" },
        data: body ? JSON.stringify(body) : undefined,
        onload(res) {
          let data = {};
          try {
            data = res.responseText ? JSON.parse(res.responseText) : {};
          } catch (_) {}
          if (res.status >= 200 && res.status < 300) resolve(data);
          else reject(new Error(formatDetail(data.detail) || "HTTP " + res.status));
        },
        onerror() {
          reject(
            new Error(
              "Cannot reach API at " +
                apiBase() +
                " — run: uvicorn main:app --reload --port 8000 in backend folder",
            ),
          );
        },
      });
    });
  }

  function buildSubject(r) {
    const role = (r.role || "").trim();
    const company = (r.company || "").trim();
    if (role && company) return "Interest in " + role + " at " + company;
    if (role) return "Interest in " + role + " opportunity";
    if (company) return "Interest in opportunities at " + company;
    return "Interest in your open role";
  }

  function canSend(r) {
    return r && r.category === "Hiring Post" && r.email && r.generated_email;
  }

  function isTalrEl(el) {
    return !!(el && el.closest && el.closest("#" + HOST_ID + ", #" + PANEL_ID));
  }

  /** X coordinate over the feed column (not the analyzer panel on the right). */
  function getFeedColumnX() {
    const main =
      document.querySelector("main.scaffold-finite-scroll__content") ||
      document.querySelector("main") ||
      document.querySelector(".scaffold-finite-scroll__content");
    if (main) {
      const r = main.getBoundingClientRect();
      return Math.min(r.left + r.width * 0.45, window.innerWidth * 0.55);
    }
    return Math.min(520, window.innerWidth * 0.42);
  }

  function elementAtFeed(x, y) {
    const stack = document.elementsFromPoint
      ? document.elementsFromPoint(x, y)
      : [document.elementFromPoint(x, y)];
    for (const el of stack) {
      if (el && !isTalrEl(el)) return el;
    }
    return null;
  }

  function closestPostRoot(el) {
    return bestPostRootFromElement(el);
  }

  /** Walk up from click target; pick ancestor with the most readable post text. */
  function bestPostRootFromElement(el) {
    if (!el || isTalrEl(el)) return null;

    const textBox =
      el.closest("[data-testid='expandable-text-box']") ||
      el.closest("[class*='commentary']") ||
      el.closest(".update-components-text") ||
      el.closest(".feed-shared-inline-show-more-text");
    if (textBox) {
      const card = textBox.closest(
        "div[data-urn], .feed-shared-update-v2, .fie-impression-container, li.artdeco-list__item",
      );
      if (card) return card;
    }

    let best = null;
    let bestLen = 0;
    let cur = el;
    for (let i = 0; i < 30 && cur; i++) {
      if (isTalrEl(cur) || cur === document.body || cur === document.documentElement) {
        break;
      }
      const t = extractText(cur);
      if (t.length > bestLen && t.length < 12000) {
        bestLen = t.length;
        best = cur;
      }
      cur = cur.parentElement;
    }

    if (best && bestLen >= 8) return best;

    return (
      el.closest("div[data-urn*='ugcPost']") ||
      el.closest("div[data-urn*='activity']") ||
      el.closest("div[data-urn]") ||
      el.closest(".feed-shared-update-v2") ||
      el.closest(".fie-impression-container") ||
      el.closest('div[role="article"]') ||
      null
    );
  }

  function forEachNodeIncludingShadow(root, fn) {
    if (!root) return;
    fn(root);
    if (root.shadowRoot) forEachNodeIncludingShadow(root.shadowRoot, fn);
    for (const child of root.children || []) forEachNodeIncludingShadow(child, fn);
  }

  /** Pick the feed card in view that has the most post text (robust vs elementFromPoint). */
  function getPostInView() {
    const midY = window.innerHeight / 2;
    const feedX = getFeedColumnX();

    let bestRoot = null;
    let bestScore = -1;

    const candidates = document.querySelectorAll(
      "div[data-urn*='activity'], div[data-urn*='ugcPost'], .feed-shared-update-v2, .fie-impression-container, li.artdeco-list__item",
    );

    for (const candidate of candidates) {
      if (isTalrEl(candidate)) continue;
      const rect = candidate.getBoundingClientRect();
      if (rect.bottom < 100 || rect.top > window.innerHeight - 80) continue;

      const centerY = rect.top + rect.height / 2;
      const verticalDist = Math.abs(centerY - midY);
      if (verticalDist > Math.min(420, window.innerHeight * 0.45)) continue;

      const text = extractText(candidate);
      const score = text.length * 2 - verticalDist;
      if (score > bestScore) {
        bestScore = score;
        bestRoot = candidate;
      }
    }

    if (bestRoot && bestScore > 20) return bestRoot;

    // Fallback: probe the feed column (skip Talr overlay / right panel)
    for (const y of [midY, midY - 100, midY + 100, midY - 200, midY + 200]) {
      const el = elementAtFeed(feedX, y);
      const root = closestPostRoot(el);
      if (root) return root;
    }

    return bestRoot;
  }

  function expandSeeMore(root) {
    if (!root) return;
    const triggers = root.querySelectorAll(
      "button, [role='button'], .feed-shared-inline-show-more-text__see-more-less-toggle",
    );
    for (const el of triggers) {
      const label = (
        el.getAttribute("aria-label") ||
        el.innerText ||
        ""
      ).toLowerCase();
      if (
        label.includes("see more") ||
        label.includes("show more") ||
        label === "more" ||
        el.getAttribute("data-testid") === "expandable-text-button"
      ) {
        try {
          el.click();
        } catch (_) {}
      }
    }
  }

  const NOISE_LINE =
    /^(like|comment|repost|send|follow|connect|share|reply|\d+$|•|·|\.\.\.|see more|show more|promoted|suggested)$/i;

  function isNoiseLine(line) {
    const t = line.trim();
    if (t.length < 4) return true;
    if (NOISE_LINE.test(t)) return true;
    if (/^\d+\s*(min|hr|h|d|w|mo|yr|week|day|hour)s?\b/i.test(t)) return true;
    if (/^\d+\s*(likes?|comments?|reposts?)\b/i.test(t)) return true;
    if (/^[\d,]+\s*(followers?|following)\b/i.test(t)) return true;
    return false;
  }

  function extractFromTextContainer(root) {
    const boxes = [];
    forEachNodeIncludingShadow(root, (node) => {
      if (!node.getAttribute || !node.matches) return;
      if (
        node.matches(
          "[data-testid='expandable-text-box'], .feed-shared-inline-show-more-text, " +
            ".update-components-update-v2__commentary, .update-components-text, [class*='commentary']",
        )
      ) {
        boxes.push(node);
      }
    });
    let best = "";
    for (const box of boxes) {
      const t = (box.innerText || box.textContent || "").trim();
      if (t.length > best.length) best = t;
    }
    return best;
  }

  function extractTextBrutal(root) {
    if (!root) return "";
    const raw = (root.innerText || "").replace(/\u00a0/g, " ");
    const lines = raw
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !isNoiseLine(l));

    if (!lines.length) return "";

    const prose = lines.filter((l) => l.length >= 20 || (l.includes(" ") && l.length >= 12));
    const use = prose.length ? prose : lines.filter((l) => l.length >= 10);

    return use.join("\n").trim();
  }

  function extractText(root) {
    if (!root) return "";

    if (lastClickTarget && root.contains(lastClickTarget)) {
      const direct = (lastClickTarget.innerText || "").trim();
      if (direct.length >= 20 && !isNoiseLine(direct)) return direct;
    }

    const fromBox = extractFromTextContainer(root);
    if (fromBox.length >= 8) return fromBox;

    const brutal = extractTextBrutal(root);
    if (brutal.length >= 8) return brutal;

    let best = "";
    forEachNodeIncludingShadow(root, (node) => {
      if (!node.matches) return;
      if (node.closest("button, .update-components-actor__container, .feed-shared-actor")) {
        return;
      }
      if (node.matches("span[dir='ltr'], div[dir='ltr'], p, .break-words")) {
        const t = (node.innerText || "").trim();
        if (t.length > best.length && !isNoiseLine(t)) best = t;
      }
    });

    return best || brutal;
  }

  function readPostFromRoot(root) {
    if (!root) return "";
    expandSeeMore(root);
    return extractText(root);
  }

  function getTextForAnalysis(postRoot) {
    const sel = (window.getSelection?.()?.toString() || "").trim();
    if (sel.length >= 12) return sel;

    if (postRoot && document.contains(postRoot)) {
      const t = readPostFromRoot(postRoot);
      if (t.length >= 8) return t;
    }

    const root = postRoot || getPostInView();
    const fromDom = readPostFromRoot(root);
    if (fromDom.length >= 8) return fromDom;

    return "";
  }

  function waitForPostClick() {
    return new Promise((resolve) => {
      setStatus("Click the post body…");
      showPanel(
        '<p class="talr-row" style="color:#4338ca;font-weight:600;">Click anywhere on the LinkedIn post you want to analyze.</p>',
      );

      const timeout = setTimeout(() => {
        document.removeEventListener("click", handler, true);
        resolve(null);
      }, 45000);

      function handler(e) {
        if (isTalrEl(e.target)) return;
        const root = bestPostRootFromElement(e.target);
        if (!root) return;
        clearTimeout(timeout);
        document.removeEventListener("click", handler, true);
        lastClickTarget = e.target;
        selectedPostRoot = root;
        resolve(root);
      }

      document.addEventListener("click", handler, true);
    });
  }

  function delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function showPasteUI() {
    showPanel(`
      <p style="margin:0 0 8px;color:#475569;">Paste the LinkedIn post (works even if auto-detect fails):</p>
      <textarea class="talr-paste" id="talr-paste-input" rows="8" placeholder="Click the post on LinkedIn → Ctrl+A or select text → Ctrl+C → Ctrl+V here" style="width:100%;min-height:140px;padding:10px;border:1px solid #94a3b8;border-radius:8px;font-size:14px;box-sizing:border-box;display:block;"></textarea>
      <div class="talr-actions">
        <button type="button" class="talr-btn-send" id="talr-paste-run">Analyze</button>
      </div>
    `);
  }

  function onPasteAnalyze() {
    showPasteUI();
  }

  async function onAnalyzeInView() {
    setStatus("Reading post…");
    const panel = document.getElementById(PANEL_ID);
    if (panel) panel.style.visibility = "hidden";

    let root =
      selectedPostRoot && document.contains(selectedPostRoot)
        ? selectedPostRoot
        : null;

    if (!root) {
      root = getPostInView();
    }

    await delay(100);
    expandSeeMore(root);
    await delay(450);

    if (panel) panel.style.visibility = "visible";

    let text = getTextForAnalysis(root);

    if (text.length < 8) {
      const picked = await waitForPostClick();
      if (picked) {
        lastClickTarget = null;
        await delay(400);
        text = readPostFromRoot(picked);
      }
    }

    if (text.length < 8) {
      console.warn(
        "[Talr] auto-read failed",
        { root: root?.tagName, len: root?.innerText?.length, preview: root?.innerText?.slice(0, 80) },
      );
      setStatus("Paste optional");
      showPasteFallback();
      return;
    }

    await analyzeText(text);
  }

  function showPasteFallback() {
    showPanel(`
      <div class="talr-err" style="margin-bottom:12px;">
        Still could not read text. Use paste below, or click a post first then <b>Analyze post (auto)</b>.
      </div>
      <p style="margin:0 0 8px;color:#475569;">Paste post text:</p>
      <textarea class="talr-paste" id="talr-paste-input" rows="8" placeholder="Ctrl+C from LinkedIn → Ctrl+V" style="width:100%;min-height:140px;padding:10px;border:1px solid #94a3b8;border-radius:8px;font-size:14px;box-sizing:border-box;display:block;"></textarea>
      <div class="talr-actions">
        <button type="button" class="talr-btn-send" id="talr-paste-run">Analyze</button>
      </div>
    `);
  }

  async function analyzeText(postText) {
    setStatus("Analyzing…");
    showPanel('<p class="talr-row">Analyzing…</p>');

    try {
      const result = await api("POST", "/analyze", { post_text: postText });
      setStatus("Done: " + (result.category || "?"));
      renderResult(result);
    } catch (e) {
      setStatus("Error");
      showPanel(
        '<div class="talr-err">' +
          esc(e instanceof Error ? e.message : String(e)) +
          "</div>",
      );
    }
  }

  function renderResult(r) {
    lastAnalyzeResult = r;
    const draft = r.generated_email
      ? '<label>Outreach draft</label><div class="talr-pre" id="talr-draft">' +
        esc(r.generated_email) +
        "</div>"
      : "";

    const sendBlock = canSend(r)
      ? `<div class="talr-actions">
          <button type="button" class="talr-btn-send" id="talr-send">Send email</button>
          <button type="button" class="talr-btn-copy" id="talr-copy">Copy draft</button>
        </div>
        <p class="talr-row" style="font-size:12px;color:#64748b;">To: ${esc(r.email)}</p>`
      : r.generated_email
        ? '<div class="talr-actions"><button type="button" class="talr-btn-copy" id="talr-copy">Copy draft</button></div>'
        : "";

    showPanel(`
      <label>Category</label><div class="talr-row">${esc(r.category || "—")}</div>
      <label>Company</label><div class="talr-row">${esc(r.company || "—")}</div>
      <label>Role</label><div class="talr-row">${esc(r.role || "—")}</div>
      <label>Email</label><div class="talr-row">${esc(r.email || "—")}</div>
      <label>Reasoning</label><div class="talr-pre">${esc(r.reasoning || "—")}</div>
      ${draft}
      ${sendBlock}
      <p id="talr-msg"></p>
    `);
  }

  function repeatMount() {
    mountUI();
    [300, 800, 2000, 5000, 10000].forEach((ms) => setTimeout(mountUI, ms));
    setInterval(() => {
      if (!document.getElementById(BADGE_ID)) mountUI();
      if (!document.getElementById("talr-panel-body")) mountPanel();
    }, 1500);
  }

  function watchFeed() {
    const obs = new MutationObserver(() => mountUI());
    const start = () => {
      if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) start();
    else {
      const w = new MutationObserver(() => {
        if (document.body) {
          w.disconnect();
          start();
        }
      });
      w.observe(document.documentElement, { childList: true });
    }
  }
})();
