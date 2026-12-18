import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { fetchStudioAnalytics, fetchUsageLogs } from "../../features/studioApi";

export default function AnalyticsView({ onNavigate }) {
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchStudioAnalytics(), fetchUsageLogs(20)])
      .then(([a, l]) => {
        setAnalytics(a);
        setLogs(Array.isArray(l) ? l : []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <button
          type="button"
          onClick={() => onNavigate?.("agents")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-hairline bg-surface-card text-[12.5px] font-medium text-ink-secondary hover:text-ink-primary cursor-pointer mb-3"
        >
          <ArrowLeft size={14} />
          Back To Agents
        </button>

        <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">
          Agent Analytics
        </h1>
        <p className="text-[13.5px] text-ink-secondary mt-0.5">
          Usage, cost and reliability across all agents in your tenant.
        </p>
      </div>

      {/* 4 Colored Summary Cards matching AI Studio */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-[#0F766E] to-[#115E59] shadow-sm">
          <div className="text-[12.5px] font-medium opacity-90">Total Calls</div>
          <div className="text-[32px] font-semibold mt-1 leading-tight">
            {loading ? "—" : (analytics?.totalCalls ?? 0).toLocaleString()}
          </div>
          <span className="inline-block mt-2 px-2 py-0.5 rounded bg-white/20 text-[11px] font-medium">
            {analytics?.callsLast30Days ?? 0} last 30 days
          </span>
        </div>

        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-[#0284C7] to-[#0369A1] shadow-sm">
          <div className="text-[12.5px] font-medium opacity-90">Total Tokens</div>
          <div className="text-[32px] font-semibold mt-1 leading-tight">
            {loading ? "—" : (analytics?.totalTokens ?? 0).toLocaleString()}
          </div>
          <span className="inline-block mt-2 px-2 py-0.5 rounded bg-white/20 text-[11px] font-medium">
            {(analytics?.tokensLast30Days ?? 0).toLocaleString()} last 30 days
          </span>
        </div>

        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-[#65A30D] to-[#4D7C0F] shadow-sm">
          <div className="text-[12.5px] font-medium opacity-90">Estimated Cost</div>
          <div className="text-[32px] font-semibold mt-1 leading-tight">
            ₹ {(analytics?.estimatedCost ?? 0).toFixed(2)}
          </div>
          <span className="inline-block mt-2 px-2 py-0.5 rounded bg-white/20 text-[11px] font-medium">
            ₹ {(analytics?.costLast30Days ?? 0).toFixed(2)} last 30 days
          </span>
        </div>

        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-[#D97706] to-[#B45309] shadow-sm">
          <div className="text-[12.5px] font-medium opacity-90">Failure Rate</div>
          <div className="text-[32px] font-semibold mt-1 leading-tight">
            {analytics?.failureRate ?? 0}%
          </div>
          <span className="inline-block mt-2 px-2 py-0.5 rounded bg-white/20 text-[11px] font-medium">
            {analytics?.failedCalls ?? 0} of {analytics?.totalCalls ?? 0} failed
          </span>
        </div>
      </div>

      {/* Top Agents by Usage */}
      <div className="flex flex-col gap-2">
        <h2 className="text-[16px] font-semibold text-ink-primary">Top Agents by Usage</h2>
        {!analytics?.topAgentsByUsage?.length ? (
          <div className="p-4 rounded-xl bg-[#DCEEF5] text-[#1D4E63] text-[13px] border border-[#BFDDE8]">
            No usage data yet. Agent activity will appear here after the first run.
          </div>
        ) : (
          <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 px-4">TARGET</th>
                  <th className="py-2.5 px-4">TYPE</th>
                  <th className="py-2.5 px-4">CALLS</th>
                  <th className="py-2.5 px-4">TOKENS</th>
                  <th className="py-2.5 px-4">AVG LATENCY</th>
                  <th className="py-2.5 px-4">FAILED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline">
                {analytics.topAgentsByUsage.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-4 font-semibold text-ink-primary">{row.targetName}</td>
                    <td className="py-2.5 px-4 font-mono text-[12px] text-ink-secondary">
                      {row.targetType}
                    </td>
                    <td className="py-2.5 px-4">{row.calls}</td>
                    <td className="py-2.5 px-4">{row.tokens.toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono text-[12px]">{row.avgDurationMs}ms</td>
                    <td className="py-2.5 px-4">{row.failedCalls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Call Logs */}
      {logs.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-[16px] font-semibold text-ink-primary">Recent Executions</h2>
          <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 px-4">TIME</th>
                  <th className="py-2.5 px-4">TARGET</th>
                  <th className="py-2.5 px-4">MODEL</th>
                  <th className="py-2.5 px-4">TOKENS</th>
                  <th className="py-2.5 px-4">LATENCY</th>
                  <th className="py-2.5 px-4">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline">
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2 px-4 font-mono text-[11.5px] text-ink-secondary">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2 px-4 font-medium text-ink-primary">
                      {log.targetName || log.targetType}
                    </td>
                    <td className="py-2 px-4 font-mono text-[11.5px] text-ink-secondary">
                      {log.model || log.providerKey || "—"}
                    </td>
                    <td className="py-2 px-4">{log.totalTokens}</td>
                    <td className="py-2 px-4 font-mono text-[11.5px]">{log.durationMs}ms</td>
                    <td className="py-2 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          log.status === "success"
                            ? "bg-trend-up-container text-on-trend-up-container"
                            : "bg-trend-down-container text-on-trend-down-container"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
