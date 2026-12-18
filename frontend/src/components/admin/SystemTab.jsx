import { useState } from "react";
import { AlertTriangle, CheckCircle2, Server, Terminal } from "lucide-react";

export default function SystemTab({ overview, onRefresh }) {
  const integrations = overview?.agent?.integrations || {};
  const services = overview?.services || [];
  const [command, setCommand] = useState("");
  const [logs, setLogs] = useState([
    {
      type: "sys",
      text: "Cairn Operations Console v2.4 ready. Type 'help' for commands.",
    },
  ]);

  const integrationRows = [
    { key: "groq", label: "Groq Inference (gpt-oss-120b)", active: integrations.groq },
    { key: "google", label: "Google Gemini (3.5-flash-lite)", active: integrations.google },
    { key: "openrouter", label: "OpenRouter (deepseek-chat)", active: integrations.openrouter },
    { key: "tavily", label: "Tavily Web Search Engine", active: integrations.tavily },
    {
      key: "s3",
      label: "AWS S3 Storage (falls back to local uploads/)",
      active: integrations.s3,
      optional: true,
    },
    {
      key: "qdrant",
      label: "Qdrant Vector DB (PDF RAG)",
      active: integrations.qdrant,
      optional: true,
    },
    {
      key: "razorpay",
      label: "Razorpay Billing Gateway",
      active: overview?.billing?.razorpayConfigured,
      optional: true,
    },
  ];

  const runCommand = async (e) => {
    e.preventDefault();
    const cmd = command.trim().toLowerCase();
    if (!cmd) return;
    setCommand("");

    const push = (text, type = "out") =>
      setLogs((prev) => [...prev, { type: "cmd", text: `> ${cmd}` }, { type, text }]);

    if (cmd === "clear") {
      setLogs([]);
      return;
    }
    if (cmd === "help") {
      push("Commands: help | mesh | integrations | refresh | uptime | clear");
      return;
    }
    if (cmd === "mesh") {
      const summary = services
        .map((s) => `${s.name} (:${s.port}) => ${s.status} [${s.latencyMs}ms]`)
        .join(" | ");
      push(summary || "No service probe data.");
      return;
    }
    if (cmd === "integrations") {
      const summary = integrationRows
        .map((r) => `${r.key}:${r.active ? "READY" : "PLACEHOLDER"}`)
        .join(" | ");
      push(summary);
      return;
    }
    if (cmd === "uptime") {
      push(
        `Gateway uptime: ${overview?.uptimeSeconds ?? 0}s | Timestamp: ${
          overview?.timestamp || "n/a"
        }`
      );
      return;
    }
    if (cmd === "refresh") {
      await onRefresh?.();
      push("Telemetry probe refreshed from gateway.");
      return;
    }

    push(`Unknown command '${cmd}'. Type 'help' for available commands.`, "err");
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Service Cluster Strip */}
      <div className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Server size={16} className="text-deep-teal" />
            <h2 className="text-[15px] font-semibold text-ink-primary">
              Microservice Cluster Health
            </h2>
          </div>
          <span className="font-mono text-[12px] text-ink-secondary">
            Live Gateway Probe
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="px-3.5 py-2.5 rounded-lg bg-canvas-warm border border-border-subtle flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    svc.status === "online"
                      ? "bg-trend-up"
                      : svc.status === "degraded"
                      ? "bg-warm-bronze"
                      : "bg-trend-down"
                  }`}
                />
                <span className="text-[13px] font-medium text-ink-primary truncate">
                  {svc.name}
                </span>
              </div>
              <span className="font-mono text-[11.5px] text-ink-secondary shrink-0">
                :{svc.port} · {svc.latencyMs}ms
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-ink-primary">
              API Keys &amp; Integration Diagnostics
            </h3>
            <p className="text-[12.5px] text-ink-secondary mt-0.5">
              Environment readiness across providers, storage, and billing.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {integrationRows.map((row) => (
              <div
                key={row.key}
                className="px-3.5 py-2.5 rounded-lg bg-canvas-warm border border-border-subtle flex items-center justify-between gap-3"
              >
                <span className="text-[13px] text-ink-primary">{row.label}</span>
                {row.active ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-trend-up">
                    <CheckCircle2 size={13} />
                    Configured
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-warm-bronze">
                    <AlertTriangle size={13} />
                    {row.optional ? "Fallback" : "Placeholder"}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-6 bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal size={15} className="text-deep-teal" />
              <h3 className="text-[15px] font-semibold text-ink-primary">
                System Logs &amp; Console
              </h3>
            </div>
            <span className="font-mono text-[11px] text-ink-secondary">
              INTERACTIVE
            </span>
          </div>

          <div className="flex-1 min-h-[220px] max-h-[280px] overflow-y-auto rounded-lg bg-canvas-warm border border-border-subtle p-3.5 font-mono text-[12px] flex flex-col gap-1.5 scrollbar-calm">
            {logs.map((entry, idx) => (
              <div
                key={idx}
                className={
                  entry.type === "cmd"
                    ? "text-deep-teal font-medium"
                    : entry.type === "err"
                    ? "text-trend-down"
                    : entry.type === "sys"
                    ? "text-ink-secondary"
                    : "text-ink-primary"
                }
              >
                {entry.text}
              </div>
            ))}
          </div>

          <form onSubmit={runCommand} className="flex gap-2">
            <input
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Type command (mesh, integrations, refresh, help)..."
              className="flex-1 px-3 py-2 rounded-lg bg-canvas-warm border border-border-subtle font-mono text-[12.5px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-ink-primary text-surface-card text-[12.5px] font-medium hover:opacity-90 cursor-pointer"
            >
              Run
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
