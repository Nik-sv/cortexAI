import { useMemo, useState } from "react";
import { Coins, Search, Shield, UserCheck } from "lucide-react";
import { updateAdminUser } from "../../features/adminApi";

const PLANS = ["free", "starter", "pro"];

export default function UsersTab({
  users = [],
  currentUserId,
  globalSearch = "",
  onUserUpdated,
}) {
  const [query, setQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState("");

  const filtered = useMemo(() => {
    const q = (query || globalSearch).trim().toLowerCase();
    return users.filter((u) => {
      const matchesPlan = planFilter === "all" || (u.plan || "free") === planFilter;
      const matchesQuery =
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        String(u._id || "").toLowerCase().includes(q);
      return matchesPlan && matchesQuery;
    });
  }, [users, query, globalSearch, planFilter]);

  const handleAdjust = async (userId, payload, label) => {
    try {
      setBusyId(userId);
      setFeedback("");
      const updated = await updateAdminUser(userId, payload);
      onUserUpdated?.(updated);
      setFeedback(`Updated ${updated.email || updated.name}: ${label}`);
    } catch (error) {
      setFeedback(error?.response?.data?.message || "Failed to update user.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface-card border border-border-subtle rounded-xl p-4 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, email, or user ID..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-canvas-warm border border-border-subtle text-[13px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {["all", ...PLANS].map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setPlanFilter(tier)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium capitalize cursor-pointer transition ${
                planFilter === tier
                  ? "bg-surface-subtle text-ink-primary"
                  : "bg-surface-card border border-border-subtle text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-deep-teal-container border border-deep-teal/20 text-[12.5px] text-on-deep-teal-container flex items-center gap-2">
          <UserCheck size={14} />
          {feedback}
        </div>
      )}

      <div className="bg-surface-card border border-border-subtle rounded-xl shadow-[0_1px_2px_rgba(26,26,26,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas-warm text-[12px] font-medium text-ink-secondary">
                <th className="py-3 px-5">User</th>
                <th className="py-3 px-4">Tier</th>
                <th className="py-3 px-4">Credit Balance</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-ink-secondary">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const pct = Math.min(
                    100,
                    Math.round(
                      ((u.credits || 0) / Math.max(1, u.totalCredits || 100)) * 100
                    )
                  );
                  const isSelf = String(u._id) === String(currentUserId);
                  const isBusy = busyId === u._id;

                  return (
                    <tr key={u._id} className="hover:bg-canvas-warm transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-deep-teal text-white flex items-center justify-center text-[12px] font-medium shrink-0">
                            {(u.name || u.email || "U")[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-ink-primary flex items-center gap-1.5">
                              <span className="truncate">{u.name || "Unnamed"}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-full bg-deep-teal-container text-on-deep-teal-container text-[10.5px] font-medium">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[12px] text-ink-secondary truncate">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          disabled={isBusy}
                          value={u.plan || "free"}
                          onChange={(e) =>
                            handleAdjust(
                              u._id,
                              { plan: e.target.value },
                              `plan -> ${e.target.value}`
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-canvas-warm border border-border-subtle text-[12px] font-mono text-ink-primary capitalize outline-none focus:border-deep-teal cursor-pointer"
                        >
                          {PLANS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4 min-w-[180px]">
                        <div className="flex items-center justify-between text-[12px] font-mono mb-1">
                          <span className="text-warm-bronze font-medium flex items-center gap-1">
                            <Coins size={12} />
                            {u.credits ?? 0}
                          </span>
                          <span className="text-ink-secondary">
                            / {u.totalCredits ?? 100} cr
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                          <div
                            className="h-full rounded-full bg-deep-teal"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdjust(u._id, { creditDelta: 100 }, "+100 credits")
                            }
                            className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-border-hairline/60 text-[12px] font-mono text-ink-primary cursor-pointer disabled:opacity-50"
                          >
                            +100 cr
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdjust(u._id, { creditDelta: 500 }, "+500 credits")
                            }
                            className="px-2.5 py-1 rounded-lg bg-deep-teal-container hover:opacity-85 text-[12px] font-mono text-on-deep-teal-container cursor-pointer disabled:opacity-50"
                          >
                            +500 cr
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-[12px] text-ink-secondary flex items-center gap-1.5 px-1">
        <Shield size={13} className="text-deep-teal" />
        Changes persist to MongoDB and update active Redis sessions immediately.
      </div>
    </div>
  );
}
