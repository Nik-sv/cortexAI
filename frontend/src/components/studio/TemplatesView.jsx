import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  createTemplateApi,
  deleteTemplateApi,
  fetchTemplates,
  updateTemplateApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal } from "./StudioShared";

const EMPTY = {
  key: "",
  name: "",
  subtitle: "",
  purpose: "",
  providerKey: "",
  model: "",
  systemPrompt: "",
  order: 1,
  active: true,
};

export default function TemplatesView() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    try {
      setLoading(true);
      setTemplates(await fetchTemplates());
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load templates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchTemplates()
      .then((res) => {
        if (!active) return;
        setTemplates(res);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load templates.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, order: templates.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      key: t.key,
      name: t.name,
      subtitle: t.subtitle || "",
      purpose: t.purpose || "",
      providerKey: t.providerKey || "",
      model: t.model || "",
      systemPrompt: t.systemPrompt || "",
      order: t.order || 1,
      active: t.active !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateTemplateApi(editing._id, form);
      } else {
        await createTemplateApi(form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save template.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-border-hairline bg-surface-card text-[13px] font-medium text-ink-primary hover:bg-surface-subtle cursor-pointer mb-3"
        >
          <Plus size={14} />
          New Template
        </button>

        <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">
          Agent Templates
        </h1>
        <p className="text-[13.5px] text-ink-secondary mt-0.5">
          Pre-defined agent configurations for the gallery.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-trend-down-container text-on-trend-down-container text-[13px]">
          {error}
        </div>
      )}

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
              <th className="py-3 px-4">KEY</th>
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">PURPOSE</th>
              <th className="py-3 px-4">ACTIVE</th>
              <th className="py-3 px-4">ORDER</th>
              <th className="py-3 px-4">MODEL</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  Loading templates...
                </td>
              </tr>
            ) : (
              templates.map((t) => (
                <tr key={t._id} className="hover:bg-canvas-warm/60">
                  <td className="py-3.5 px-4 font-mono text-[12px] text-[#C25D8E]">{t.key}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink-primary">{t.name}</div>
                    {t.subtitle && (
                      <div className="text-[12px] text-ink-secondary">{t.subtitle}</div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">{t.purpose || "—"}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge tone={t.active !== false ? "success" : "neutral"}>
                      {t.active !== false ? "Yes" : "No"}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">{t.order}</td>
                  <td className="py-3.5 px-4 font-mono text-[12px] text-ink-secondary">
                    {t.model || "—"}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewing(t)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteTemplateApi(t._id);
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

      <StudioModal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name || ""}
        subtitle={`Key: ${viewing?.key || ""}`}
      >
        {viewing && (
          <div className="flex flex-col gap-3 text-[13px]">
            <div>
              <strong>Purpose:</strong> {viewing.purpose || "—"}
            </div>
            <div>
              <strong>Model:</strong> {viewing.model || "Default"}
            </div>
            <div>
              <strong>System Prompt:</strong>
              <pre className="mt-1 p-3 rounded-lg bg-alabaster border border-border-hairline whitespace-pre-wrap font-mono text-[12px]">
                {viewing.systemPrompt}
              </pre>
            </div>
          </div>
        )}
      </StudioModal>

      <StudioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Template: ${editing.name}` : "New Agent Template"}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Key
              <input
                required
                disabled={Boolean(editing)}
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value })}
                placeholder="customer-support"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono disabled:opacity-60"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Customer Support Agent"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Subtitle
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Support from KB"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Purpose
              <input
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                placeholder="Answers from KB"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Provider Key
              <input
                value={form.providerKey}
                onChange={(e) => setForm({ ...form, providerKey: e.target.value })}
                placeholder="ollama"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
              />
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
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Order
              <input
                type="number"
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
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
          <label className="inline-flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Active in gallery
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
              Save Template
            </button>
          </div>
        </form>
      </StudioModal>
    </div>
  );
}
