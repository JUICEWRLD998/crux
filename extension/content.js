// CRUX for X: adds a proof-of-position pill under every tweet that mentions a $ticker.
(() => {
  const SITE = "https://cruxcentaur.vercel.app";
  const CASHTAG = /\$([A-Za-z][A-Za-z0-9]{1,9})\b/g;
  const seen = new WeakSet();
  const CALLER = {
    holds: ["in trade ✓", "crux-c-pos"],
    talk_only: ["talk only", "crux-c-neg"],
    flipped: ["flipped side", "crux-c-neg"],
    posted_only: ["no position", "crux-c-warn"],
  };

  const RESERVED = new Set(["home", "explore", "search", "notifications", "messages", "i", "settings", "login", "signup", "tos", "privacy", "compose", "hashtag"]);
  function handleFrom(links) {
    for (const a of links) {
      const m = (a.getAttribute("href") || "").match(/^\/([A-Za-z0-9_]{1,15})$/);
      if (m && !RESERVED.has(m[1].toLowerCase())) return m[1];
    }
    return null;
  }
  function getHandle(root) {
    return (
      handleFrom(root.querySelectorAll('[data-testid="User-Name"] a[href^="/"]')) ||
      handleFrom(root.querySelectorAll('a[href^="/"]'))
    );
  }

  function render(pill, asset, res) {
    pill.classList.remove("crux-loading");
    if (!res || !res.ok) {
      pill.classList.add("crux-muted");
      pill.textContent = `CRUX · $${asset} not on Centaur`;
      return;
    }
    const r = res.data;
    const parts = [];
    if (r.gate) {
      parts.push(r.gate.verdict);
      pill.classList.add(`crux-${r.gate.verdict.toLowerCase()}`);
    }
    if (r.thesis) parts.push(`gap ${r.thesis.gap > 0 ? "+" : ""}${Math.round(r.thesis.gap)}`);
    pill.textContent = "";
    const brand = document.createElement("b");
    brand.textContent = "CRUX";
    pill.append(brand, ` $${asset} · ${parts.join(" · ")}`);
    const caller = r.caller && CALLER[r.caller.status];
    if (caller) {
      const tag = document.createElement("span");
      tag.className = `crux-caller ${caller[1]}`;
      tag.textContent = caller[0];
      pill.append(tag);
    }
    pill.title = r.thesis ? r.thesis.title : `$${asset}`;
  }

  // Logged-in timeline: [data-testid=tweetText]. Logged-out post page: plain article text blocks.
  const TEXT_SELECTOR = '[data-testid="tweetText"], article [lang], article p';

  function processText(textEl) {
    if (seen.has(textEl) || textEl.closest(".crux-bar")) return;
    seen.add(textEl);
    const tags = [...new Set([...(textEl.innerText || "").matchAll(CASHTAG)].map((m) => m[1].toUpperCase()))].slice(0, 2);
    if (tags.length === 0) return;
    const root = textEl.closest('article[data-testid="tweet"]') || textEl.closest("article") || textEl.closest("main") || document.body;
    if (root.querySelector(":scope .crux-bar") && root.tagName === "ARTICLE") return;
    const handle = getHandle(root);
    const bar = document.createElement("div");
    bar.className = "crux-bar";
    for (const asset of tags) {
      const pill = document.createElement("a");
      pill.className = "crux-pill crux-loading";
      pill.textContent = `CRUX · $${asset} …`;
      pill.href = `${SITE}/proof?asset=${asset}${handle ? `&handle=${handle}` : ""}`;
      pill.target = "_blank";
      pill.rel = "noopener noreferrer";
      pill.addEventListener("click", (e) => e.stopPropagation());
      bar.append(pill);
      chrome.runtime.sendMessage({ type: "crux-proof", asset, handle }, (res) => render(pill, asset, res));
    }
    textEl.after(bar);
  }

  let timer = null;
  function scan() {
    timer = null;
    document.querySelectorAll(TEXT_SELECTOR).forEach(processText);
  }
  new MutationObserver(() => {
    if (!timer) timer = setTimeout(scan, 250);
  }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
