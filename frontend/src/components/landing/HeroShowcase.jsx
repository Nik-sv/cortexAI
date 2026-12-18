import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Code2,
  Cpu,
  Globe,
  MessageSquare,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import CairnLogo from "../CairnLogo";
import { AppLink } from "../../utils/router";

const SHOWCASE_TABS = [
  { id: "chat", label: "AI Chat Interface", icon: MessageSquare },
  { id: "workflow", label: "Visual Workflow Canvas", icon: Workflow },
  { id: "admin", label: "Admin Control Panel", icon: ShieldCheck },
];

function ChatShowcaseTab() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[230px_1fr] min-h-[380px] text-left bg-alabaster">
      {/* Mini Cairn Sidebar matching SideBar.jsx */}
      <div className="hidden lg:flex flex-col justify-between border-r border-border-hairline bg-surface-card p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CairnLogo className="w-5 h-5 text-deep-teal" />
              <span className="font-headline text-[18px] font-medium text-ink-primary">
                Cairn
              </span>
            </div>
            <span className="text-[10.5px] font-medium bg-warm-bronze-container text-on-warm-bronze-container px-2 py-0.5 rounded-full">
              pro
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-ink-primary text-surface-card text-[12px] font-medium text-center">
            + New Chat
          </div>

          <div className="pt-1 flex flex-col gap-1">
            <span className="text-[11px] font-medium text-ink-secondary px-1">
              Today
            </span>
            <div className="px-2.5 py-1.5 rounded-lg bg-surface-subtle text-[12.5px] font-medium text-ink-primary truncate">
              Build Billing Webhook
            </div>
            <div className="px-2.5 py-1.5 rounded-lg text-[12.5px] text-ink-secondary truncate">
              Q4 Launch Deck (.pptx)
            </div>
            <div className="px-2.5 py-1.5 rounded-lg text-[12.5px] text-ink-secondary truncate">
              Competitor Search Brief
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-border-hairline flex items-center justify-between text-[11.5px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-deep-teal" />
            Cairn Auto
          </span>
          <span className="font-mono text-ink-primary">98 credits</span>
        </div>
      </div>

      {/* Mini Chat Area matching Nav.jsx + MessageList.jsx + ChatInput.jsx */}
      <div className="p-4 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-hairline">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { name: "Cairn Auto", active: false },
                { name: "DeepSeek Coder", active: true },
                { name: "Web Intelligence", active: false },
                { name: "Deck Builder", active: false },
              ].map((pill) => (
                <span
                  key={pill.name}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium border ${
                    pill.active
                      ? "bg-deep-teal-container border-deep-teal/30 text-on-deep-teal-container"
                      : "bg-surface-card border-border-hairline text-ink-secondary"
                  }`}
                >
                  {pill.active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-deep-teal" />
                  )}
                  {pill.name}
                </span>
              ))}
            </div>
            <span className="font-mono text-[11px] text-deep-teal">
              118ms TTFT
            </span>
          </div>

          <div className="flex justify-end">
            <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-ink-primary text-surface-card text-[13px]">
              Create an Express webhook handler that verifies signatures and
              triggers our workflow pipeline.
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl bg-surface-card border border-border-hairline p-4">
            <div className="flex items-center justify-between text-[11.5px] text-ink-secondary">
              <span className="inline-flex items-center gap-1.5 text-deep-teal font-medium">
                <Code2 size={14} />
                DeepSeek Coder · Artifact Ready
              </span>
              <span className="font-mono text-trend-up bg-trend-up-container px-2 py-0.5 rounded-full text-[10.5px]">
                Verified
              </span>
            </div>
            <pre className="rounded-lg bg-canvas-warm border border-border-hairline p-3 text-[11.5px] sm:text-[12px] font-mono text-ink-primary overflow-x-auto leading-relaxed">
{`app.post("/webhook/events", verifyHmac, async (req, res) => {
  const run = await workflowEngine.trigger("lead-router", req.body);
  return res.status(202).json({ runId: run.id, status: "queued" });
});`}
            </pre>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {[
                "Add retry middleware",
                "Generate OpenAPI spec",
                "Export to Workflow node",
              ].map((chip) => (
                <span
                  key={chip}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-surface-subtle border border-border-hairline text-ink-secondary"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-card border border-border-hairline px-3.5 py-2.5">
          <span className="text-[12.5px] text-ink-secondary truncate">
            What are we building today? Attach PDF, image, or prompt...
          </span>
          <span className="w-7 h-7 rounded-lg bg-ink-primary text-surface-card flex items-center justify-center shrink-0">
            <Send size={13} />
          </span>
        </div>
      </div>
    </div>
  );
}

const CANVAS_NODES = [
  {
    id: "input",
    title: "Chat Input",
    sub: "Trigger · Webhook / Prompt",
    icon: MessageSquare,
    badgeClass: "bg-deep-teal-container text-on-deep-teal-container",
    metric: "12ms",
  },
  {
    id: "agent",
    title: "AI Agent (LLM)",
    sub: "Groq · JSON Structured",
    icon: Bot,
    badgeClass: "bg-warm-bronze-container text-on-warm-bronze-container",
    metric: "184ms",
  },
  {
    id: "http",
    title: "HTTP Request",
    sub: "POST /crm/leads · {{agent.out}}",
    icon: Globe,
    badgeClass: "bg-surface-subtle text-ink-primary",
    metric: "96ms",
  },
  {
    id: "output",
    title: "Output",
    sub: "Stream Response + Log",
    icon: CheckCircle2,
    badgeClass: "bg-trend-up-container text-on-trend-up-container",
    metric: "200 OK",
  },
];

function WorkflowShowcaseTab() {
  return (
    <div className="min-h-[380px] p-4 sm:p-6 flex flex-col justify-between gap-5 text-left relative overflow-hidden bg-canvas-warm">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(rgba(110,109,106,0.28) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-full bg-trend-up-container text-on-trend-up-container text-[11.5px] font-mono inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-trend-up" />
            DAG Run #4821 · Passed
          </span>
          <span className="text-[12px] text-ink-secondary font-mono">
            4 nodes · 292ms total
          </span>
        </div>
        <AppLink
          to="/workflows"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-primary text-surface-card text-[12px] font-medium hover:opacity-90 transition-opacity"
        >
          <Play size={12} />
          Open Canvas
        </AppLink>
      </div>

      {/* Node Graph with Animated SVG Connectors */}
      <div className="relative my-auto py-4">
        <svg
          className="hidden lg:block absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-16 pointer-events-none"
          viewBox="0 0 1000 80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 130 40 C 210 40, 220 40, 310 40 M 430 40 C 510 40, 520 40, 610 40 M 730 40 C 810 40, 820 40, 900 40"
            fill="none"
            stroke="#D5D5CE"
            strokeWidth="2.5"
          />
          <motion.path
            d="M 130 40 C 210 40, 220 40, 310 40 M 430 40 C 510 40, 520 40, 610 40 M 730 40 C 810 40, 820 40, 900 40"
            fill="none"
            stroke="#135E5B"
            strokeWidth="2.5"
            strokeDasharray="10 10"
            animate={{ strokeDashoffset: [40, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
          />
        </svg>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CANVAS_NODES.map((node, i) => {
            const Icon = node.icon;
            return (
              <motion.div
                key={node.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-xl bg-surface-card border border-border-hairline p-4 shadow-[0_2px_10px_rgba(26,26,26,0.05)]"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${node.badgeClass}`}
                  >
                    <Icon size={15} />
                  </span>
                  <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-surface-subtle text-ink-secondary">
                    {node.metric}
                  </span>
                </div>
                <div className="text-[13.5px] font-semibold text-ink-primary">
                  {node.title}
                </div>
                <div className="mt-1 text-[11.5px] font-mono text-ink-secondary truncate">
                  {node.sub}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="relative rounded-xl bg-surface-card border border-border-hairline px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono">
        <span className="text-ink-secondary truncate">
          <span className="text-deep-teal font-semibold">trace:</span>{" "}
          {`{"intent":"lead_capture","confidence":0.98,"synced":true}`}
        </span>
        <span className="text-trend-up font-medium">All nodes healthy</span>
      </div>
    </div>
  );
}

