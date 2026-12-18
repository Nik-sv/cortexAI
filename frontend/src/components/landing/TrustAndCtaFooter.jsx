import { ArrowRight, GitBranch, Lock, Zap } from "lucide-react";
import { motion } from "motion/react";
import CairnLogo from "../CairnLogo";
import { AppLink } from "../../utils/router";

const TRUST_ITEMS = [
  {
    icon: GitBranch,
    title: "DAG Execution Engine",
    description:
      "Deterministic directed acyclic graph runner with parallel branches, retries, and node-level state snapshots.",
  },
  {
    icon: Lock,
    title: "Encrypted Secrets & Auth",
    description:
      "HTTP-only Redis sessions, scoped microservice headers, and isolated server-side API credentials.",
  },
  {
    icon: Zap,
    title: "Zero-Latency Streaming UI",
    description:
      "Responsive React + Vite interface with instant code/HTML artifact previews, markdown, and live telemetry.",
  },
];

export default function TrustAndCtaFooter() {
  return (
    <>
      {/* Architecture & Security Trust Strip */}
      <section className="py-12 border-y border-border-hairline bg-canvas-warm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TRUST_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-border-hairline bg-surface-card p-5 flex items-start gap-3.5"
                >
                  <span className="w-10 h-10 rounded-lg bg-deep-teal-container text-deep-teal flex items-center justify-center shrink-0">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold text-ink-primary">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[13px] text-ink-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="py-20 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-border-hairline bg-surface-card p-8 sm:p-12 text-center shadow-[0_12px_40px_rgba(26,26,26,0.06)]"
          >
            <span className="inline-flex text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-warm-bronze-container text-on-warm-bronze-container">
              Get Started
            </span>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl font-normal tracking-tight text-ink-primary">
              Ready to build your first AI workflow?
            </h2>
            <p className="mt-3 text-[15px] text-ink-secondary max-w-xl mx-auto">
              Jump straight into the multi-agent chat workspace, design DAG
              automations, or inspect cluster telemetry in the Cairn Admin
              Console.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <AppLink
                to="/chat"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-[14px] font-medium bg-ink-primary text-surface-card hover:opacity-90 transition-opacity"
              >
                Launch App
                <ArrowRight size={16} />
              </AppLink>
              <AppLink
                to="/admin"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-[14px] font-medium text-ink-primary bg-alabaster border border-border-hairline hover:border-deep-teal transition-colors"
              >
                Open Admin Suite
              </AppLink>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-border-hairline bg-surface-card py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-[13px] text-ink-secondary">
          <div className="flex items-center gap-2.5">
            <CairnLogo className="w-5 h-5 text-deep-teal" />
            <span className="font-headline text-[18px] font-medium text-ink-primary">
              Cairn
            </span>
            <span className="text-border-hairline">·</span>
            <span>© {new Date().getFullYear()} Cairn AI Platform</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <AppLink
              to="/chat"
              className="hover:text-ink-primary transition-colors"
            >
              AI Chat
            </AppLink>
            <AppLink
              to="/workflows"
              className="hover:text-ink-primary transition-colors"
            >
              Workflows
            </AppLink>
            <AppLink
              to="/admin"
              className="hover:text-ink-primary transition-colors"
            >
              Admin
            </AppLink>
            <AppLink
              to="/login"
              className="hover:text-ink-primary transition-colors"
            >
              Log In
            </AppLink>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-ink-primary transition-colors"
            >
              GitHub
            </a>
            <a
              href="#workflow-engine"
              className="hover:text-ink-primary transition-colors"
            >
              Docs
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
