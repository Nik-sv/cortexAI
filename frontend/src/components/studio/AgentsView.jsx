import { useEffect, useState } from "react";
import { BarChart3, Plus } from "lucide-react";
import {
  archiveStudioAgentApi,
  createStudioAgentApi,
  deleteStudioAgentApi,
  fetchKnowledgeBases,
  fetchProviders,
  fetchStudioAgents,
  fetchTools,
  publishStudioAgentApi,
  testStudioAgentApi,
  updateStudioAgentApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal, TestPlaygroundModal } from "./StudioShared";

export default function AgentsView({ onNavigate }) {
  const [agents, setAgents] = useState([]);
  const [kbs, setKbs] = useState([]);
  const [tools, setTools] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [testTarget, setTestTarget] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    purpose: "",
    providerKey: "",
    model: "",
    systemPrompt: "",
    kbIds: [],
    toolKeys: [],
  });

  const load = async () => {
    try {
      setLoading(true);
      const [a, k, t, p] = await Promise.all([
        fetchStudioAgents(),
        fetchKnowledgeBases(),
        fetchTools(),
        fetchProviders(),
      ]);
      setAgents(a);
      setKbs(k);
      setTools(t);
      setProviders(p);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load agents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchStudioAgents(),
      fetchKnowledgeBases(),
      fetchTools(),
      fetchProviders(),
    ])
      .then(([a, k, t, p]) => {
        if (!active) return;
        setAgents(a);
        setKbs(k);
        setTools(t);
        setProviders(p);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load agents.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm({
      name: "",
      description: "",
      purpose: "",
      providerKey: "",
      model: "",
      systemPrompt: "You are an autonomous AI Studio agent.",
      kbIds: [],
      toolKeys: [],
    });
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      name: a.name,
      description: a.description || "",
      purpose: a.purpose || "",
      providerKey: a.providerKey || "",
      model: a.model || "",
      systemPrompt: a.systemPrompt || "",
      kbIds: a.kbIds || [],
      toolKeys: a.toolKeys || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) {
      await updateStudioAgentApi(editing._id, form);
    } else {
      await createStudioAgentApi(form);
    }
    setModalOpen(false);
    await load();
  };

  const toggleItem = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((x) => x !== value)
        : [...prev[field], value],
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">Agents</h1>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            Goal-oriented AI agents wired to tools, providers, and knowledge bases.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate?.("analytics")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-hairline bg-surface-card text-[13px] font-medium text-ink-primary hover:bg-surface-subtle cursor-pointer"
          >
            <BarChart3 size={14} />
            Analytics
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium hover:opacity-95 cursor-pointer"
          >
            <Plus size={15} />
            New Agent
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-trend-down-container text-on-trend-down-container text-[13px]">
          {error}
        </div>
      )}

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">MODEL</th>
              <th className="py-3 px-4">KNOWLEDGE</th>
              <th className="py-3 px-4">TOOLS</th>
              <th className="py-3 px-4">VERSION</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  Loading agents...
                </td>
              </tr>
            ) : agents.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  No custom agents created yet. Click &ldquo;New Agent&rdquo; to create one.
                </td>
              </tr>
            ) : (
              agents.map((a) => (
                <tr key={a._id} className="hover:bg-canvas-warm/60">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink-primary">{a.name}</div>
                    <div className="text-[12px] text-ink-secondary">
                      {a.purpose || a.description || "—"}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[12px] text-ink-secondary">
                    {a.model || "default"}
                  </td>
                  <td className="py-3.5 px-4">{a.knowledgeCount ?? 0}</td>
                  <td className="py-3.5 px-4">{a.toolCount ?? 0}</td>
                  <td className="py-3.5 px-4 font-mono text-[12px]">{a.versionLabel}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge
                      tone={
                        a.status === "published"
                          ? "success"
                          : a.status === "archived"
                          ? "neutral"
                          : "warning"
                      }
                    >
                      {a.status}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTestTarget(a)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await publishStudioAgentApi(a._id, "Published from Agents");
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-deep-teal/40 text-[12px] text-deep-teal hover:bg-deep-teal-container cursor-pointer"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await archiveStudioAgentApi(a._id);
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-warm-bronze/40 text-[12px] text-warm-bronze cursor-pointer"
                      >
                        Archive
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteStudioAgentApi(a._id);
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-trend-down/30 text-[12px] text-trend-down cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <StudioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Agent: ${editing.name}` : "New Agent"}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="My Support Agent"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Purpose
              <input
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                placeholder="Research summaries"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Provider
              <select
                value={form.providerKey}
                onChange={(e) => setForm({ ...form, providerKey: e.target.value })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              >
                <option value="">Default Provider</option>
                {providers.map((p) => (
                  <option key={p._id} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Model
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="llama3.1"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
              />
            </label>
          </div>
          <div>
            <div className="text-[12.5px] font-medium mb-1">Knowledge Bases</div>
            <div className="flex flex-wrap gap-2">
              {kbs.map((kb) => (
                <label
                  key={kb._id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-border-hairline bg-alabaster text-[12px] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.kbIds.includes(kb._id)}
                    onChange={() => toggleItem("kbIds", kb._id)}
                  />
                  {kb.name}
                </label>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] font-medium mb-1">Tools</div>
            <div className="flex flex-wrap gap-2">
              {tools.map((t) => (
                <label
                  key={t._id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-border-hairline bg-alabaster text-[12px] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.toolKeys.includes(t.key)}
                    onChange={() => toggleItem("toolKeys", t.key)}
                  />
                  {t.name}
                </label>
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-1 text-[12.5px] font-medium">
            System Prompt
            <textarea
              rows={3}
              value={form.systemPrompt}
              onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
              className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-border-hairline text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer"
            >
              Save Agent
            </button>
          </div>
        </form>
      </StudioModal>

      <TestPlaygroundModal
        open={Boolean(testTarget)}
        onClose={() => setTestTarget(null)}
        title={testTarget?.name || ""}
        onRun={(payload) => testStudioAgentApi(testTarget._id, payload)}
      />
    </div>
  );
}