function AdminShowcaseTab() {
  const kpis = [
    { label: "Total Requests", value: "148.2K", delta: "+18.4%" },
    { label: "Token Throughput", value: "42.9M", delta: "+11.2%" },
    { label: "Cluster Uptime", value: "99.98%", delta: "5/5 online" },
    { label: "Active Agents", value: "24", delta: "0 errors" },
  ];

  const bars = [
    { name: "Groq GPT-OSS", pct: 84, color: "bg-deep-teal" },
    { name: "DeepSeek Coding", pct: 68, color: "bg-warm-bronze" },
    { name: "Gemini 3.5 Flash", pct: 52, color: "bg-ink-primary" },
  ];

  return (
    <div className="min-h-[380px] p-4 sm:p-6 flex flex-col justify-between gap-5 text-left bg-canvas-warm">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl bg-surface-card border border-border-subtle p-3.5"
          >
            <div className="text-[11.5px] text-ink-secondary">{kpi.label}</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[19px] font-semibold text-ink-primary tabular-nums">
                {kpi.value}
              </span>
              <span className="text-[11px] font-mono text-trend-up bg-trend-up-container px-1.5 py-0.5 rounded">
                {kpi.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-surface-card border border-border-subtle p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-ink-primary">
            <span className="inline-flex items-center gap-1.5">
              <Cpu size={14} className="text-deep-teal" />
              Token Usage by Model
            </span>
            <span className="text-[11px] font-mono text-ink-secondary">
              Last 24h
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {bars.map((bar) => (
              <div key={bar.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-ink-primary font-medium">{bar.name}</span>
                  <span className="font-mono text-ink-secondary">
                    {bar.pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar.color}`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-surface-card border border-border-subtle p-4 flex flex-col gap-2.5 font-mono text-[11.5px]">
          <div className="flex items-center justify-between text-ink-secondary pb-1.5 border-b border-border-subtle">
            <span className="inline-flex items-center gap-1.5 text-ink-primary font-sans font-medium text-[12.5px]">
              <Terminal size={13} className="text-deep-teal" />
              Live Execution Stream
            </span>
            <Activity size={13} className="text-trend-up" />
          </div>
          <div className="text-deep-teal">
            [200] POST /api/agent/chat · coding · 142ms
          </div>
          <div className="text-ink-primary">
            [200] DAG run #4821 · email-summary · 218ms
          </div>
          <div className="text-warm-bronze">
            [200] GET /api/files/ppt-179744.pptx · 14ms
          </div>
          <div className="text-ink-secondary">
            [OK] Redis rate-limit check · 18/20 remaining
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroShowcase() {
  const [activeTab, setActiveTab] = useState("chat");

  return (
    <section
      id="showcase"
      className="relative pt-14 pb-20 sm:pt-20 sm:pb-24 overflow-hidden"
    >
      {/* Subtle Architectural Grid + Soft Warm Teal Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(26,26,26,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.04) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage:
              "radial-gradient(ellipse 75% 60% at 50% 20%, black, transparent)",
          }}
        />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[680px] h-[320px] rounded-full bg-deep-teal/10 blur-[110px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-deep-teal-container border border-deep-teal/20 text-[12px] font-medium text-on-deep-teal-container"
        >
          <span className="w-2 h-2 rounded-full bg-deep-teal animate-pulse" />
          <Sparkles size={13} className="text-deep-teal" />
          <span>New: Visual AI Workflow Builder (n8n-style)</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="mt-6 font-display text-4xl sm:text-6xl lg:text-[64px] font-normal tracking-[-0.02em] leading-[1.08] text-ink-primary max-w-4xl mx-auto"
        >
          Chat with AI.{" "}
          <span className="italic text-deep-teal">Automate Everything.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mt-5 text-[15.5px] sm:text-[17.5px] text-ink-secondary max-w-2xl mx-auto leading-relaxed"
        >
          Converse with multi-model AI agents, orchestrate drag-and-drop
          automation workflows, and monitor tokens, logs, and billing from one
          calm unified Cairn control plane.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <AppLink
            to="/chat"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-[14px] font-medium bg-ink-primary text-surface-card hover:opacity-90 transition-opacity shadow-[0_6px_20px_rgba(26,26,26,0.12)]"
          >
            Launch Workspace
            <ArrowRight size={16} />
          </AppLink>
          <AppLink
            to="/workflows"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-[14px] font-medium text-ink-primary bg-surface-card border border-border-hairline hover:border-deep-teal transition-colors"
          >
            <Workflow size={16} className="text-deep-teal" />
            Explore Workflows
          </AppLink>
        </motion.div>

        {/* Interactive Browser Showcase Frame */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.2 }}
          className="mt-14 max-w-5xl mx-auto rounded-2xl border border-border-hairline bg-surface-card shadow-[0_18px_50px_rgba(26,26,26,0.08)] overflow-hidden"
        >
          {/* Browser Chrome + Tab Switcher */}
          <div className="px-4 py-3 border-b border-border-hairline bg-surface-card flex flex-wrap items-center justify-between gap-3">
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-border-hairline" />
              <span className="w-2.5 h-2.5 rounded-full bg-border-hairline" />
              <span className="w-2.5 h-2.5 rounded-full bg-border-hairline" />
            </div>

            <div className="flex flex-wrap items-center gap-1 mx-auto sm:mx-0 bg-alabaster border border-border-hairline rounded-lg p-1">
              {SHOWCASE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-surface-card text-ink-primary border border-border-hairline shadow-xs"
                        : "text-ink-secondary hover:text-ink-primary border border-transparent"
                    }`}
                  >
                    <Icon
                      size={13}
                      className={isActive ? "text-deep-teal" : ""}
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline-flex text-[11px] font-mono text-ink-secondary">
              cairn.local/{activeTab}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === "chat" && <ChatShowcaseTab />}
              {activeTab === "workflow" && <WorkflowShowcaseTab />}
              {activeTab === "admin" && <AdminShowcaseTab />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
