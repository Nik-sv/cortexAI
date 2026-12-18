import { useState } from "react";
import {
  ArrowRight,
  Database,
  FileSpreadsheet,
  Headphones,
  Mail,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AppLink } from "../../utils/router";

const USE_CASES = [
  {
    id: "email",
    label: "Automated Email Summarizer",
    icon: Mail,
    summary:
      "Ingest incoming inbox threads via webhook, extract action items with Groq LLM, and post crisp digests to Slack or Notion.",
    pipeline: [
      "IMAP / Webhook",
      "Groq Summarizer",
      "Priority Classifier",
      "Slack Digest",
    ],
    latency: "310ms avg",
    saved: "6 hrs / week",
    sampleVar: '{{llm.bullets}} -> "3 urgent client follow-ups detected"',
  },
  {
    id: "support",
    label: "Customer Support Agent",
    icon: Headphones,
    summary:
      "Classify support tickets, search knowledge-base docs via vector embeddings, draft replies, and escalate billing anomalies.",
    pipeline: [
      "Ticket Trigger",
      "RAG Lookup",
      "Policy Guardrail",
      "Auto Reply / Escalate",
    ],
    latency: "420ms avg",
    saved: "72% auto-resolved",
    sampleVar: "{{rag.confidence}} >= 0.88 -> send_resolution()",
  },
  {
    id: "content",
    label: "Content Pipeline",
    icon: FileSpreadsheet,
    summary:
      "Research live topics with Tavily Search, generate structured briefs, export client-ready PPTX/PDF decks, and archive to storage.",
    pipeline: [
      "Topic Prompt",
      "Tavily Search",
      "PPT / PDF Builder",
      "Download Link",
    ],
    latency: "1.4s avg",
    saved: "10x faster decks",
    sampleVar: '{{ppt.url}} -> "/api/files/deck-4821.pptx"',
  },
  {
    id: "sync",
    label: "API Data Sync",
    icon: Database,
    summary:
      "Normalize messy webhooks into strict JSON schemas, enrich records with AI tagging, and push updates to external CRMs.",
    pipeline: [
      "REST Webhook",
      "Schema Normalizer",
      "HTTP Enricher",
      "CRM Upsert",
    ],
    latency: "195ms avg",
    saved: "Zero manual CSVs",
    sampleVar: '{{crm.status}} -> "200 OK · synced 42 records"',
  },
];

export default function UseCasesSection() {
  const [selectedId, setSelectedId] = useState("email");
  const active = USE_CASES.find((u) => u.id === selectedId) || USE_CASES[0];
  const ActiveIcon = active.icon;

  return (
    <section id="use-cases" className="py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-[12px] font-mono uppercase tracking-widest text-deep-teal">
            Built For Real Teams
          </span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-normal tracking-tight text-ink-primary">
            Production workflows ready out of the box
          </h2>
          <p className="mt-3 text-[15px] text-ink-secondary">
            Switch between real-world templates to see how Cairn combines AI
            reasoning with deterministic API actions.
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-2">
          {USE_CASES.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? "bg-ink-primary text-surface-card border-ink-primary"
                    : "bg-surface-card border-border-hairline text-ink-secondary hover:text-ink-primary hover:border-deep-teal"
                }`}
              >
                <Icon
                  size={14}
                  className={isActive ? "text-surface-card" : "text-deep-teal"}
                />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Active Use Case Showcase Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-8 rounded-2xl border border-border-hairline bg-surface-card p-6 sm:p-8 shadow-[0_4px_20px_rgba(26,26,26,0.04)]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-deep-teal-container text-deep-teal flex items-center justify-center">
                    <ActiveIcon size={18} />
                  </span>
                  <h3 className="text-xl sm:text-2xl font-semibold text-ink-primary">
                    {active.label}
                  </h3>
                </div>
                <p className="text-[14.5px] text-ink-secondary leading-relaxed">
                  {active.summary}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {active.pipeline.map((step, i) => (
                    <div key={step} className="inline-flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-lg bg-alabaster border border-border-hairline text-[12px] font-medium text-ink-primary">
                        {step}
                      </span>
                      {i < active.pipeline.length - 1 && (
                        <span className="text-deep-teal text-xs font-mono">
                          →
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3 rounded-xl bg-canvas-warm border border-border-hairline p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-surface-card border border-border-hairline p-3">
                    <div className="text-[11px] text-ink-secondary">
                      Avg Latency
                    </div>
                    <div className="mt-1 text-[16px] font-semibold font-mono text-deep-teal">
                      {active.latency}
                    </div>
                  </div>
                  <div className="rounded-lg bg-surface-card border border-border-hairline p-3">
                    <div className="text-[11px] text-ink-secondary">Impact</div>
                    <div className="mt-1 text-[16px] font-semibold font-mono text-trend-up">
                      {active.saved}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg bg-surface-card border border-border-hairline px-3 py-2.5 text-[11.5px] font-mono text-ink-primary overflow-x-auto">
                  {active.sampleVar}
                </div>
                <AppLink
                  to="/workflows"
                  className="inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-medium bg-ink-primary text-surface-card hover:opacity-90 transition-opacity"
                >
                  Inspect Template in Builder
                  <ArrowRight size={14} />
                </AppLink>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
