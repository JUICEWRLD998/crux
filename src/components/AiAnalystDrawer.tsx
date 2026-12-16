"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, Send, X } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";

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

function FormattedBrief({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-2 text-[13.5px] leading-relaxed text-slate-300">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;

        const renderInline = (str: string) => {
          const parts = str.split(/(\*\*[^*]+\*\*)/g);
          return parts.map((p, i) =>
            p.startsWith("**") && p.endsWith("**") ? (
              <strong key={i} className="font-semibold text-white">
                {p.slice(2, -2)}
              </strong>
            ) : (
              <span key={i}>{p}</span>
            )
          );
        };

        if (line.startsWith("### ") || line.startsWith("## ")) {
          return (
            <h4 key={idx} className="pt-1 text-[14px] font-semibold text-white">
              {line.replace(/^#{2,3}\s+/, "")}
            </h4>
          );
        }
        if (line.startsWith("* ") || line.startsWith("- ")) {
          return (
            <div key={idx} className="flex gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
              <div>{renderInline(line.slice(2))}</div>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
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
                address: context.address || undefined,
                label: context.label || undefined,
                positions: context.positions,
                question,
              }
            : {
                mode: "gate",
                asset: context.asset,
                direction: context.direction,
                walletAddress: context.walletAddress || undefined,
                thesisTake: context.thesisTake || undefined,
                question,
              };

      const doFetch = () =>
        fetch("/api/ai/brief", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });

      let res: Response;
      try {
        res = await doFetch();
      } catch {
        // Automatic single retry for transient cold-start or connection drops
        await new Promise((r) => setTimeout(r, 400));
        res = await doFetch();
      }

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "Request failed");
        throw new Error(errText || `HTTP ${res.status}`);
      }

      const provider = res.headers.get("x-crux-ai-provider") || "openrouter";
      const model = res.headers.get("x-crux-ai-model") || "gemini-3.8-flash";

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
      lastContextKey.current = "";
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
          "What is the fastest falsifiable wrong-if trigger here?",
          "Compare active holders against talk-only voices.",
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
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="IC Red-Team Analyst"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[520px] flex-col border-l border-white/[0.08] bg-[#0c0d11] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#090a0e] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-[#f4f5f7]">
              <Crosshair className="h-4 w-4 text-[#38bdf8]" />
              <span>IC Red-Team Analyst</span>
            </div>
            <p className="mt-0.5 truncate text-[12px] text-[#71717a]">
              {context.title}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close Red-Team Analyst"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {exchanges.map((ex) => (
            <div key={ex.id} className="space-y-2.5">
              {ex.question && (
                <div className="ml-8 rounded-lg border border-blue-500/25 bg-blue-500/12 px-3.5 py-2 text-[13px] font-medium text-blue-100">
                  {ex.question}
                </div>
              )}
              <div className="rounded-lg border border-white/[0.07] bg-[#090a0e] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <Badge variant="cobalt">Grounded Centaur Evidence</Badge>
                  <span className="num text-[11px] text-[#71717a]">
                    {ex.streaming ? "Streaming..." : ex.model}
                  </span>
                </div>
                {ex.answer ? (
                  <FormattedBrief text={ex.answer} />
                ) : (
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                    <span>Cross-examining live Centaur data...</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {error && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
              <span>{error}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void runBrief()}
                disabled={busy}
                className="shrink-0 border-rose-500/40 text-rose-200 hover:bg-rose-500/20"
              >
                Retry
              </Button>
            </div>
          )}

          {!busy && exchanges.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[12px] font-medium text-slate-400">
                Suggested follow-ups
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void runBrief(q)}
                    className="rounded-lg border border-slate-800 bg-[#0a0f18] px-3 py-1.5 text-left text-[12px] text-slate-300 transition-colors hover:border-blue-500/50 hover:text-white cursor-pointer"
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
          className="border-t border-white/[0.08] bg-[#090a0e] p-4"
        >
          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Interrogate this thesis or book..."
              disabled={busy}
            />
            <Button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Ask Red-Team Analyst"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Social posts and web citations are isolated as untrusted data. Every figure cites live Centaur v2 records.
          </p>
        </form>
      </div>
    </div>
  );
}
