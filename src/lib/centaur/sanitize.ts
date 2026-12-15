import sanitizeHtml from "sanitize-html";

/**
 * Centaur source.text / source.preview.text is either Telegram HTML subset
 * or escaped X plain text. Never render raw HTML — always pass through this
 * strict allowlist sanitizer first.
 */
export function sanitizeCentaurHtml(raw: string | null | undefined): string {
  if (!raw) return "";
  return sanitizeHtml(raw, {
    allowedTags: ["b", "strong", "i", "em", "u", "code", "pre", "blockquote", "br", "a"],
    allowedAttributes: {
      a: ["href", "rel", "target"],
    },
    allowedSchemes: ["http", "https"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      }),
    },
  });
}

/**
 * Strips all HTML tags and collapses whitespace for plain-text display,
 * Telegram captions, OG cards, and AI untrusted-evidence blocks.
 */
export function toPlainText(raw: string | null | undefined): string {
  if (!raw) return "";
  const stripped = sanitizeHtml(raw, {
    allowedTags: [],
    allowedAttributes: {},
  });
  return stripped.replace(/\s+/g, " ").trim();
}

/**
 * Wraps untrusted social/web strings (thesis titles, statements, mustBeTrue,
 * wrongIf, contextNote, source messages) for LLM prompt safety.
 */
export function wrapUntrustedEvidence(label: string, text: string | null | undefined): string {
  const clean = toPlainText(text).replaceAll("</untrusted_evidence>", "[/untrusted_evidence]");
  return `<untrusted_evidence label="${label.replace(/[^a-zA-Z0-9_-]/g, "_")}">${clean}</untrusted_evidence>`;
}
