"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send, Sparkles, X } from "lucide-react";

export type AiBriefContext =
  | { mode: "debate"; thesisId: number; title: string }
  | {
      mode: "xray";
      address?: string;
      label?: string;
      positions?: Array<{
        symbol: string;
        direction: "long" | "short";
        weightUsd?: number;
      }>;
      title: string;
    }
  | {
      mode: "gate";
      asset: string;
      direction: "long" | "short";
      walletAddress?: string;
      thesisTake?: string;
      title: string;
    };

interface AiAnalystDrawerProps {
  open: boolean;
  onClose: () => void;
  context: AiBriefContext | null;
}

interface Exchange {
  id: string;
  question: string | null;
  answer: string;
  provider: string;
  model: string;
  streaming: boolean;
}

export function AiAnalystDrawer({
  open,
  onClose,
  context,
}: AiAnalystDrawerProps) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastContextKey = useRef<string>("");

  const contextKey = context
    ? context.mode === "debate"
      ? `debate:${context.thesisId}`
      : context.mode === "xray"
        ? `xray:${context.address || context.label || "custom"}`
        : `gate:${context.asset}:${context.direction}`
    : "";

  async function runBrief(question?: string) {
    if (!context || busy) return;
    setError(null);
    setBusy(true);

    const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    setExchanges((prev) => [
      ...prev,
      {
        id,
        question: question?.trim() || null,
        answer: "",
        provider: "connecting",
        model: "OpenRouter",
        streaming: true,
      },
    ]);

    try {
      const payload =
        context.mode === "debate"
          ? { mode: "debate", thesisId: context.thesisId, question }
          : context.mode === "xray"
            ? {
                mode: "xray",
                address: context.address,
                label: context.label,
                positions: context.positions,
                question,
              }
            : {
                mode: "gate",
                asset: context.asset,
                direction: context.direction,
                walletAddress: context.walletAddress,
                thesisTake: context.thesisTake,
                question,
              };

      const res = await fetch("/api/ai/brief", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "Request failed");
        throw new Error(errText || `HTTP ${res.status}`);
      }

      const provider = res.headers.get("x-crux-ai-provider") || "openrouter";
      const model = res.headers.get("x-crux-ai-model") || "gemini-flash";

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setExchanges((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, answer: acc, provider, model, streaming: true }
              : item
          )
        );
      }

      setExchanges((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, answer: acc, provider, model, streaming: false }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to run Red-Team analysis"
      );
      setExchanges((prev) => prev.filter((item) => item.id !== id));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (open && context && contextKey !== lastContextKey.current) {
      lastContextKey.current = contextKey;
      setExchanges([]);
      setError(null);
      void runBrief();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contextKey]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !context) return null;

  const suggestedQuestions =
    context.mode === "debate"
      ? [
          "What is the single fastest wrong-if trigger here?",
          "Compare the active holders vs. talk-only voices.",
        ]
      : context.mode === "xray"
        ? [
            "Which position should I cut or hedge first?",
            "What single macro shock breaks most of this book?",
          ]
        : [
            "Why did this trade score this way, and which specialist alternative is cleaner?",
          ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="IC Red-Team Analyst"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[480px] flex-col border-l border-[var(--border)] bg-[var(--surface)]"
        style={{
          transition: "transform 220ms var(--ease-drawer)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              <span>IC Red-Team Analyst</span>
            </div>
            <p className="mt-0.5 truncate text-[12px] text-[var(--muted)]">
              {context.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Red-Team Analyst"
            className="flex h-8 w-8 items-center justify-center rounded text-[var(--muted)] hover:bg-[var(--raised)] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {exchanges.map((ex) => (
            <div key={ex.id} className="space-y-2.5">
              {ex.question && (
                <div className="ml-8 rounded border border-[var(--border)] bg-[var(--raised)] px-3 py-2 text-[13px] text-white">
                  {ex.question}
                </div>
              )}
              <div className="rounded border border-[var(--border)] bg-[var(--ground)] p-4">
                <div className="mb-2.5 flex items-center justify-between text-[11px] text-[var(--muted)]">
                  <span>Grounded Centaur evidence</span>
                  <span className="num">
                    {ex.streaming ? "Streaming..." : `${ex.provider} · ${ex.model}`}
                  </span>
                </div>
                {ex.answer ? (
                  <div className="space-y-2 whitespace-pre-wrap text-[13px] leading-relaxed text-[#e6e7eb]">
                    {ex.answer}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                    <span>Cross-examining live Centaur data...</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {error && (
            <div className="rounded border border-[var(--negative)]/40 bg-[var(--pill-negative-bg)] px-3.5 py-2.5 text-[12px] text-[var(--pill-negative-ink)]">
              {error}
            </div>
          )}

          {!busy && exchanges.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-[12px] text-[var(--muted)]">Follow-up prompts</p>
              <div className="flex flex-wrap gap-1.5">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void runBrief(q)}
                    className="rounded border border-[var(--border)] bg-[var(--ground)] px-2.5 py-1.5 text-left text-[12px] text-[#d5d6db] transition-colors hover:border-[var(--control)] hover:text-white"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = input.trim();
            if (!q || busy) return;
            setInput("");
            void runBrief(q);
          }}
          className="border-t border-[var(--border)] p-4"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Interrogate this thesis or portfolio..."
              disabled={busy}
              className="h-9 flex-1 rounded border border-[var(--control)] bg-[var(--ground)] px-3 text-[13px] text-white placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Ask Red-Team Analyst"
              className="term-btn-primary h-9 px-3"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-[var(--muted)]">
            Social posts &amp; web citations are wrapped as untrusted data; every metric is grounded in Centaur v2.
          </p>
        </form>
      </div>
    </div>
  );
}
