import { useState } from "react";
import {
  Bot,
  Code2,
  FileText,
  Globe,
  ImageIcon,
  Presentation,
  ShieldCheck,
  Sliders,
} from "lucide-react";

const ICON_MAP = {
  chat: Bot,
  search: Globe,
  coding: Code2,
  imageAnalyzer: ImageIcon,
  pdf: FileText,
  ppt: Presentation,
};

export default function AgentsTab({ agentConfig }) {
  const baseAgents = agentConfig?.agents || [];
  const [overrides, setOverrides] = useState({});

  const toggleAgent = (id) => {
    setOverrides((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        enabled: prev[id]?.enabled === undefined ? false : !prev[id].enabled,
      },
    }));
  };

  const updateRate = (id, rateLimit) => {
    setOverrides((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        rateLimit,
      },
    }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-semibold text-ink-primary">
            Models &amp; Agent Routing
          </h2>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            Configured LangGraph pipelines, credit pricing, and per-minute rate limits.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[12px] font-medium bg-deep-teal-container text-on-deep-teal-container px-3 py-1.5 rounded-full">
          <ShieldCheck size={14} />
          {baseAgents.filter((a) => a.ready).length}/{baseAgents.length} Models Keyed
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {baseAgents.map((agent) => {
          const Icon = ICON_MAP[agent.id] || Bot;
          const state = overrides[agent.id] || {};
          const enabled = state.enabled ?? true;
          const rateLimit = state.rateLimit ?? agent.rateLimit;

          return (
            <div
              key={agent.id}
              className={`bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] transition-opacity ${
                enabled ? "" : "opacity-65"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-deep-teal-container text-deep-teal flex items-center justify-center shrink-0">
                    <Icon size={18} />
                  </div>
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-ink-primary">
                      {agent.name}
                    </h3>
                    <span className="font-mono text-[11.5px] text-ink-secondary">
                      {agent.provider}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleAgent(agent.id)}
                  className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium cursor-pointer transition ${
                    enabled
                      ? "bg-trend-up-container text-on-trend-up-container"
                      : "bg-surface-subtle text-ink-secondary"
                  }`}
                >
                  {enabled ? "Active" : "Standby"}
                </button>
              </div>

              <div className="mt-4 p-3 rounded-lg bg-canvas-warm border border-border-subtle flex flex-col gap-1.5 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">Model</span>
                  <span className="font-mono text-ink-primary">{agent.model}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">Credit Cost</span>
                  <span className="font-mono text-warm-bronze font-medium">
                    {agent.creditCost} cr / call
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">API Key</span>
                  <span
                    className={`font-mono ${
                      agent.ready ? "text-trend-up" : "text-warm-bronze"
                    }`}
                  >
                    {agent.ready ? "Configured" : "Fallback"}
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[12px] text-ink-secondary mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Sliders size={12} className="text-deep-teal" />
                    Rate Limit
                  </span>
                  <span className="font-mono text-ink-primary">
                    {rateLimit} req/min
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={rateLimit}
                  onChange={(e) => updateRate(agent.id, Number(e.target.value))}
                  className="w-full accent-[#135E5B] cursor-pointer"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
