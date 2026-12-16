import { describe, expect, it } from "vitest";
import { diffWatchDigests } from "../lib/crux/watch";
import {
  escapeHtml,
  formatWatchAlertHtml,
  isPublicHttpsUrl,
  markdownToTelegramHtml,
} from "./formatters";

describe("Watch diff engine & Telegram formatters", () => {
  it("emits no alerts on initial baseline (previous = null)", () => {
    const alerts = diffWatchDigests(null, {
      invalidatedThesisIds: [101],
      staleThesisIds: [102],
      crowdFadeAssets: ["BTC"],
      silentExitCount: 2,
    });
    expect(alerts).toHaveLength(0);
  });

  it("detects newly invalidated theses, stale theses, crowd fade traps, and silent exits", () => {
    const alerts = diffWatchDigests(
      {
        invalidatedThesisIds: [100],
        staleThesisIds: [],
        crowdFadeAssets: ["ETH"],
        silentExitCount: 1,
      },
      {
        invalidatedThesisIds: [100, 205],
        staleThesisIds: [310],
        crowdFadeAssets: ["ETH", "BTC"],
        silentExitCount: 3,
      },
      {
        thesisTitlesById: {
          205: "BTC: Leverage washout rebound",
          310: "NVDA: Hyperscaler demand",
        },
      }
    );

    expect(alerts.map((a) => a.kind)).toEqual([
      "thesis_invalidated",
      "thesis_stale",
      "crowd_fade_triggered",
      "silent_specialist_exit",
    ]);
    expect(alerts[0]?.detail).toContain("BTC: Leverage washout rebound");
    expect(alerts[2]?.title).toContain("BTC");
  });

  it("safely escapes HTML and converts markdown bold/code for Telegram HTML", () => {
    expect(escapeHtml("<script>alert('x&y')</script>")).toBe(
      "&lt;script&gt;alert('x&amp;y')&lt;/script&gt;"
    );

    const rendered = markdownToTelegramHtml(
      "### Summary\n- **BTC Long** flagged `BLOCK` when x < 10 & y > 2"
    );
    expect(rendered).toContain("<b>Summary</b>");
    expect(rendered).toContain("<b>BTC Long</b>");
    expect(rendered).toContain("<code>BLOCK</code>");
    expect(rendered).toContain("x &lt; 10 &amp; y &gt; 2");
  });

  it("formats Watch Alert HTML cleanly with escaped citations", () => {
    const html = formatWatchAlertHtml(
      {
        id: "w1",
        chatId: "12345",
        targetType: "asset",
        target: "BTC",
        label: "Asset BTC",
        createdAt: "2026-12-16T00:00:00Z",
        lastCheckedAt: "2026-12-16T01:00:00Z",
        lastDigest: null,
      },
      [
        {
          kind: "thesis_invalidated",
          severity: "high",
          title: "Backing Thesis Invalidated (#7237)",
          detail: "Thesis invalidated on Centaur.",
          citations: [
            {
              url: "https://example.com/news?a=1&b=2",
              title: "Market Update & Analysis",
              publishedOn: "2026-12-16",
            },
          ],
        },
      ]
    );
    expect(html).toContain("CRUX Thesis Stop-Loss Alert");
    expect(html).toContain("Market Update &amp; Analysis");
    expect(html).toContain("https://example.com/news?a=1&amp;b=2");
  });

  it("validates public HTTPS URLs for Telegram inline keyboard buttons", () => {
    expect(isPublicHttpsUrl("https://crux.vercel.app/xray/abc123")).toBe(true);
    expect(isPublicHttpsUrl("http://localhost:3000/xray/abc123")).toBe(false);
    expect(isPublicHttpsUrl("https://localhost:3000/xray/abc123")).toBe(false);
    expect(isPublicHttpsUrl("http://127.0.0.1:3000/xray/abc123")).toBe(false);
  });
});
