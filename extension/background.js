// Fetches proof-of-position checks from the CRUX API on behalf of the x.com content script.
const API = "https://cruxcentaur.vercel.app";
const TTL = 5 * 60 * 1000;
const cache = new Map();

async function getReceipt(asset, handle) {
  const key = `${asset}|${handle || ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const qs = new URLSearchParams({ asset });
  if (handle) qs.set("handle", handle);
  const res = await fetch(`${API}/api/proof?${qs}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  cache.set(key, { at: Date.now(), data });
  return data;
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "crux-proof") return false;
  getReceipt(msg.asset, msg.handle)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((err) => sendResponse({ ok: false, error: String(err.message || err) }));
  return true;
});
