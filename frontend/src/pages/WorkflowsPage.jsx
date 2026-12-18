import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bot,
  CheckCircle2,
  GitBranch,
  Globe,
  MessageSquare,
  Moon,
  Play,
  Plus,
  Save,
  Search,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Workflow,
} from "lucide-react";
import { useSelector } from "react-redux";
import CairnLogo from "../components/CairnLogo";
import { AppLink } from "../utils/router";
import {
  createWorkflowApi,
  deleteWorkflowApi,
  fetchWorkflows,
  runInlineWorkflowApi,
  updateWorkflowApi,
} from "../features/workflowApi";

const NODE_CATALOG = [
  {
    type: "trigger",
    label: "Manual / Prompt Trigger",
    icon: Sparkles,
    defaultTitle: "Prompt Trigger",
    defaultConfig: { event: "manual.run" },
  },
  {
    type: "llm",
    label: "AI Agent (LLM)",
    icon: Bot,
    defaultTitle: "Groq AI Agent",
    defaultConfig: {
      model: "groq",
      systemPrompt: "You are a concise, accurate automation assistant.",
      prompt: "Analyze and summarize this input:\n{{prev.text}}",
    },
  },
  {
    type: "search",
    label: "Tavily Web Search",
    icon: Search,
    defaultTitle: "Web Search",
    defaultConfig: { query: "{{trigger.input}}" },
  },
  {
    type: "http",
    label: "HTTP Request",
    icon: Globe,
    defaultTitle: "HTTP Request",
    defaultConfig: {
      method: "GET",
      url: "https://jsonplaceholder.typicode.com/todos/1",
      headers: "{}",
      body: "",
    },
  },
  {
    type: "condition",
    label: "Condition Gate",
    icon: GitBranch,
    defaultTitle: "Condition Check",
    defaultConfig: {
      left: "{{prev.text}}",
      operator: "not_empty",
      right: "",
    },
  },
  {
    type: "output",
    label: "Final Output",
    icon: CheckCircle2,
    defaultTitle: "Format Output",
    defaultConfig: {
      template: "{{prev.text}}",
    },
  },
];

const STARTER_TEMPLATES = [
  {
    key: "research",
    name: "Live Research & Summary",
    description: "Search the web with Tavily and synthesize an executive brief with Groq.",
    defaultInput: "Latest breakthroughs in Node.js 22 and AI agents",
    nodes: [
      {
        id: "n1",
        type: "trigger",
        title: "Topic Trigger",
        config: { event: "manual.run" },
      },
      {
        id: "n2",
        type: "search",
        title: "Tavily Live Search",
        config: { query: "{{n1.input}}" },
      },
      {
        id: "n3",
        type: "llm",
        title: "Groq Executive Brief",
        config: {
          model: "groq",
          systemPrompt: "Summarize search results into 3 crisp bullet points.",
          prompt: "Topic: {{n1.input}}\n\nSearch Results:\n{{n2.text}}",
        },
      },
      {
        id: "n4",
        type: "output",
        title: "Return Summary",
        config: { template: "{{n3.text}}" },
      },
    ],
  },
  {
    key: "coding",
    name: "AI Architect & API Pipeline",
    description: "Draft a technical spec with DeepSeek and verify a live HTTP endpoint.",
    defaultInput: "Design a webhook retry queue with exponential backoff",
    nodes: [
      {
        id: "n1",
        type: "trigger",
        title: "Feature Prompt",
        config: { event: "manual.run" },
      },
      {
        id: "n2",
        type: "llm",
        title: "DeepSeek Architect",
        config: {
          model: "openrouter",
          systemPrompt: "Provide a concise architecture plan and sample JSON.",
          prompt: "{{n1.input}}",
        },
      },
      {
        id: "n3",
        type: "output",
        title: "Publish Spec",
        config: { template: "{{n2.text}}" },
      },
    ],
  },
  {
    key: "http-ai",
    name: "API Fetch & AI Analyzer",
    description: "Fetch JSON from an HTTP endpoint and explain it with Gemini.",
    defaultInput: "Analyze API health payload",
    nodes: [
      {
        id: "n1",
        type: "trigger",
        title: "Run Trigger",
        config: { event: "manual.run" },
      },
      {
        id: "n2",
        type: "http",
        title: "Fetch Sample Todo API",
        config: {
          method: "GET",
          url: "https://jsonplaceholder.typicode.com/todos/1",
          headers: "{}",
          body: "",
        },
      },
      {
        id: "n3",
        type: "llm",
        title: "Gemini JSON Explainer",
        config: {
          model: "gemini",
          systemPrompt: "Explain this API payload in 2 plain sentences.",
          prompt: "Payload:\n{{n2.text}}",
        },
      },
    ],
  },
];

