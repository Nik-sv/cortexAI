import { useState } from "react";
import {
  Braces,
  CheckCircle2,
  GitBranch,
  Play,
  Terminal,
} from "lucide-react";
import { motion } from "motion/react";

const ENGINE_STEPS = [
  {
    step: "01",
    title: "Drag & Connect Nodes",
    description:
      "Snap triggers, multi-model LLM nodes, conditional routers, and HTTP actions onto an infinite DAG canvas.",
    icon: GitBranch,
    highlightNode: 0,
    consoleLine:
      'dag.connect("webhook_trigger", "llm_reasoner").then("http_dispatch")',
  },
  {
    step: "02",
    title: "Configure Logic & Variables",
    description:
      "Chain outputs dynamically with {{node.output}} expressions, JSON schemas, and secret environment keys.",
    icon: Braces,
    highlightNode: 1,
    consoleLine:
      'resolve("{{llm_reasoner.summary}}") -> "Customer refund approved ($49)"',
  },
  {
    step: "03",
    title: "Run, Trace & Scale",
    description:
      "Execute runs with live green/red node highlighting, millisecond timing telemetry, and inspectable JSON logs.",
    icon: Terminal,
    highlightNode: 2,
    consoleLine:
      "[PASS] 3/3 nodes · 246ms · exit 0 · output persisted to MongoDB",
  },
];

const FLOW_NODES = [
  {
    name: "1. Webhook Trigger",
    detail: "POST /hooks/support-ticket",
    status: "PASSED · 11ms",
  },
  {
    name: "2. LLM Classifier Node",
    detail: "prompt: {{trigger.body.message}}",
    status: "PASSED · 148ms",
  },
  {
    name: "3. Action & Response",
    detail: "HTTP POST + Stream to User",
    status: "PASSED · 87ms",
  },
];

export default function WorkflowDeepDive() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section
      id="workflow-engine"
      className="py-20 sm:py-24 border-y border-border-hairline bg-canvas-warm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: 3-Step Explanation */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div>
              <span className="text-[12px] font-mono uppercase tracking-widest text-deep-teal">
                Execution Architecture
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-normal tracking-tight text-ink-primary">
                How the Workflow Engine Works
              </h2>
              <p className="mt-3 text-[15px] text-ink-secondary leading-relaxed">
                From prompt to production pipeline in three deterministic
                steps. Click any step to inspect how data flows across nodes.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {ENGINE_STEPS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeStep === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`text-left rounded-xl p-4 sm:p-5 border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-surface-card border-deep-teal shadow-[0_4px_16px_rgba(19,94,91,0.08)]"
                        : "bg-surface-card/70 border-border-hairline hover:border-ink-secondary/40"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? "bg-deep-teal-container text-deep-teal"
                            : "bg-surface-subtle text-ink-secondary"
                        }`}
                      >
                        <Icon size={17} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-deep-teal font-medium">
                            STEP {item.step}
                          </span>
                          <h3 className="text-[15.5px] font-semibold text-ink-primary">
                            {item.title}
                          </h3>
                        </div>
                        <p className="mt-1.5 text-[13.5px] text-ink-secondary leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Animated Visual Flow Diagram */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6 rounded-2xl border border-border-hairline bg-surface-card p-5 sm:p-6 shadow-[0_12px_36px_rgba(26,26,26,0.06)] relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-border-subtle">
              <div className="flex items-center gap-2 text-[12px] font-mono text-ink-primary font-medium">
                <Play size={13} className="text-deep-teal" />
                Live DAG Execution Trace
              </div>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-trend-up-container text-on-trend-up-container">
                246ms total
              </span>
            </div>

            <div className="py-5 flex flex-col gap-2.5 relative">
              {FLOW_NODES.map((node, idx) => {
                const isSelected = ENGINE_STEPS[activeStep].highlightNode === idx;
                return (
                  <div key={node.name} className="flex flex-col items-center">
                    <div
                      className={`w-full rounded-xl border p-4 transition-colors ${
                        isSelected
                          ? "bg-deep-teal-container/45 border-deep-teal"
                          : "bg-alabaster border-border-hairline"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold text-ink-primary">
                          {node.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-trend-up">
                          <CheckCircle2 size={12} />
                          {node.status}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[12px] font-mono text-ink-secondary">
                        {node.detail}
                      </div>
                    </div>

                    {idx < FLOW_NODES.length - 1 && (
                      <div className="h-5 w-px bg-border-hairline relative">
                        <motion.span
                          className="absolute -left-[3px] w-2 h-2 rounded-full bg-deep-teal"
                          animate={{ top: [0, 14, 0] }}
                          transition={{
                            duration: 1.4,
                            repeat: Infinity,
                            delay: idx * 0.3,
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-canvas-warm border border-border-hairline p-3.5 font-mono text-[11.5px] text-deep-teal overflow-x-auto">
              <span className="text-ink-secondary">$ </span>
              {ENGINE_STEPS[activeStep].consoleLine}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
