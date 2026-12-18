import { useState } from "react";
import { Loader2, Send, X } from "lucide-react";

export function StatusBadge({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-surface-subtle text-ink-secondary border-border-hairline",
    success: "bg-[#6CA93E] text-white border-transparent",
    teal: "bg-deep-teal text-white border-transparent",
    warning: "bg-[#E29D28] text-white border-transparent",
    danger: "bg-trend-down-container text-on-trend-down-container border-transparent",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
        tones[tone] || tones.neutral
      }`}
    >
      {children}
    </span>
  );
}

export function StudioModal({ open, onClose, title, subtitle, maxWidth = "max-w-lg", children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div
        className={`w-full ${maxWidth} bg-surface-card border border-border-hairline rounded-xl shadow-[0_14px_40px_rgba(26,26,26,0.14)] flex flex-col max-h-[90vh] overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-border-hairline flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-semibold text-ink-primary">{title}</h3>
            {subtitle && <p className="text-[12.5px] text-ink-secondary mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-subtle cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-5 overflow-y-auto scrollbar-calm">{children}</div>
      </div>
    </div>
  );
}

export function TestPlaygroundModal({ open, onClose, title, onRun }) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || running) return;
    setError("");
    const nextHistory = [...messages, { role: "user", content: trimmed }];
    setMessages(nextHistory);
    setPrompt("");
    setRunning(true);
    try {
      const res = await onRun({ prompt: trimmed, history: messages });
      setMessages([
        ...nextHistory,
        {
          role: "assistant",
          content: res.answer || "",
          meta: {
            model: res.model,
            sources: res.sources || [],
            usage: res.usage,
          },
        },
      ]);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Test run failed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <StudioModal
      open={open}
      onClose={onClose}
      title={`Test ${title}`}
      subtitle="Run a live conversation against the configured model, tools, and knowledge bases."
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col gap-3">
        <div className="h-72 overflow-y-auto scrollbar-calm bg-alabaster border border-border-hairline rounded-lg p-3 flex flex-col gap-3">
          {messages.length === 0 ? (
            <p className="text-[13px] text-ink-secondary m-auto">
              Send a message below to test retrieval and response generation.
            </p>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg text-[13px] ${
                  m.role === "user"
                    ? "bg-deep-teal text-white self-end max-w-[85%]"
                    : "bg-surface-card border border-border-hairline text-ink-primary self-start max-w-[92%]"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.meta && (
                  <div className="mt-2 pt-2 border-t border-border-hairline text-[11px] text-ink-secondary flex flex-wrap gap-3">
                    <span>Model: {m.meta.model || "default"}</span>
                    <span>KB Hits: {m.meta.sources?.length || 0}</span>
                    {m.meta.usage && (
                      <span>
                        Tokens: {m.meta.usage.totalTokens || 0} · {m.meta.usage.durationMs || 0}ms
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {error && (
          <div className="text-[12.5px] text-trend-down bg-trend-down-container px-3 py-2 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask something..."
            className="flex-1 px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13.5px] text-ink-primary outline-none focus:border-deep-teal"
          />
          <button
            type="submit"
            disabled={running || !prompt.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium disabled:opacity-50 cursor-pointer"
          >
            {running ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Send
          </button>
        </form>
      </div>
    </StudioModal>
  );
}