function buildSequentialEdges(nodes) {
  const edges = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `e-${nodes[i].id}-${nodes[i + 1].id}`,
      source: nodes[i].id,
      target: nodes[i + 1].id,
    });
  }
  return edges;
}

export default function WorkflowsPage() {
  const { userData } = useSelector((state) => state.user);
  const [darkMode, setDarkMode] = useState(false);

  const [savedWorkflows, setSavedWorkflows] = useState([]);
  const [activeWorkflowId, setActiveWorkflowId] = useState(null);
  const [workflowName, setWorkflowName] = useState(STARTER_TEMPLATES[0].name);
  const [nodes, setNodes] = useState(STARTER_TEMPLATES[0].nodes);
  const [selectedNodeId, setSelectedNodeId] = useState("n2");
  const [triggerInput, setTriggerInput] = useState(
    STARTER_TEMPLATES[0].defaultInput
  );

  const [inspectorTab, setInspectorTab] = useState("config");
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!userData) return;
    let mounted = true;
    fetchWorkflows()
      .then((list) => {
        if (mounted && Array.isArray(list)) {
          setSavedWorkflows(list);
        }
      })
      .catch(() => {
        // User may not be authenticated yet
      });
    return () => {
      mounted = false;
    };
  }, [userData]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0];
  const selectedIndex = nodes.findIndex((n) => n.id === selectedNode?.id);
  const priorNodes = selectedIndex > 0 ? nodes.slice(0, selectedIndex) : [];

  const stepByNodeId = new Map(
    (runResult?.steps || []).map((step) => [step.nodeId, step])
  );
  const selectedStep = selectedNode ? stepByNodeId.get(selectedNode.id) : null;

  const loadTemplate = (tpl) => {
    setActiveWorkflowId(null);
    setWorkflowName(tpl.name);
    setNodes(tpl.nodes.map((n) => ({ ...n, config: { ...n.config } })));
    setSelectedNodeId(tpl.nodes[1]?.id || tpl.nodes[0]?.id || "");
    setTriggerInput(tpl.defaultInput || "");
    setRunResult(null);
    setErrorMessage("");
    setStatusMessage("");
  };

  const loadSavedWorkflow = (wf) => {
    setActiveWorkflowId(wf._id);
    setWorkflowName(wf.name || "Untitled Workflow");
    const wfNodes = Array.isArray(wf.nodes) ? wf.nodes : [];
    setNodes(wfNodes);
    setSelectedNodeId(wfNodes[0]?.id || "");
    setRunResult(wf.lastRun || null);
    setErrorMessage("");
    setStatusMessage("");
  };

  const handleAddNode = (catalogItem) => {
    const nextNum =
      nodes.reduce((max, n) => {
        const m = String(n.id).match(/^n(\d+)$/);
        return m ? Math.max(max, Number(m[1])) : max;
      }, nodes.length) + 1;
    const newNode = {
      id: `n${nextNum}`,
      type: catalogItem.type,
      title: catalogItem.defaultTitle,
      config: { ...catalogItem.defaultConfig },
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newNode.id);
    setInspectorTab("config");
  };

  const handleMoveNode = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= nodes.length) return;
    setNodes((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const handleDeleteNode = (id) => {
    if (nodes.length <= 1) return;
    const next = nodes.filter((n) => n.id !== id);
    setNodes(next);
    if (selectedNodeId === id) {
      setSelectedNodeId(next[0]?.id || "");
    }
  };

  const updateSelectedNode = (patch) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      prev.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n))
    );
  };

  const updateSelectedConfig = (key, value) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNode.id
          ? { ...n, config: { ...(n.config || {}), [key]: value } }
          : n
      )
    );
  };

  const handleSave = async () => {
    if (!userData) {
      setErrorMessage("Please log in first to save workflows to your account.");
      return;
    }
    setIsSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const payload = {
        name: workflowName.trim() || "Untitled Workflow",
        nodes,
        edges: buildSequentialEdges(nodes),
      };
      let saved;
      if (activeWorkflowId) {
        saved = await updateWorkflowApi(activeWorkflowId, payload);
        setSavedWorkflows((prev) =>
          prev.map((w) => (w._id === saved._id ? saved : w))
        );
      } else {
        saved = await createWorkflowApi(payload);
        setActiveWorkflowId(saved._id);
        setSavedWorkflows((prev) => [saved, ...prev]);
      }
      setStatusMessage("Workflow saved to MongoDB.");
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || err?.message || "Failed to save workflow."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSaved = async (id, e) => {
    e.stopPropagation();
    try {
      await deleteWorkflowApi(id);
      setSavedWorkflows((prev) => prev.filter((w) => w._id !== id));
      if (activeWorkflowId === id) {
        setActiveWorkflowId(null);
      }
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || "Failed to delete workflow."
      );
    }
  };

  const handleRun = async () => {
    if (!userData) {
      setErrorMessage(
        "Sign in via Log In to execute live AI, Tavily Search, and HTTP nodes."
      );
      return;
    }
    setIsRunning(true);
    setErrorMessage("");
    setStatusMessage("");
    setRunResult(null);
    try {
      const result = await runInlineWorkflowApi({
        workflowId: activeWorkflowId || undefined,
        nodes,
        edges: buildSequentialEdges(nodes),
        triggerInput,
      });
      setRunResult(result);
      setInspectorTab("trace");
      setStatusMessage(
        result.status === "passed"
          ? `Executed ${result.steps?.length || 0} nodes in ${result.durationMs}ms`
          : "Execution stopped on a failed node — check Trace tab."
      );
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.message ||
          "Workflow execution failed."
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      className={`min-h-screen bg-alabaster text-ink-primary flex flex-col ${
        darkMode ? "dark-theme" : ""
      }`}
    >
      {/* Top Studio Header */}
      <header className="h-14 border-b border-border-hairline bg-surface-card px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <AppLink
            to="/"
            className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-secondary hover:text-ink-primary transition-colors shrink-0"
          >
            <ArrowLeft size={14} />
            Home
          </AppLink>
          <span className="text-border-hairline">/</span>
          <CairnLogo className="w-5 h-5 text-deep-teal shrink-0" />
          <input
            type="text"
            aria-label="Workflow name"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            className="font-headline text-[17px] font-medium text-ink-primary bg-transparent border-b border-transparent focus:border-deep-teal outline-none min-w-[140px] max-w-[260px] truncate"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Toggle color theme"
            onClick={() => setDarkMode((d) => !d)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-card text-ink-secondary border border-border-hairline hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <AppLink
            to="/chat"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-ink-primary bg-alabaster border border-border-hairline hover:bg-surface-subtle"
          >
            <MessageSquare size={13} />
            AI Chat
          </AppLink>

          <AppLink
            to="/admin"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-ink-primary bg-alabaster border border-border-hairline hover:bg-surface-subtle"
          >
            Admin
          </AppLink>

          {!userData && (
            <AppLink
              to="/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-warm-bronze-container text-on-warm-bronze-container"
            >
              Sign In
            </AppLink>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-ink-primary bg-surface-card border border-border-hairline hover:border-deep-teal disabled:opacity-60 cursor-pointer"
          >
            <Save size={13} className="text-deep-teal" />
            {isSaving ? "Saving..." : activeWorkflowId ? "Update" : "Save"}
          </button>

          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-ink-primary text-surface-card hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            <Play size={13} />
            {isRunning ? "Running..." : "Run Workflow"}
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[270px_1fr_360px] min-h-0">
        {/* Left: Saved Workflows, Templates & Node Palette */}
        <aside className="border-b lg:border-b-0 lg:border-r border-border-hairline bg-surface-card p-4 flex flex-col gap-5 overflow-y-auto scrollbar-calm">
          {userData && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink-secondary">
                  My Saved Workflows
                </span>
                <button
                  type="button"
                  onClick={() =>
                    loadTemplate({
                      name: "New Custom Workflow",
                      defaultInput: "Hello Cairn!",
                      nodes: [
                        {
                          id: "n1",
                          type: "trigger",
                          title: "Prompt Trigger",
                          config: { event: "manual.run" },
                        },
                        {
                          id: "n2",
                          type: "llm",
                          title: "Groq Assistant",
                          config: {
                            model: "groq",
                            systemPrompt: "Respond concisely.",
                            prompt: "{{n1.input}}",
                          },
                        },
                      ],
                    })
                  }
                  className="text-[11px] font-medium text-deep-teal hover:underline cursor-pointer"
                >
                  + New
                </button>
              </div>
              {savedWorkflows.length === 0 ? (
                <p className="text-[12px] text-ink-secondary px-1">
                  No saved workflows yet. Click Save to persist one.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {savedWorkflows.map((wf) => (
                    <div
                      key={wf._id}
                      onClick={() => loadSavedWorkflow(wf)}
                      className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-[12.5px] cursor-pointer transition-colors ${
                        activeWorkflowId === wf._id
                          ? "bg-surface-subtle border-deep-teal text-ink-primary font-medium"
                          : "bg-alabaster border-border-hairline text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        <Workflow size={13} className="text-deep-teal shrink-0" />
                        <span className="truncate">{wf.name}</span>
                      </span>
                      <button
                        type="button"
                        aria-label="Delete saved workflow"
                        onClick={(e) => handleDeleteSaved(wf._id, e)}
                        className="opacity-0 group-hover:opacity-100 text-ink-secondary hover:text-danger cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-2">
              Starter Templates
            </div>
            <div className="flex flex-col gap-1.5">
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => loadTemplate(tpl)}
                  className="text-left px-3 py-2 rounded-lg text-[12.5px] font-medium border bg-alabaster border-border-hairline text-ink-primary hover:border-deep-teal transition-colors cursor-pointer"
                >
                  <div className="truncate">{tpl.name}</div>
                  <div className="text-[11px] font-normal text-ink-secondary truncate mt-0.5">
                    {tpl.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-2">
              Add Node to Canvas
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              {NODE_CATALOG.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleAddNode(item)}
                    className="px-3 py-2 rounded-lg bg-surface-card border border-border-hairline hover:border-deep-teal text-[12.5px] text-ink-primary flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon size={13} className="text-deep-teal shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <Plus size={13} className="text-ink-secondary shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Center: Trigger Bar + Interactive DAG Canvas */}
        <main
          className="relative p-5 sm:p-8 flex flex-col items-center gap-5 overflow-y-auto bg-canvas-warm"
          style={{
            backgroundImage:
              "radial-gradient(rgba(110,109,106,0.28) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          {/* Trigger Input Bar */}
          <div className="w-full max-w-xl rounded-xl bg-surface-card border border-border-hairline p-3.5 shadow-[0_2px_10px_rgba(26,26,26,0.04)] flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11.5px] font-mono text-ink-secondary">
              <span>TRIGGER INPUT ({"{{trigger.input}}"})</span>
              <span>{nodes.length} nodes in DAG</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={triggerInput}
                onChange={(e) => setTriggerInput(e.target.value)}
                placeholder="Enter prompt or input payload for this run..."
                className="flex-1 px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] text-ink-primary outline-none focus:border-deep-teal"
              />
              <button
                type="button"
                onClick={handleRun}
                disabled={isRunning}
                className="px-4 py-2 rounded-lg text-[12.5px] font-medium bg-deep-teal text-white hover:opacity-90 disabled:opacity-60 cursor-pointer shrink-0"
              >
                {isRunning ? "Running..." : "Execute"}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="w-full max-w-xl rounded-xl bg-warm-bronze-container border border-warm-bronze/30 px-4 py-2.5 text-[12.5px] text-on-warm-bronze-container flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && !errorMessage && (
            <div className="w-full max-w-xl rounded-xl bg-trend-up-container px-4 py-2 text-[12.5px] text-on-trend-up-container flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Node Stack */}
          <div className="w-full max-w-md flex flex-col items-center py-2">
            {nodes.map((node, idx) => {
              const isSelected = node.id === selectedNode?.id;
              const step = stepByNodeId.get(node.id);
              return (
                <div key={node.id} className="w-full flex flex-col items-center">
                  <div
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`w-full rounded-xl border p-4 transition-colors cursor-pointer bg-surface-card ${
                      isSelected
                        ? "border-deep-teal shadow-[0_6px_20px_rgba(19,94,91,0.12)]"
                        : "border-border-hairline hover:border-ink-secondary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-deep-teal-container text-on-deep-teal-container uppercase">
                          {node.type}
                        </span>
                        <span className="text-[11px] font-mono text-ink-secondary">
                          {node.id}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {step && (
                          <span
                            className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                              step.status === "passed"
                                ? "bg-trend-up-container text-on-trend-up-container"
                                : "bg-trend-down-container text-on-trend-down-container"
                            }`}
                          >
                            {step.status === "passed"
                              ? `${step.durationMs}ms ✓`
                              : "failed"}
                          </span>
                        )}
                        <button
                          type="button"
                          title="Move up"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveNode(idx, -1);
                          }}
                          className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-secondary hover:text-ink-primary disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          title="Move down"
                          disabled={idx === nodes.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveNode(idx, 1);
                          }}
                          className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-secondary hover:text-ink-primary disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          title="Delete node"
                          disabled={nodes.length <= 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNode(node.id);
                          }}
                          className="w-6 h-6 inline-flex items-center justify-center rounded text-ink-secondary hover:text-danger disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 text-[14.5px] font-semibold text-ink-primary">
                      {node.title}
                    </div>
                  </div>

                  {idx < nodes.length - 1 && (
                    <div className="h-6 w-px bg-border-hairline" />
                  )}
                </div>
              );
            })}
          </div>
        </main>

        {/* Right: Node Config & Live Execution Trace */}
        <aside className="border-t lg:border-t-0 lg:border-l border-border-hairline bg-surface-card p-4 flex flex-col gap-4 overflow-y-auto scrollbar-calm">
          <div className="flex items-center gap-1 bg-alabaster border border-border-hairline rounded-lg p-1">
            <button
              type="button"
              onClick={() => setInspectorTab("config")}
              className={`flex-1 py-1.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                inspectorTab === "config"
                  ? "bg-surface-card text-ink-primary border border-border-hairline"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Configure Node
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab("trace")}
              className={`flex-1 py-1.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                inspectorTab === "trace"
                  ? "bg-surface-card text-ink-primary border border-border-hairline"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Execution Trace
            </button>
          </div>

          {inspectorTab === "config" && selectedNode && (
            <div className="flex flex-col gap-3.5">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                  Node Title ({selectedNode.id})
                </label>
                <input
                  type="text"
                  value={selectedNode.title}
                  onChange={(e) => updateSelectedNode({ title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] text-ink-primary outline-none focus:border-deep-teal"
                />
              </div>

              {priorNodes.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                    Available Variables
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-subtle text-deep-teal">
                      {"{{prev.text}}"}
                    </span>
                    {priorNodes.map((pn) => (
                      <span
                        key={pn.id}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-subtle text-ink-secondary"
                      >
                        {`{{${pn.id}.text}}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedNode.type === "trigger" && (
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                    Event Name
                  </label>
                  <input
                    type="text"
                    value={selectedNode.config?.event || "manual.run"}
                    onChange={(e) => updateSelectedConfig("event", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                  />
                </div>
              )}

              {selectedNode.type === "llm" && (
                <>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      AI Model
                    </label>
                    <select
                      value={selectedNode.config?.model || "groq"}
                      onChange={(e) =>
                        updateSelectedConfig("model", e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] text-ink-primary outline-none focus:border-deep-teal"
                    >
                      <option value="groq">Groq (gpt-oss-120b)</option>
                      <option value="openrouter">OpenRouter (DeepSeek Chat)</option>
                      <option value="gemini">Google Gemini (3.5 Flash Lite)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      System Prompt
                    </label>
                    <textarea
                      rows={2}
                      value={selectedNode.config?.systemPrompt || ""}
                      onChange={(e) =>
                        updateSelectedConfig("systemPrompt", e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] text-ink-primary outline-none focus:border-deep-teal"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      Prompt Template
                    </label>
                    <textarea
                      rows={4}
                      value={selectedNode.config?.prompt || ""}
                      onChange={(e) =>
                        updateSelectedConfig("prompt", e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                    />
                  </div>
                </>
              )}

              {selectedNode.type === "search" && (
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                    Tavily Search Query
                  </label>
                  <textarea
                    rows={3}
                    value={selectedNode.config?.query || ""}
                    onChange={(e) => updateSelectedConfig("query", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                  />
                </div>
              )}

              {selectedNode.type === "http" && (
                <>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      HTTP Method
                    </label>
                    <select
                      value={selectedNode.config?.method || "GET"}
                      onChange={(e) =>
                        updateSelectedConfig("method", e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      Endpoint URL
                    </label>
                    <input
                      type="text"
                      value={selectedNode.config?.url || ""}
                      onChange={(e) => updateSelectedConfig("url", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      JSON Body (optional)
                    </label>
                    <textarea
                      rows={3}
                      value={selectedNode.config?.body || ""}
                      onChange={(e) => updateSelectedConfig("body", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                    />
                  </div>
                </>
              )}

              {selectedNode.type === "condition" && (
                <>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      Left Value
                    </label>
                    <input
                      type="text"
                      value={selectedNode.config?.left || "{{prev.text}}"}
                      onChange={(e) => updateSelectedConfig("left", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      Operator
                    </label>
                    <select
                      value={selectedNode.config?.operator || "not_empty"}
                      onChange={(e) =>
                        updateSelectedConfig("operator", e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] text-ink-primary outline-none focus:border-deep-teal"
                    >
                      <option value="not_empty">Is Not Empty</option>
                      <option value="contains">Contains</option>
                      <option value="equals">Equals</option>
                      <option value="gt">Greater Than</option>
                      <option value="lt">Less Than</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                      Compare Value
                    </label>
                    <input
                      type="text"
                      value={selectedNode.config?.right || ""}
                      onChange={(e) => updateSelectedConfig("right", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                    />
                  </div>
                </>
              )}

              {selectedNode.type === "output" && (
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1">
                    Output Template
                  </label>
                  <textarea
                    rows={4}
                    value={selectedNode.config?.template || "{{prev.text}}"}
                    onChange={(e) =>
                      updateSelectedConfig("template", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono text-ink-primary outline-none focus:border-deep-teal"
                  />
                </div>
              )}
            </div>
          )}

          {inspectorTab === "trace" && (
            <div className="flex flex-col gap-3">
              {!runResult ? (
                <div className="rounded-xl bg-alabaster border border-border-hairline p-4 text-[12.5px] text-ink-secondary">
                  Click <strong>Run Workflow</strong> to execute live nodes and
                  inspect step-by-step inputs, outputs, and latency here.
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-alabaster border border-border-hairline p-3 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-ink-primary">
                      Run Status:{" "}
                      <span
                        className={
                          runResult.status === "passed"
                            ? "text-trend-up"
                            : "text-danger"
                        }
                      >
                        {runResult.status.toUpperCase()}
                      </span>
                    </span>
                    <span className="font-mono text-ink-secondary">
                      {runResult.durationMs}ms total
                    </span>
                  </div>

                  {selectedStep && (
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-ink-secondary mb-1.5">
                        <Terminal size={12} className="text-deep-teal" />
                        Selected Node ({selectedStep.nodeId}) Output
                      </div>
                      <pre className="rounded-xl bg-canvas-warm border border-border-hairline p-3 text-[11.5px] font-mono text-ink-primary overflow-x-auto whitespace-pre-wrap break-words max-h-56">
                        {selectedStep.error
                          ? `ERROR: ${selectedStep.error}`
                          : JSON.stringify(selectedStep.output, null, 2)}
                      </pre>
                    </div>
                  )}

                  {runResult.finalOutput && (
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-deep-teal mb-1.5">
                        Final Workflow Output
                      </div>
                      <div className="rounded-xl bg-canvas-warm border border-border-hairline p-3 text-[12.5px] text-ink-primary whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
                        {runResult.finalOutput.text ||
                          JSON.stringify(runResult.finalOutput, null, 2)}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
