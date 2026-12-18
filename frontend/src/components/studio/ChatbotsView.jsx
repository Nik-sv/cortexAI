import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  archiveChatbotApi,
  createChatbotApi,
  deleteChatbotApi,
  fetchChatbots,
  fetchKnowledgeBases,
  fetchProviders,
  fetchTemplates,
  publishChatbotApi,
  testChatbotApi,
  updateChatbotApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal, TestPlaygroundModal } from "./StudioShared";

export default function ChatbotsView() {
  const [chatbots, setChatbots] = useState([]);
  const [kbs, setKbs] = useState([]);
  const [providers, setProviders] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [testTarget, setTestTarget] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    audience: "internal",
    providerKey: "",
    model: "",
    systemPrompt: "",
    kbIds: [],
  });

  const load = async () => {
    try {
      setLoading(true);
      const [bots, kbList, provList, tplList] = await Promise.all([
        fetchChatbots(),
        fetchKnowledgeBases(),
        fetchProviders(),
        fetchTemplates(),
      ]);
      setChatbots(bots);
      setKbs(kbList);
      setProviders(provList);
      setTemplates(tplList);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load chatbots.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchChatbots(),
      fetchKnowledgeBases(),
      fetchProviders(),
      fetchTemplates(),
    ])
      .then(([bots, kbList, provList, tplList]) => {
        if (!active) return;
        setChatbots(bots);
        setKbs(kbList);
        setProviders(provList);
        setTemplates(tplList);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load chatbots.");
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
      audience: "internal",
      providerKey: "",
      model: "",
      systemPrompt:
        "You are a helpful conversational assistant. Answer questions accurately from the attached knowledge bases.",
      kbIds: [],
    });
    setModalOpen(true);
  };

  const openEdit = (bot) => {
    setEditing(bot);
    setForm({
      name: bot.name,
      description: bot.description || "",
      audience: bot.audience || "internal",
      providerKey: bot.providerKey || "",
      model: bot.model || "",
      systemPrompt: bot.systemPrompt || "",
      kbIds: bot.kbIds || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateChatbotApi(editing._id, form);
      } else {
        await createChatbotApi(form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save chatbot.");
    }
  };

  const toggleKb = (id) => {
    setForm((prev) => ({
      ...prev,
      kbIds: prev.kbIds.includes(id)
        ? prev.kbIds.filter((x) => x !== id)
        : [...prev.kbIds, id],
    }));
  };

  const activeProviderModels =
    providers.find((p) => p.key === form.providerKey)?.models?.filter((m) => m.type === "chat") ||
    [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">Chatbots</h1>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            Conversational assistants that answer from your knowledge bases.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTemplateModalOpen(true)}
            className="px-3.5 py-2 rounded-lg border border-border-hairline bg-surface-card text-[13px] font-medium text-ink-primary hover:bg-surface-subtle cursor-pointer"
          >
            Start From A Template
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium hover:opacity-95 cursor-pointer"
          >
            <Plus size={15} />
            New Chatbot
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-trend-down-container text-on-trend-down-container text-[13px]">
          {error}
        </div>
      )}

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">AUDIENCE</th>
              <th className="py-3 px-4">MODEL</th>
              <th className="py-3 px-4">KNOWLEDGE</th>
              <th className="py-3 px-4">VERSION</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  Loading chatbots...
                </td>
              </tr>
            ) : (
              chatbots.map((bot) => (
                <tr key={bot._id} className="hover:bg-canvas-warm/60">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink-primary">{bot.name}</div>
                    {bot.description && (
                      <div className="text-[12px] text-ink-secondary">{bot.description}</div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-[#4A5568] text-white text-[11px] font-semibold">
                      {bot.audience}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[12.5px]">
                    {bot.model ? (
                      <span className="font-mono text-ink-primary">{bot.model}</span>
                    ) : (
                      <span className="text-warm-bronze">no model</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">{bot.knowledgeCount ?? 0}</td>
                  <td className="py-3.5 px-4 font-mono text-[12.5px] text-ink-primary">
                    {bot.versionLabel || "draft"}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge
                      tone={
                        bot.status === "published"
                          ? "success"
                          : bot.status === "archived"
                          ? "neutral"
                          : "warning"
                      }
                    >
                      {bot.status}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTestTarget(bot)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await publishChatbotApi(bot._id, "Published from Chatbots");
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-deep-teal/40 text-[12px] text-deep-teal hover:bg-deep-teal-container cursor-pointer"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(bot)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await archiveChatbotApi(bot._id);
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-warm-bronze/40 text-[12px] text-warm-bronze hover:bg-warm-bronze-container cursor-pointer"
                      >
                        Archive
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteChatbotApi(bot._id);
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-trend-down/30 text-[12px] text-trend-down hover:bg-trend-down-container cursor-pointer"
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

      {/* Create / Edit Chatbot Modal */}
      <StudioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Chatbot: ${editing.name}` : "New Chatbot"}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Support Assistant"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Audience
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              >
                <option value="internal">Internal</option>
                <option value="public">Public</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1 text-[12.5px] font-medium">
            Description
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Answers product questions from the handbook."
              className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Provider
              <select
                value={form.providerKey}
                onChange={(e) => setForm({ ...form, providerKey: e.target.value, model: "" })}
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
              {activeProviderModels.length > 0 ? (
                <select
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
                >
                  <option value="">Provider default</option>
                  {activeProviderModels.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.name || m.key}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  placeholder="llama3.1"
                  className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
                />
              )}
            </label>
          </div>
          <div>
            <div className="text-[12.5px] font-medium mb-1">Attached Knowledge Bases</div>
            <div className="flex flex-wrap gap-2">
              {kbs.map((kb) => (
                <label
                  key={kb._id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-border-hairline bg-alabaster text-[12px] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.kbIds.includes(kb._id)}
                    onChange={() => toggleKb(kb._id)}
                  />
                  {kb.name}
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
              Save Chatbot
            </button>
          </div>
        </form>
      </StudioModal>

      {/* Start From Template Modal */}
      <StudioModal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="Start From A Template"
        subtitle="Pick a pre-configured template to create a new chatbot."
      >
        <div className="flex flex-col gap-2.5">
          {templates.map((t) => (
            <button
              key={t._id}
              type="button"
              onClick={async () => {
                await createChatbotApi({ templateKey: t.key });
                setTemplateModalOpen(false);
                await load();
              }}
              className="text-left p-3.5 rounded-lg border border-border-hairline bg-alabaster hover:border-deep-teal cursor-pointer"
            >
              <div className="font-semibold text-[14px] text-ink-primary">{t.name}</div>
              <div className="text-[12.5px] text-ink-secondary">{t.purpose || t.subtitle}</div>
            </button>
          ))}
        </div>
      </StudioModal>

      <TestPlaygroundModal
        open={Boolean(testTarget)}
        onClose={() => setTestTarget(null)}
        title={testTarget?.name || ""}
        onRun={(payload) => testChatbotApi(testTarget._id, payload)}
      />
    </div>
  );
}
