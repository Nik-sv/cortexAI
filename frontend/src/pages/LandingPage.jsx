import { useState } from "react";
import LandingNavbar from "../components/landing/LandingNavbar";
import HeroShowcase from "../components/landing/HeroShowcase";
import ServicesBentoGrid from "../components/landing/ServicesBentoGrid";
import WorkflowDeepDive from "../components/landing/WorkflowDeepDive";
import UseCasesSection from "../components/landing/UseCasesSection";
import TrustAndCtaFooter from "../components/landing/TrustAndCtaFooter";

export default function LandingPage() {
  const [darkMode, setDarkMode] = useState(false);

  return (
    <div
      className={`min-h-screen bg-alabaster text-ink-primary overflow-x-clip ${
        darkMode ? "dark-theme" : ""
      }`}
    >
      <LandingNavbar
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      />
      <main>
        <HeroShowcase />
        <ServicesBentoGrid />
        <WorkflowDeepDive />
        <UseCasesSection />
        <TrustAndCtaFooter />
      </main>
    </div>
  );
}
