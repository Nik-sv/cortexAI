import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useSelector } from "react-redux";
import { fetchStudioDashboard } from "../../features/studioApi";

export default function DashboardView() {
  const { userData } = useSelector((state) => state.user);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetchStudioDashboard();
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load studio dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchStudioDashboard()
      .then((res) => {
        if (!active) return;
        setData(res);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Unable to load studio dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const permissions =
    data?.permissions?.length > 0 ? data.permissions : userData?.permissions || [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">
            Welcome to AI Studio
          </h1>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            Tenant{" "}
            <span className="font-semibold text-ink-primary">
              {userData?.tenantName || "My Organisation"}
            </span>{" "}
            (id {userData?.tenantNumber || 1})
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-card border border-border-hairline text-[12.5px] font-medium text-ink-primary hover:bg-surface-subtle cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-trend-down-container text-on-trend-down-container text-[13px]">
          {error}
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-border-hairline rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
            PROVIDERS
          </div>
          <div className="text-[28px] font-semibold text-ink-primary mt-2 leading-none">
            {data?.providers?.usable ?? 0}/{data?.providers?.configured ?? 0}
          </div>
          <div className="text-[12.5px] text-ink-secondary mt-2">usable of configured</div>
        </div>

        <div className="bg-surface-card border border-border-hairline rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
            MODELS
          </div>
          <div className="text-[28px] font-semibold text-ink-primary mt-2 leading-none">
            {data?.models?.registered ?? 0}
          </div>
          <div className="text-[12.5px] text-ink-secondary mt-2">registered</div>
        </div>

        <div className="bg-surface-card border border-border-hairline rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
            BACKGROUND JOBS
          </div>
          <div className="text-[28px] font-semibold text-ink-primary mt-2 leading-none">
            {data?.backgroundJobs?.queued ?? 0}{" "}
            <span className="text-[13px] font-normal text-ink-secondary">queued</span>
          </div>
          <div className="text-[12.5px] text-ink-secondary mt-2">
            {data?.backgroundJobs?.running ?? 0} running
          </div>
        </div>

        <div className="bg-surface-card border border-border-hairline rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
            USAGE TODAY (UTC)
          </div>
          <div className="text-[24px] font-semibold text-ink-primary mt-2 leading-none">
            {(data?.usageTodayUtc?.tokens ?? 0).toLocaleString()}{" "}
            <span className="text-[13px] font-normal text-ink-secondary">tokens</span>
          </div>
          <div className="text-[12px] text-ink-secondary mt-2">
            {data?.usageTodayUtc?.calls ?? 0} call(s) ·{" "}
            {(data?.usageTodayUtc?.estimatedCost ?? 0).toFixed(4)} cost*
            {data?.usageTodayUtc?.hasUnpricedCalls && (
              <div className="text-[11px] mt-1">
                * some calls had no pricing configured, so this is a floor.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Permissions Section */}
      <div className="bg-surface-card border border-border-hairline rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <h2 className="text-[15px] font-semibold text-ink-primary mb-3">Your permissions</h2>
        {permissions.length === 0 ? (
          <p className="text-[13px] text-ink-secondary">
            Sign in to view your tenant role and permissions.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {permissions.map((perm) => (
              <span
                key={perm}
                className="px-2 py-0.5 rounded bg-[#4A5568] text-white font-mono text-[11px] font-medium"
              >
                {perm}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
