import {
  Activity,
  Bot,
  MessageSquare,
  ShieldCheck,
  Webhook,
  Workflow,
} from "lucide-react";
import { motion } from "motion/react";

const BENTO_CARDS = [
  {
    id: "chat",
    span: "lg:col-span-4",
    badge: "Streaming Workspace",
    title: "Multi-Model AI Chat",
    description:
      "Context-aware conversations with automatic LangGraph routing across Groq, DeepSeek, Gemini, Tavily Search, PPT/PDF export, and image generation.",
    icon: MessageSquare,
    iconBox: "bg-deep-teal-container text-deep-teal",
    badgeBox: "bg-deep-teal-container text-on-deep-teal-container",
    preview: (
      <div className="mt-5 flex flex-wrap gap-2">
        {[
          "Groq GPT-OSS 120B",
          "DeepSeek Coding",
          "Gemini 3.5 Flash",
          "Tavily Web",
        ].map((model) => (
          <span
            key={model}
            className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-alabaster border border-border-hairline text-ink-secondary"
          >
            {model}
          </span>
        ))}
      </div>
    ),
  },
  {
    id: "workflow",
    span: "lg:col-span-2",
    badge: "n8n-Style DAG",
    title: "Visual Workflow Automation",
    description:
      "Drag-and-drop DAG canvas with triggers, LLM nodes, conditions, webhooks, and live node execution tracing.",
    icon: Workflow,
    iconBox: "bg-warm-bronze-container text-warm-bronze",
    badgeBox: "bg-warm-bronze-container text-on-warm-bronze-container",
    preview: (
      <div className="mt-5 flex items-center gap-2 text-[11px] font-mono">
        <span className="px-2 py-1 rounded-md bg-deep-teal-container text-on-deep-teal-container">
          Trigger
        </span>
        <span className="text-ink-secondary">→</span>
        <span className="px-2 py-1 rounded-md bg-warm-bronze-container text-on-warm-bronze-container">
          LLM
        </span>
        <span className="text-ink-secondary">→</span>
        <span className="px-2 py-1 rounded-md bg-trend-up-container text-on-trend-up-container">
          Action
        </span>
      </div>
    ),
  },
  {
    id: "agents",
    span: "lg:col-span-2",
    badge: "Reusable Assistants",
    title: "Custom AI Agents",
    description:
      "Turn any saved workflow into a reusable smart assistant with pinned system prompts, tools, and Redis-backed memory.",
    icon: Bot,
    iconBox: "bg-deep-teal-container text-deep-teal",
    badgeBox: "bg-surface-subtle text-ink-secondary",
  },
  {
    id: "webhooks",
    span: "lg:col-span-2",
    badge: "Dynamic Chaining",
    title: "API & Webhook Integrations",
    description:
      "Connect external apps via HTTP requests, dynamic {{variable}} mapping, and encrypted API keys.",
    icon: Webhook,
    iconBox: "bg-warm-bronze-container text-warm-bronze",
    badgeBox: "bg-surface-subtle text-ink-secondary",
    preview: (
      <div className="mt-4 rounded-lg bg-canvas-warm border border-border-hairline px-3 py-2 text-[11px] font-mono text-deep-teal truncate">
        {`POST /hooks/crm · body: "{{agent.output}}"`}
      </div>
    ),
  },
  {
    id: "logs",
    span: "lg:col-span-2",
    badge: "Observability",
    title: "Real-Time Execution Logs",
    description:
      "Step-by-step input/output JSON inspection with millisecond latency tracking per node and microservice.",
    icon: Activity,
    iconBox: "bg-trend-up-container text-trend-up",
    badgeBox: "bg-trend-up-container text-on-trend-up-container",
    preview: (
      <div className="mt-4 flex items-center justify-between text-[11px] font-mono text-on-trend-up-container bg-trend-up-container rounded-lg px-3 py-1.5">
        <span>step_02 · llm.invoke</span>
        <span>142ms ✓</span>
      </div>
    ),
  },
  {
    id: "admin-suite",
    span: "lg:col-span-6",
    badge: "Cairn Admin Console",
    title: "Admin Governance & Analytics",
    description:
      "Role-based access control, Redis rate limits, token & credit monitoring, Razorpay billing oversight, and live cluster health across every microservice.",
    icon: ShieldCheck,
    iconBox: "bg-deep-teal-container text-deep-teal",
    badgeBox: "bg-deep-teal-container text-on-deep-teal-container",
    preview: (
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { k: "Services", v: "5/5 Online" },
          { k: "Rate Limiter", v: "Redis Active" },
          { k: "Auth & RBAC", v: "Session Guard" },
          { k: "Billing", v: "Credits + Plans" },
        ].map((item) => (
          <div
            key={item.k}
            className="rounded-xl bg-alabaster border border-border-hairline px-3 py-2.5"
          >
            <div className="text-[11px] text-ink-secondary">{item.k}</div>
            <div className="mt-0.5 text-[13px] font-semibold text-ink-primary">
              {item.v}
            </div>
          </div>
        ))}
      </div>
    ),
  },
];

export default function ServicesBentoGrid() {
  return (
    <section id="features" className="py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-[12px] font-mono uppercase tracking-widest text-deep-teal">
            Platform Capabilities
          </span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-normal tracking-tight text-ink-primary">
            One unified stack for AI chat, agents, and automation.
          </h2>
          <p className="mt-3 text-[15.5px] text-ink-secondary leading-relaxed">
            Built on the same calm Cairn interface with a microservices gateway,
            Redis rate-limiting, MongoDB persistence, and real-time artifact
            rendering.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          {BENTO_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.article
                key={card.id}
                id={card.id === "admin-suite" ? "admin-suite" : undefined}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className={`${card.span} rounded-2xl border border-border-hairline bg-surface-card p-6 hover:border-deep-teal transition-colors shadow-[0_2px_12px_rgba(26,26,26,0.03)]`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.iconBox}`}
                  >
                    <Icon size={18} />
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${card.badgeBox}`}
                  >
                    {card.badge}
                  </span>
                </div>

                <h3 className="mt-5 text-[17.5px] font-semibold text-ink-primary tracking-tight">
                  {card.title}
                </h3>
                <p className="mt-2 text-[13.5px] text-ink-secondary leading-relaxed">
                  {card.description}
                </p>

                {card.preview}
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
