import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronsUpDown,
  Coins,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  Workflow,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "../utils/routerContext";
import {
  setConvTitle,
  setConversations,
  setSelectedConversation,
} from "../redux/conversationSlice";
import { getConversations } from "../features/getConversations";
import { updateConversation } from "../features/updateConversation";
import logOut from "../features/logOut";
import { setUserdata } from "../redux/userSlice";
import BillingDrawer from "./BillingDrawer";
import CairnLogo from "./CairnLogo";

function groupConversations(conversations = []) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

  const groups = { Today: [], Yesterday: [], "Previous 7 Days": [] };
  for (const conv of conversations) {
    const ts = new Date(conv.updatedAt || conv.createdAt || Date.now()).getTime();
    if (ts >= startOfToday) {
      groups.Today.push(conv);
    } else if (ts >= startOfYesterday) {
      groups.Yesterday.push(conv);
    } else {
      groups["Previous 7 Days"].push(conv);
    }
  }
  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

export default function SideBar({
  collapsed = false,
  onSelectView,
  onOpenLogin,
}) {
  const dispatch = useDispatch();
  const { navigate } = useRouter();
  const { conversations, selectedConversation } = useSelector((state) => state.conversation);
  const { userData } = useSelector((state) => state.user);

  const [query, setQuery] = useState("");
  const [pinnedIds, setPinnedIds] = useState([]);
  const [hiddenIds, setHiddenIds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [showBilling, setShowBilling] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!userData) return;
    getConversations().then((data) => {
      if (Array.isArray(data)) {
        dispatch(setConversations(data));
      }
    });
  }, [userData, dispatch]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (conversations || []).filter((c) => {
      if (hiddenIds.includes(c._id)) return false;
      if (!q) return true;
      return (c.title || "New Chat").toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      const aPin = pinnedIds.includes(a._id) ? 1 : 0;
      const bPin = pinnedIds.includes(b._id) ? 1 : 0;
      return bPin - aPin;
    });
  }, [conversations, query, pinnedIds, hiddenIds]);

  const grouped = useMemo(
    () => groupConversations(visibleConversations),
    [visibleConversations]
  );

  const handleRenameSubmit = async (conv) => {
    const trimmed = editingTitle.trim();
    setEditingId(null);
    if (!trimmed || trimmed === conv.title) return;
    dispatch(setConvTitle({ conversationId: conv._id, title: trimmed }));
    await updateConversation({ id: conv._id, title: trimmed });
  };

  const togglePin = (id) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const initials = (userData?.name || userData?.email || "C")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  if (collapsed) {
    return null;
  }

  return (
    <>
      {/* Mobile Sidebar Trigger */}
      <button
        type="button"
        aria-label="Open chat sidebar"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-40 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card border border-border-hairline text-ink-primary shadow-sm cursor-pointer"
      >
        <Menu size={16} />
      </button>

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[260px] h-screen shrink-0 bg-surface-card border-r border-border-hairline p-4 flex flex-col justify-between gap-4 transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Top Section */}
        <div className="flex flex-col gap-3.5 min-h-0 flex-1">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <CairnLogo className="w-6 h-6 text-deep-teal shrink-0" />
              <span className="font-headline text-[22px] leading-7 font-medium tracking-[-0.15px] text-ink-primary">
                Cairn
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium capitalize bg-warm-bronze-container text-on-warm-bronze-container px-2.5 py-0.5 rounded-full">
                {userData?.plan || "free"}
              </span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setMobileOpen(false)}
                className="lg:hidden w-7 h-7 inline-flex items-center justify-center rounded text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Cmd+K Search */}
          <label className="relative flex items-center w-full">
            <Search
              size={15}
              className="text-ink-secondary absolute left-3 pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-lg bg-alabaster border border-border-hairline pl-9 pr-12 py-1.5 text-[13.5px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal transition-colors"
            />
            <span className="font-mono text-[11px] text-ink-secondary bg-surface-card border border-border-hairline px-1.5 py-0.5 rounded absolute right-2 pointer-events-none">
              ⌘K
            </span>
          </label>

          {/* Primary Solid Charcoal New Chat Button */}
          <button
            type="button"
            onClick={() => {
              onSelectView?.("chat");
              dispatch(setSelectedConversation(null));
              setMobileOpen(false);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-ink-primary text-surface-card text-[13px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus size={16} />
            New Chat
          </button>

          {/* Grouped Chat History */}
          <nav
            aria-label="Chat history"
            className="flex-1 overflow-y-auto flex flex-col gap-4 pt-1 pr-0.5 scrollbar-calm"
          >
            {grouped.length === 0 ? (
              <div className="px-2 py-4 text-[12px] text-ink-secondary">
                {query ? "No matching threads." : "No recent conversations yet."}
              </div>
            ) : (
              grouped.map(([groupLabel, items]) => (
                <div key={groupLabel} className="flex flex-col gap-0.5">
                  <span className="text-[12px] font-medium text-ink-secondary px-2 pb-1">
                    {groupLabel}
                  </span>
                  {items.map((conv) => {
                    const isActive = selectedConversation?._id === conv._id;
                    const isPinned = pinnedIds.includes(conv._id);
                    const isEditing = editingId === conv._id;

                    return (
                      <div
                        key={conv._id}
                        className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg transition-colors ${
                          isActive
                            ? "bg-surface-subtle text-ink-primary"
                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                        }`}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleRenameSubmit(conv);
                            }}
                            className="flex items-center gap-1 flex-1 min-w-0"
                          >
                            <input
                              autoFocus
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onBlur={() => handleRenameSubmit(conv)}
                              className="w-full bg-surface-card border border-deep-teal rounded px-1.5 py-0.5 text-[12.5px] text-ink-primary outline-none"
                            />
                            <button
                              type="submit"
                              className="text-deep-teal p-0.5 cursor-pointer"
                            >
                              <Check size={13} />
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectView?.("chat");
                              dispatch(setSelectedConversation(conv));
                              setMobileOpen(false);
                            }}
                            className="flex-1 text-left text-[13px] font-medium truncate cursor-pointer flex items-center gap-1.5"
                          >
                            {isPinned && (
                              <Pin size={11} className="text-deep-teal shrink-0" />
                            )}
                            <span className="truncate">{conv.title || "New Chat"}</span>
                          </button>
                        )}

                        {!isEditing && (
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                            <button
                              type="button"
                              aria-label="Pin thread"
                              onClick={() => togglePin(conv._id)}
                              className={`w-6 h-6 inline-flex items-center justify-center rounded cursor-pointer ${
                                isPinned
                                  ? "text-deep-teal"
                                  : "text-ink-secondary hover:text-ink-primary"
                              }`}
                            >
                              <Pin size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label="Rename thread"
                              onClick={() => {
                                setEditingId(conv._id);
                                setEditingTitle(conv.title || "New Chat");
                              }}
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-secondary hover:text-ink-primary cursor-pointer"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label="Hide thread"
                              onClick={() =>
                                setHiddenIds((prev) => [...prev, conv._id])
                              }
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-secondary hover:text-danger cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </nav>
        </div>

        {/* Bottom Workspace, AI Studio, Workflows, Admin Console, Credits & Profile Pill */}
        <div className="pt-3 border-t border-border-hairline flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              navigate("/studio");
              setMobileOpen(false);
            }}
            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-subtle text-ink-primary transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <LayoutDashboard size={15} className="text-deep-teal shrink-0" />
              <span className="text-[13px] font-medium">AI Studio</span>
            </span>
            <span className="text-[10.5px] font-mono bg-deep-teal text-white px-1.5 py-0.5 rounded">
              New
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate("/workflows");
              setMobileOpen(false);
            }}
            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-subtle text-ink-primary transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Workflow size={15} className="text-deep-teal shrink-0" />
              <span className="text-[13px] font-medium">Visual Workflows</span>
            </span>
            <span className="text-[10.5px] font-mono bg-deep-teal-container text-on-deep-teal-container px-1.5 py-0.5 rounded">
              n8n
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate("/studio");
              setMobileOpen(false);
            }}
            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-subtle text-ink-primary transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-deep-teal shrink-0" />
              <span className="text-[13px] font-medium">AI Studio Console</span>
            </span>
            <ChevronsUpDown size={15} className="text-ink-secondary" />
          </button>

          <button
            type="button"
            onClick={() => setShowBilling(true)}
            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 text-[13px] font-medium">
              <BookOpen size={15} />
              Plans &amp; Credits
            </span>
            <span className="font-mono text-[11px] text-ink-secondary flex items-center gap-1">
              <Coins size={12} className="text-warm-bronze" />
              {userData?.credits ?? 0}
            </span>
          </button>

          {userData && !userData.isGuest ? (
            <div className="mt-1 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-full bg-alabaster border border-border-hairline">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-full bg-deep-teal text-white flex items-center justify-center shrink-0 text-[11px] font-medium">
                  {initials}
                </div>
                <span className="text-[12.5px] font-medium text-ink-primary truncate">
                  {userData.name || "Demo User"}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Admin Console (Ctrl+Shift+A)"
                  onClick={() => onSelectView?.("admin")}
                  className="w-6 h-6 inline-flex items-center justify-center rounded-full text-ink-secondary hover:text-deep-teal hover:bg-surface-subtle cursor-pointer"
                >
                  <LayoutDashboard size={13} />
                </button>
                <button
                  type="button"
                  title="Sign out"
                  onClick={() => {
                    logOut();
                    dispatch(setUserdata(null));
                  }}
                  className="w-6 h-6 inline-flex items-center justify-center rounded-full text-ink-secondary hover:text-danger hover:bg-surface-subtle cursor-pointer"
                >
                  <LogOut size={13} />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="mt-1 w-full py-2 rounded-lg bg-surface-subtle border border-border-hairline text-[13px] font-medium text-ink-primary hover:bg-border-hairline/50 cursor-pointer"
            >
              Sign in to Cairn
            </button>
          )}
        </div>
      </aside>

      <BillingDrawer open={showBilling} onClose={() => setShowBilling(false)} />
    </>
  );
}
