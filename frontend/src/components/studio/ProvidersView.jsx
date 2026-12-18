import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  createProviderApi,
  deleteProviderApi,
  fetchProviders,
  testProviderApi,
  updateProviderApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal } from "./StudioShared";

const EMPTY_FORM = {
  name: "",
  key: "",
  protocol: "ollama",
  baseUrl: "http://localhost:11434/v1",
  apiKey: "",
  isDefault: false,
  modelsText: "llama3.1 (chat)\nnomic-embed-text (embedding)",
};

function parseModelsText(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^([^\s(]+)\s*(?:\((chat|embedding)\))?/i);
      const key = m ? m[1] : line;
      const type = m?.[2]?.toLowerCase() === "embedding" ? "embedding" : "chat";
      return { key, name: key, type, enabled: true };
    });
}

export default function ProvidersView() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      setProviders(await fetchProviders());
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load providers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchProviders()
      .then((res) => {
        if (!active) return;
        setProviders(res);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load providers.");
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
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      key: p.key,
      protocol: p.protocol,
      baseUrl: p.baseUrl || "",
      apiKey: "",
      isDefault: Boolean(p.isDefault),
      modelsText: (p.models || []).map((m) => `${m.key} (${m.type})`).join("\n"),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        name: form.name,
        key: form.key,
        protocol: form.protocol,
        baseUrl: form.baseUrl,
        ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
        isDefault: form.isDefault,
        models: parseModelsText(form.modelsText),
      };
      if (editing) {
        await updateProviderApi(editing._id, payload);
      } else {
        await createProviderApi(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save provider.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    try {
      await deleteProviderApi(p._id);
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete provider.");
    }
  };

  const handleTest = async (p) => {
    try {
      const res = await testProviderApi(p._id);
      setTestResult({ name: p.name, ...res });
    } catch (err) {
      setTestResult({ name: p.name, ok: false, message: err?.message || "Test failed" });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">
            Model providers
          </h1>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            Where model calls are sent, and whether the credentials to send them exist.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium hover:opacity-95 cursor-pointer"
        >
          <Plus size={15} />
          Add Provider
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-trend-down-container text-on-trend-down-container text-[13px]">
          {error}
        </div>
      )}

      {testResult && (
        <div
          className={`p-3 rounded-lg text-[13px] flex items-center justify-between ${
            testResult.ok
              ? "bg-trend-up-container text-on-trend-up-container"
              : "bg-warm-bronze-container text-on-warm-bronze-container"
          }`}
        >
          <span>
            <strong>{testResult.name}:</strong>{" "}
            {testResult.ok
              ? `Connected (${testResult.latencyMs ?? 0}ms${
                  testResult.discoveredModels?.length
                    ? `, ${testResult.discoveredModels.length} models`
                    : ""
                })`
              : testResult.message || "Check failed"}
          </span>
          <button
            type="button"
            onClick={() => setTestResult(null)}
            className="text-[12px] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">KEY</th>
              <th className="py-3 px-4">PROTOCOL</th>
              <th className="py-3 px-4">BASE URL</th>
              <th className="py-3 px-4">API KEY</th>
              <th className="py-3 px-4">MODELS</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-ink-secondary">
                  Loading providers...
                </td>
              </tr>
            ) : providers.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-ink-secondary">
                  No providers configured yet.
                </td>
              </tr>
            ) : (
              providers.map((p) => (
                <tr key={p._id} className="hover:bg-canvas-warm/60">
                  <td className="py-3.5 px-4 font-semibold text-ink-primary">
                    <div className="flex items-center gap-2">
                      <span>{p.name}</span>
                      {p.isDefault && <StatusBadge tone="teal">default</StatusBadge>}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[12px] text-ink-secondary">{p.key}</td>
                  <td className="py-3.5 px-4 text-ink-primary capitalize">{p.protocol}</td>
                  <td className="py-3.5 px-4 font-mono text-[12px] text-ink-secondary">
                    {p.baseUrl || "—"}
                  </td>
                  <td className="py-3.5 px-4">
                    {p.hasApiKey ? (
                      <StatusBadge tone="success">configured</StatusBadge>
                    ) : (
                      <StatusBadge tone="warning">missing</StatusBadge>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">{p.modelCount ?? 0}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge tone={p.status === "usable" ? "success" : "warning"}>
                      {p.status}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTest(p)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] text-ink-primary hover:bg-surface-subtle cursor-pointer"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] text-ink-primary hover:bg-surface-subtle cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="px-2.5 py-1 rounded border border-trend-down/30 text-[12px] text-trend-down hover:bg-trend-down-container cursor-pointer inline-flex items-center gap-1"
                      >
                        <Trash2 size={12} />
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
        title={editing ? `Edit Provider: ${editing.name}` : "Add Model Provider"}
        subtitle="Configure protocol, endpoint base URL, credentials, and available models."
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-primary">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ollama (local)"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-primary">
              Key
              <input
                required
                disabled={Boolean(editing)}
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value })}
                placeholder="ollama"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono disabled:opacity-60"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-primary">
              Protocol
              <select
                value={form.protocol}
                onChange={(e) => setForm({ ...form, protocol: e.target.value })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              >
                <option value="ollama">Ollama</option>
                <option value="openai">OpenAI-Compatible</option>
                <option value="groq">Groq</option>
                <option value="google">Google Gemini</option>
                <option value="openrouter">OpenRouter</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-primary">
              Base URL
              <input
                value={form.baseUrl}
                onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                placeholder="http://localhost:11434/v1"
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-primary">
            API Key {editing && "(leave blank to keep existing)"}
            <input
              type="password"
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder="sk-... or ollama-local"
              className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
            />
          </label>

          <label className="flex flex-col gap-1 text-[12.5px] font-medium text-ink-primary">
            Registered Models (one per line: `model-key (chat|embedding)`)
            <textarea
              rows={3}
              value={form.modelsText}
              onChange={(e) => setForm({ ...form, modelsText: e.target.value })}
              className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-[13px] text-ink-primary cursor-pointer">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
            />
            Set as default provider for tenant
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
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Provider"}
            </button>
          </div>
        </form>
      </StudioModal>
    </div>
  );
}
