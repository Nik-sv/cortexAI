import { useState } from "react";
import {
  Check,
  ChevronDown,
  LayoutDashboard,
  Moon,
  PanelLeft,
  PanelRight,
  Share2,
  Sun,
} from "lucide-react";
import { useSelector } from "react-redux";

const MODELS = [
  { id: "Auto", label: "Cairn Auto", tag: "Adaptive", tagColor: "text-deep-teal" },
  { id: "Chat", label: "Cairn Pro", tag: "Balanced", tagColor: "text-deep-teal" },
  { id: "Coding", label: "DeepSeek Coder", tag: "Engineering", tagColor: "text-warm-bronze" },
  { id: "Search", label: "Web Intelligence", tag: "Live search", tagColor: "text-deep-teal" },
  { id: "Vision", label: "Gemini Vision", tag: "Multimodal", tagColor: "text-ink-secondary" },
  { id: "PDF", label: "PDF Synthesizer", tag: "Documents", tagColor: "text-ink-secondary" },
  { id: "PPT", label: "Deck Builder", tag: "Slides", tagColor: "text-warm-bronze" },
];

export default function Nav({
  selectedAgent,
  onSelectAgent,
  sidebarCollapsed,
  onToggleSidebar,
  darkMode,
  onToggleDarkMode,
  onOpenAdmin,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const { selectedConversation } = useSelector((state) => state.conversation);
  const { messages } = useSelector((state) => state.message);

  const activeModel = MODELS.find((m) => m.id === selectedAgent) || MODELS[0];

  const handleShare = async () => {
    const text = (messages || [])
      .map((m) => `${m.role === "user" ? "User" : "Cairn"}: ${m.content}`)
      .join("\n\n");
    if (text) {
      await navigator.clipboard.writeText(text);
    }
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1600);
  };

  return (
    <header className="bg-alabaster border-b border-border-hairline px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4 shrink-0 pl-13 lg:pl-6">
      {/* Left: Sidebar Toggle + Model Selector */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label="Toggle sidebar"
          onClick={onToggleSidebar}
          className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-hairline hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
        >
          {sidebarCollapsed ? <PanelRight size={16} /> : <PanelLeft size={16} />}
        </button>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-surface-card border border-border-hairline text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-deep-teal shrink-0" />
            <span className="text-[13px] font-medium">{activeModel.label}</span>
            <ChevronDown size={14} className="text-ink-secondary" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div
                role="listbox"
                className="absolute left-0 mt-1.5 w-60 bg-surface-card border border-border-hairline rounded-xl shadow-[0_4px_16px_rgba(26,26,26,0.08)] p-1 z-20 flex flex-col gap-0.5"
              >
                {MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={selectedAgent === m.id}
                    onClick={() => {
                      onSelectAgent(m.id);
                      setMenuOpen(false);
                    }}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      selectedAgent === m.id
                        ? "bg-surface-subtle text-ink-primary"
                        : "hover:bg-surface-subtle text-ink-primary"
                    }`}
                  >
                    <span className="text-[13px] font-medium">{m.label}</span>
                    <span className={`text-[11.5px] font-medium ${m.tagColor}`}>
                      {m.tag}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {selectedConversation && (
          <span className="hidden md:inline-block text-[12.5px] text-ink-secondary truncate max-w-[220px]">
            / {selectedConversation.title || "New Chat"}
          </span>
        )}
      </div>

      {/* Right: Share, Admin Console, Light/Dark Switch */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-surface-card text-ink-primary border border-border-hairline hover:bg-surface-subtle transition-colors text-[12.5px] font-medium cursor-pointer"
        >
          {copiedShare ? (
            <Check size={14} className="text-deep-teal" />
          ) : (
            <Share2 size={14} className="text-ink-secondary" />
          )}
          <span className="hidden sm:inline">
            {copiedShare ? "Copied" : "Share"}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          title="Open AI Studio (Ctrl+Shift+A)"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-deep-teal-container text-on-deep-teal-container border border-deep-teal/20 hover:opacity-90 transition-opacity text-[12.5px] font-medium cursor-pointer"
        >
          <LayoutDashboard size={14} />
          <span className="hidden sm:inline">AI Studio</span>
        </button>

        <button
          type="button"
          aria-label="Toggle color theme"
          onClick={onToggleDarkMode}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-hairline hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
        >
          {darkMode ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  );
}
