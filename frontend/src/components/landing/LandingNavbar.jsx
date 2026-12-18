import { useState } from "react";
import { ArrowRight, Menu, Moon, Sun, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import CairnLogo from "../CairnLogo";
import { AppLink } from "../../utils/router";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "AI Chat", href: "#showcase" },
  { label: "Workflow Builder", href: "#workflow-engine" },
  { label: "Services", href: "#use-cases" },
  { label: "Admin Suite", href: "#admin-suite" },
];

export default function LandingNavbar({ darkMode, onToggleDarkMode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border-hairline bg-alabaster/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <AppLink to="/" className="flex items-center gap-2.5 group shrink-0">
          <CairnLogo className="w-6 h-6 text-deep-teal shrink-0" />
          <span className="font-headline text-[22px] leading-7 font-medium tracking-[-0.15px] text-ink-primary">
            Cairn
          </span>
          <span className="hidden sm:inline-flex text-[11px] font-medium bg-warm-bronze-container text-on-warm-bronze-container px-2.5 py-0.5 rounded-full">
            AI Suite
          </span>
        </AppLink>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 bg-surface-card border border-border-hairline rounded-full px-1.5 py-1 shadow-[0_1px_4px_rgba(26,26,26,0.03)]"
        >
          {NAV_LINKS.map((link) => (
            <AppLink
              key={link.href}
              to={link.href}
              className="px-3.5 py-1 rounded-full text-[13px] font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors"
            >
              {link.label}
            </AppLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Toggle color theme"
            onClick={onToggleDarkMode}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-hairline hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <AppLink
            to="/studio"
            className="px-3.5 py-2 rounded-lg text-[13px] font-medium text-deep-teal bg-deep-teal-container border border-deep-teal/20 hover:opacity-90 transition-opacity"
          >
            AI Studio
          </AppLink>

          <AppLink
            to="/login"
            className="px-3.5 py-2 rounded-lg text-[13px] font-medium text-ink-primary bg-surface-card border border-border-hairline hover:bg-surface-subtle transition-colors"
          >
            Log In
          </AppLink>

          <AppLink
            to="/chat"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-medium bg-ink-primary text-surface-card hover:opacity-90 transition-opacity"
          >
            Try Live Demo
            <ArrowRight size={14} />
          </AppLink>
        </div>

        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            aria-label="Toggle color theme"
            onClick={onToggleDarkMode}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-hairline cursor-pointer"
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-card border border-border-hairline text-ink-primary hover:bg-surface-subtle cursor-pointer"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-border-hairline bg-surface-card overflow-hidden"
          >
            <div className="px-4 py-4 flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <AppLink
                  key={link.href}
                  to={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-[14px] font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors"
                >
                  {link.label}
                </AppLink>
              ))}
              <div className="h-px bg-border-hairline my-2" />
              <div className="grid grid-cols-2 gap-2.5">
                <AppLink
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center py-2.5 rounded-lg text-[13px] font-medium text-ink-primary bg-alabaster border border-border-hairline"
                >
                  Log In
                </AppLink>
                <AppLink
                  to="/chat"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[13px] font-medium bg-ink-primary text-surface-card"
                >
                  Get Started
                  <ArrowRight size={14} />
                </AppLink>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
