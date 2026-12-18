import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronsUpDown,
  CreditCard,
  GitBranch,
  Key,
  LayoutDashboard,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Shield,
  Sun,
  Terminal,
  Users,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminOverview } from "../../features/adminApi";
import { setUserdata } from "../../redux/userSlice";
import CairnLogo from "../CairnLogo";
import OverviewTab from "./OverviewTab";
import AgentsTab from "./AgentsTab";
import UsersTab from "./UsersTab";
import BillingTab from "./BillingTab";
import SystemTab from "./SystemTab";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "usage", label: "Live Usage", icon: Activity },
      { id: "billing", label: "Revenue & Billing", icon: CreditCard },
    ],
  },
  {
    title: "AI Management",
    items: [
      { id: "agents", label: "Models & Routing", icon: GitBranch },
      { id: "safety", label: "Safety & Guardrails", icon: Shield, dot: true },
    ],
  },
  {
    title: "Operations",
    items: [
      { id: "users", label: "Users & Roles", icon: Users },
      { id: "system", label: "API Keys & Logs", icon: Key },
      { id: "logs", label: "System Logs", icon: Terminal },
    ],
  },
];

export default function AdminPanel({ darkMode, onToggleDarkMode, onExit }) {
  const [activeNav, setActiveNav] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [consoleSearch, setConsoleSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load gateway telemetry. Sign in to view live records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then((data) => {
        if (!active) return;
        setOverview(data);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err?.response?.data?.message ||
            "Unable to load gateway telemetry. Sign in to view live records."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUserUpdated = (updatedUser) => {
    setOverview((prev) => {
      if (!prev) return prev;
      const nextUsers = (prev.auth?.users || []).map((u) =>
        u._id === updatedUser._id ? updatedUser : u
      );
      const planBreakdown = nextUsers.reduce((acc, u) => {
        const p = u.plan || "free";
        acc[p] = (acc[p] || 0) + 1;
        return acc;
      }, {});
      return {
        ...prev,
        auth: {
          ...prev.auth,
          users: nextUsers,
          planBreakdown,
        },
      };
    });

    const currentId = userData?.userId || userData?._id;
    if (currentId && String(currentId) === String(updatedUser._id)) {
      dispatch(
        setUserdata({
          ...userData,
          plan: updatedUser.plan,
          credits: updatedUser.credits,
          totalCredits: updatedUser.totalCredits,
        })
      );
    }
  };

  const services = overview?.services || [];
  const onlineCount = services.filter((s) => s.status === "online").length;
  const availability = services.length
    ? `${((onlineCount / services.length) * 100).toFixed(1)}%`
    : "99.98%";

  const activeLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeNav)?.label ||
    "Dashboard";

  const initials = (userData?.name || userData?.email || "AR")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const renderSidebarContent = () => (
    <>
      <div className="flex flex-col gap-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-1 py-0.5">
          <div className="flex items-center gap-2">
            <CairnLogo className="w-6 h-6 text-deep-teal shrink-0" />
            <div className="flex items-baseline gap-1.5">
              <span className="text-[16px] font-semibold tracking-[-0.1px] text-ink-primary">
                Cairn
              </span>
              <span className="text-[12px] font-medium text-ink-secondary">
                Admin
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[11px] bg-surface-subtle text-ink-secondary px-1.5 py-0.5 rounded">
              v2.4
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden w-7 h-7 inline-flex items-center justify-center rounded text-ink-secondary hover:text-ink-primary cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Search Input */}
        <label className="relative flex items-center w-full">
          <Search
            size={15}
            className="text-ink-secondary absolute left-3 pointer-events-none"
          />
          <input
            type="search"
            value={consoleSearch}
            onChange={(e) => setConsoleSearch(e.target.value)}
            placeholder="Search console..."
            className="w-full rounded-lg bg-canvas-warm border border-border-subtle pl-9 pr-12 py-1.5 text-[13.5px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal transition-colors"
          />
          <span className="font-mono text-[11px] text-ink-secondary bg-surface-card border border-border-subtle px-1.5 py-0.5 rounded absolute right-2 pointer-events-none">
            ⌘K
          </span>
        </label>

        {/* Organized Navigation Groups */}
        <nav aria-label="Admin navigation" className="flex flex-col gap-4 pt-1">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-0.5">
              <span className="text-[12px] font-medium text-ink-secondary px-2 pb-1">
                {group.title}
              </span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-surface-subtle text-ink-primary"
                        : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon
                        size={16}
                        className={isActive ? "text-deep-teal" : ""}
                      />
                      <span className="text-[13px] font-medium">
                        {item.label}
                      </span>
                    </span>
                    {item.dot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-warm-bronze shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Back-to-Chat + Cluster Status */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onExit}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-canvas-warm border border-border-subtle text-[12.5px] font-medium text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          Back to AI Chat
        </button>

        <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                onlineCount === services.length || services.length === 0
                  ? "bg-deep-teal"
                  : "bg-warm-bronze"
              }`}
            />
            <span className="text-[12px] font-medium text-ink-secondary">
              {onlineCount === services.length || services.length === 0
                ? "All clusters nominal"
                : `${onlineCount}/${services.length} clusters online`}
            </span>
          </div>
          <span className="font-mono text-[12px] text-ink-secondary tabular-nums">
            {availability}
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex-1 h-screen bg-canvas-warm text-ink-primary grid grid-cols-1 lg:grid-cols-[260px_1fr] overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="h-screen bg-surface-card border-r border-border-subtle p-4 hidden lg:flex flex-col justify-between gap-6 overflow-y-auto scrollbar-calm">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-40 bg-black/35"
          />
          <aside className="lg:hidden fixed inset-y-0 left-0 z-50 w-[260px] bg-surface-card border-r border-border-subtle p-4 flex flex-col justify-between gap-6 overflow-y-auto">
            {renderSidebarContent()}
          </aside>
        </>
      )}

      {/* Main Column */}
      <div className="flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="bg-surface-card border-b border-border-subtle px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card border border-border-subtle text-ink-primary cursor-pointer"
            >
              <Menu size={16} />
            </button>

            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-canvas-warm border border-border-subtle text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-deep-teal shrink-0" />
              <span className="text-[13px] font-medium">Cairn Production</span>
              <ChevronsUpDown size={14} className="text-ink-secondary" />
            </button>

            <span className="text-[12px] text-ink-secondary hidden sm:inline">
              /
            </span>
            <span className="text-[13px] font-medium text-ink-secondary hidden sm:inline truncate">
              {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-surface-card text-ink-primary border border-border-subtle hover:bg-surface-subtle transition-colors text-[12.5px] font-medium cursor-pointer"
            >
              <Calendar size={14} className="text-ink-secondary hidden sm:inline" />
              <span className="tabular-nums">Last 28 days</span>
              <ChevronDown size={14} className="text-ink-secondary" />
            </button>

            <button
              type="button"
              title="Refresh telemetry"
              onClick={loadOverview}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-subtle hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? "animate-spin text-deep-teal" : ""} />
            </button>

            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={onToggleDarkMode}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-subtle hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 h-8 pl-1 pr-2.5 rounded-full bg-surface-card border border-border-subtle hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-deep-teal text-white flex items-center justify-center text-[11px] font-medium">
                {initials}
              </span>
              <span className="text-[12px] font-medium text-ink-primary hidden md:inline">
                {userData?.name || "Alex Rivera"}
              </span>
            </button>
          </div>
        </header>

        {/* Scrollable Bento Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 scrollbar-calm">
          <div className="w-full max-w-7xl mx-auto flex flex-col gap-4">
            {error && (
              <div className="px-4 py-3 rounded-xl bg-warm-bronze-container border border-warm-bronze/25 text-[13px] text-on-warm-bronze-container">
                {error}
              </div>
            )}

            {loading && !overview ? (
              <div className="bg-surface-card border border-border-subtle rounded-xl p-12 flex flex-col items-center justify-center gap-2 text-ink-secondary">
                <RefreshCw size={20} className="animate-spin text-deep-teal" />
                <span className="text-[13px]">Loading platform telemetry...</span>
              </div>
            ) : (
              <>
                {(activeNav === "overview" || activeNav === "usage") && (
                  <OverviewTab overview={overview} globalSearch={consoleSearch} />
                )}
                {(activeNav === "agents" || activeNav === "safety") && (
                  <AgentsTab agentConfig={overview?.agent} />
                )}
                {activeNav === "users" && (
                  <UsersTab
                    users={overview?.auth?.users || []}
                    currentUserId={userData?.userId || userData?._id}
                    globalSearch={consoleSearch}
                    onUserUpdated={handleUserUpdated}
                  />
                )}
                {activeNav === "billing" && (
                  <BillingTab
                    billing={overview?.billing}
                    planBreakdown={overview?.auth?.planBreakdown}
                  />
                )}
                {(activeNav === "system" || activeNav === "logs") && (
                  <SystemTab overview={overview} onRefresh={loadOverview} />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
