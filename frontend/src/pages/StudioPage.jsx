import { useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Bot,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  MessageSquare,
  MessageSquareText,
  Moon,
  Sun,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";
import { useSelector } from "react-redux";
import { useRouter } from "../utils/routerContext";
import DashboardView from "../components/studio/DashboardView";
import ProvidersView from "../components/studio/ProvidersView";
import KnowledgeBasesView from "../components/studio/KnowledgeBasesView";
import TemplatesView from "../components/studio/TemplatesView";
import VersionsView from "../components/studio/VersionsView";
import AnalyticsView from "../components/studio/AnalyticsView";
import ChatbotsView from "../components/studio/ChatbotsView";
import AgentsView from "../components/studio/AgentsView";
import WorkflowCreatorView from "../components/studio/WorkflowCreatorView";
import {
  AccountsView,
  AllowedDomainsView,
  ToolsView,
} from "../components/studio/ToolsAndDomainsViews";

const STUDIO_NAV = [
  { id: "dashboard", label: "Dashboard", path: "/studio", icon: LayoutDashboard },
  { id: "providers", label: "Providers", path: "/studio/providers", icon: Cpu },
  { id: "knowledge-bases", label: "Knowledge Bases", path: "/studio/knowledge-bases", icon: BookOpen },
  { id: "templates", label: "Templates", path: "/studio/templates", icon: FileText },
  { id: "versions", label: "Versions", path: "/studio/versions", icon: History },
  { id: "allowed-domains", label: "Allowed Domains", path: "/studio/allowed-domains", icon: Globe },
  { id: "analytics", label: "Analytics", path: "/studio/analytics", icon: BarChart3 },
  { id: "chatbots", label: "Chatbots", path: "/studio/chatbots", icon: MessageSquareText },
  { id: "agents", label: "Agents", path: "/studio/agents", icon: Bot },
  { id: "workflows", label: "Workflows", path: "/studio/workflows", icon: Workflow },
  { id: "tools", label: "Tools", path: "/studio/tools", icon: Wrench },
  { id: "accounts", label: "Accounts", path: "/studio/accounts", icon: Users },
];

const PATH_TO_SECTION = {
  "/admin": "dashboard",
  "/studio": "dashboard",
  "/studio/dashboard": "dashboard",
  "/studio/providers": "providers",
  "/Providers": "providers",
  "/studio/knowledge-bases": "knowledge-bases",
  "/KnowledgeBases": "knowledge-bases",
  "/studio/templates": "templates",
  "/Templates": "templates",
  "/studio/versions": "versions",
  "/Versions": "versions",
  "/studio/allowed-domains": "allowed-domains",
  "/studio/analytics": "analytics",
  "/Analytics": "analytics",
  "/studio/chatbots": "chatbots",
  "/Chatbots": "chatbots",
  "/studio/agents": "agents",
  "/studio/workflows": "workflows",
  "/workflows": "workflows",
  "/Workflow/Creator": "workflows",
  "/studio/tools": "tools",
  "/studio/accounts": "accounts",
};

export default function StudioPage({ initialSection }) {
  const { path, navigate } = useRouter();
  const { userData } = useSelector((state) => state.user);
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const activeSection = useMemo(() => {
    if (PATH_TO_SECTION[path]) return PATH_TO_SECTION[path];
    return initialSection || "dashboard";
  }, [path, initialSection]);

  const handleSelectSection = (sectionId) => {
    const item = STUDIO_NAV.find((n) => n.id === sectionId);
    if (item) {
      navigate(item.path);
    }
  };

  const initials = (userData?.name || "A")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`min-h-screen flex bg-alabaster text-ink-primary ${
        darkMode ? "dark-theme" : ""
      }`}
    >
      {/* Left AI Studio Sidebar */}
      <aside
        className={`${
          collapsed ? "w-16" : "w-60"
        } shrink-0 bg-surface-card border-r border-border-hairline flex flex-col justify-between transition-all duration-200`}
      >
        <div className="p-3 flex flex-col gap-3">
          <div className="flex items-center justify-between px-2 py-1">
            <button
              type="button"
              onClick={() => handleSelectSection("dashboard")}
              className="flex items-center gap-2 text-ink-primary font-semibold text-[16px] cursor-pointer"
            >
              <Bot size={20} className="text-deep-teal shrink-0" />
              {!collapsed && <span>AI Studio</span>}
            </button>
            <button
              type="button"
              aria-label="Toggle studio sidebar"
              onClick={() => setCollapsed((c) => !c)}
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-subtle cursor-pointer"
            >
              {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
            </button>
          </div>

          {!collapsed && (
            <div className="px-2.5 pt-1 text-[10.5px] font-semibold tracking-wider uppercase text-ink-secondary">
              PLATFORM
            </div>
          )}

          <nav className="flex flex-col gap-0.5">
            {STUDIO_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-deep-teal text-white shadow-xs"
                      : "text-ink-primary hover:bg-surface-subtle"
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-border-hairline flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigate("/chat")}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle cursor-pointer"
          >
            <MessageSquare size={15} className="shrink-0" />
            {!collapsed && <span>Back to Chat</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 px-6 border-b border-border-hairline bg-alabaster flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label="Toggle dark mode"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-border-hairline bg-surface-card text-ink-secondary hover:text-ink-primary cursor-pointer"
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {userData && !userData.isGuest ? (
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-card border border-border-hairline">
              <div className="w-6 h-6 rounded-full bg-deep-teal text-white text-[11px] font-semibold flex items-center justify-center">
                {initials}
              </div>
              <span className="text-[12.5px] font-medium text-ink-primary">
                {userData.name || userData.email}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-surface-card border border-border-hairline text-[12px] text-ink-secondary">
                Open Workspace
              </span>
              <button
                type="button"
                onClick={() => navigate(`/login?next=${encodeURIComponent(path || "/studio")}`)}
                className="px-3.5 py-1.5 rounded-lg bg-deep-teal text-white text-[12.5px] font-medium cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}
        </header>

        {/* Active Section */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
          {activeSection === "dashboard" && <DashboardView />}
          {activeSection === "providers" && <ProvidersView />}
          {activeSection === "knowledge-bases" && <KnowledgeBasesView />}
          {activeSection === "templates" && <TemplatesView />}
          {activeSection === "versions" && <VersionsView />}
          {activeSection === "allowed-domains" && <AllowedDomainsView />}
          {activeSection === "analytics" && (
            <AnalyticsView onNavigate={handleSelectSection} />
          )}
          {activeSection === "chatbots" && <ChatbotsView />}
          {activeSection === "agents" && (
            <AgentsView onNavigate={handleSelectSection} />
          )}
          {activeSection === "workflows" && <WorkflowCreatorView />}
          {activeSection === "tools" && <ToolsView />}
          {activeSection === "accounts" && <AccountsView />}
        </main>

        {/* Footer */}
        <footer className="px-6 py-3 border-t border-border-hairline text-[12px] text-ink-secondary flex items-center justify-between">
          <span>© 2026 AI Studio</span>
          <span>CortexAI Platform</span>
        </footer>
      </div>
    </div>
  );
}
