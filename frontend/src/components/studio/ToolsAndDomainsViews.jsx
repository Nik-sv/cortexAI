import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  addAllowedDomainApi,
  createToolApi,
  deleteAllowedDomainApi,
  deleteToolApi,
  fetchAccounts,
  fetchCurrentTenant,
  fetchTools,
  updateAccountRoleApi,
  updateAllowedDomainApi,
  updateTenantNameApi,
  updateToolApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal } from "./StudioShared";

export function ToolsView() {
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ key: "", name: "", description: "", type: "http_request", url: "" });

  const load = async () => {
    setLoading(true);
    try {
      setTools(await fetchTools());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchTools()
      .then((res) => {
        if (active) setTools(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await createToolApi({
      key: form.key,
      name: form.name,
      description: form.description,
      type: form.type,
      config: form.url ? { method: "GET", url: form.url } : {},
    });
    setOpen(false);
    setForm({ key: "", name: "", description: "", type: "http_request", url: "" });
    await load();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">Tools</h1>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            Reusable capabilities that agents can invoke during execution.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer"
        >
          <Plus size={15} />
          New Tool
        </button>
      </div>

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              <th className="py-3 px-4">KEY</th>
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">TYPE</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-ink-secondary">
                  Loading tools...
                </td>
              </tr>
            ) : (
              tools.map((t) => (
                <tr key={t._id}>
                  <td className="py-3 px-4 font-mono text-[12px] text-[#C25D8E]">{t.key}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink-primary">{t.name}</div>
                    <div className="text-[12px] text-ink-secondary">{t.description}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-[12px]">{t.type}</td>
                  <td className="py-3 px-4">
                    <StatusBadge tone={t.enabled ? "success" : "neutral"}>
                      {t.enabled ? "enabled" : "disabled"}
                    </StatusBadge>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateToolApi(t._id, { enabled: !t.enabled });
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] cursor-pointer"
                      >
                        {t.enabled ? "Disable" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteToolApi(t._id);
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

      <StudioModal open={open} onClose={() => setOpen(false)} title="New Tool">
        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <input
            required
            placeholder="tool-key"
            value={form.key}
            onChange={(e) => setForm({ ...form, key: e.target.value })}
            className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
          />
          <input
            required
            placeholder="Tool Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
          >
            <option value="http_request">HTTP Request</option>
            <option value="web_search">Web Search</option>
            <option value="kb_retrieval">KB Retrieval</option>
            <option value="custom">Custom</option>
          </select>
          <input
            placeholder="Optional HTTP GET URL"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
          />
          <input
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-lg border border-border-hairline text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer"
            >
              Create Tool
            </button>
          </div>
        </form>
      </StudioModal>
    </div>
  );
}

export function AllowedDomainsView() {
  const [tenant, setTenant] = useState(null);
  const [domain, setDomain] = useState("");
  const [label, setLabel] = useState("");
  const [tenantName, setTenantName] = useState("");

  const load = async () => {
    const t = await fetchCurrentTenant();
    setTenant(t);
    setTenantName(t.name || "");
  };

  useEffect(() => {
    let active = true;
    fetchCurrentTenant().then((t) => {
      if (!active) return;
      setTenant(t);
      setTenantName(t.name || "");
    });
    return () => {
      active = false;
    };
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!domain.trim()) return;
    await addAllowedDomainApi({ domain: domain.trim(), label: label.trim() });
    setDomain("");
    setLabel("");
    await load();
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">
          Allowed Domains
        </h1>
        <p className="text-[13.5px] text-ink-secondary mt-0.5">
          Origins permitted to embed or call published chatbots for{" "}
          <strong>{tenant?.name || "My Organisation"}</strong>.
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await updateTenantNameApi(tenantName);
          await load();
        }}
        className="bg-surface-card border border-border-hairline rounded-xl p-4 flex flex-wrap items-center gap-3"
      >
        <span className="text-[13px] font-medium text-ink-secondary">Tenant Name:</span>
        <input
          value={tenantName}
          onChange={(e) => setTenantName(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded-lg border border-border-hairline text-[12.5px] font-medium hover:bg-surface-subtle cursor-pointer"
        >
          Update Tenant
        </button>
      </form>

      <form
        onSubmit={handleAdd}
        className="bg-surface-card border border-border-hairline rounded-xl p-4 flex flex-wrap gap-2.5"
      >
        <input
          required
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="https://app.example.com"
          className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
        />
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Label (e.g. Production Web)"
          className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer"
        >
          <Plus size={14} /> Add Domain
        </button>
      </form>

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              <th className="py-3 px-4">ORIGIN / DOMAIN</th>
              <th className="py-3 px-4">LABEL</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {(tenant?.allowedDomains || []).map((d) => (
              <tr key={d._id}>
                <td className="py-3 px-4 font-mono text-[12.5px]">{d.domain}</td>
                <td className="py-3 px-4 text-ink-secondary">{d.label || "—"}</td>
                <td className="py-3 px-4">
                  <StatusBadge tone={d.enabled ? "success" : "neutral"}>
                    {d.enabled ? "enabled" : "disabled"}
                  </StatusBadge>
                </td>
                <td className="py-3 px-4">
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateAllowedDomainApi(d._id, { enabled: !d.enabled });
                        await load();
                      }}
                      className="px-2.5 py-1 rounded border border-border-hairline text-[12px] cursor-pointer"
                    >
                      {d.enabled ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAllowedDomainApi(d._id);
                        await load();
                      }}
                      className="px-2.5 py-1 rounded border border-trend-down/30 text-[12px] text-trend-down cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AccountsView() {
  const [data, setData] = useState({ accounts: [], roles: [] });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setData(await fetchAccounts());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAccounts()
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">Accounts</h1>
        <p className="text-[13.5px] text-ink-secondary mt-0.5">
          Manage tenant members, assigned roles, and RBAC permission scopes.
        </p>
      </div>

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              <th className="py-3 px-4">USER</th>
              <th className="py-3 px-4">ROLE</th>
              <th className="py-3 px-4">PERMISSIONS</th>
              <th className="py-3 px-4">PLAN</th>
              <th className="py-3 px-4">CREDITS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-ink-secondary">
                  Loading accounts...
                </td>
              </tr>
            ) : (
              data.accounts.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink-primary">{u.name || "User"}</div>
                    <div className="text-[12px] text-ink-secondary">{u.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role || "builder"}
                      onChange={async (e) => {
                        await updateAccountRoleApi(u._id, { role: e.target.value });
                        await load();
                      }}
                      className="px-2.5 py-1 rounded bg-alabaster border border-border-hairline text-[12.5px] font-medium"
                    >
                      {(data.roles || ["owner", "admin", "builder", "viewer"]).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary">
                    {(u.permissions || []).length} permissions
                  </td>
                  <td className="py-3 px-4 capitalize">{u.plan || "free"}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px]">{u.credits ?? 0}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
