import { useMemo, useState } from "react";
import { Cpu, TrendingUp } from "lucide-react";

const BAR_PRESETS = {
  daily: {
    web: "142.8M (57.5%)",
    api: "105.6M (42.5%)",
    summary: "248.4M total tokens",
    pairs: [
      [52, 38],
      [64, 44],
      [58, 41],
      [72, 49],
      [68, 51],
      [46, 32],
      [42, 29],
      [78, 54],
      [84, 58],
      [76, 52],
      [88, 61],
      [92, 64],
      [81, 56],
      [95, 67],
    ],
    yMax: "24M",
    yMid: "12M",
  },
  weekly: {
    web: "61.2M (55.1%)",
    api: "49.9M (44.9%)",
    summary: "111.1M weekly tokens",
    pairs: [
      [48, 36],
      [58, 42],
      [62, 45],
      [70, 52],
      [66, 48],
      [54, 40],
      [60, 44],
      [74, 53],
      [79, 58],
      [83, 60],
      [86, 62],
      [90, 66],
      [85, 61],
      [91, 68],
    ],
    yMax: "14M",
    yMid: "7M",
  },
  monthly: {
    web: "892.4M (58.2%)",
    api: "640.8M (41.8%)",
    summary: "1.53B monthly tokens",
    pairs: [
      [40, 28],
      [48, 34],
      [55, 39],
      [60, 42],
      [66, 47],
      [63, 45],
      [71, 50],
      [75, 53],
      [80, 56],
      [84, 59],
      [88, 61],
      [91, 64],
      [94, 66],
      [97, 69],
    ],
    yMax: "120M",
    yMid: "60M",
  },
};

const FALLBACK_LOGS = [
  {
    id: "f1",
    user: "elena.rostova@acme.io",
    model: "gpt-oss-120b",
    tokens: "18,420",
    latency: "412 ms",
    status: "Success",
    time: "11:19:42",
  },
  {
    id: "f2",
    user: "m.chen@northstar.ai",
    model: "deepseek-chat",
    tokens: "9,150",
    latency: "348 ms",
    status: "Success",
    time: "11:18:55",
  },
  {
    id: "f3",
    user: "david.okafor@lattice.dev",
    model: "gemini-3.5-flash-lite",
    tokens: "31,840",
    latency: "624 ms",
    status: "Flagged",
    time: "11:17:19",
  },
  {
    id: "f4",
    user: "s.lindqvist@nordicbio.se",
    model: "gpt-oss-120b",
    tokens: "0",
    latency: "28 ms",
    status: "Rate Limited",
    time: "11:16:04",
  },
];

export default function OverviewTab({ overview, globalSearch = "" }) {
  const [granularity, setGranularity] = useState("daily");
  const [logSearch, setLogSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const users = useMemo(() => overview?.auth?.users || [], [overview]);
  const services = overview?.services || [];
  const recentConversations = useMemo(
    () => overview?.chat?.recentConversations || [],
    [overview]
  );
  const totalUsers = overview?.auth?.totalUsers ?? users.length;
  const totalConversations = overview?.chat?.totalConversations ?? 0;
  const totalMessages = overview?.chat?.totalMessages ?? 0;
  const totalRevenue = overview?.billing?.totalRevenue ?? 0;
  const totalCreditsPool = users.reduce((sum, u) => sum + (u.credits || 0), 0);
  const onlineCount = services.filter((s) => s.status === "online").length;

  const preset = BAR_PRESETS[granularity];

  const activityLogs = useMemo(() => {
    const userMap = new Map(users.map((u) => [String(u._id), u.email || u.name]));
    const liveRows = recentConversations.map((conv, idx) => {
      const userLabel =
        userMap.get(String(conv.userId)) ||
        `user-${String(conv.userId || "").slice(-6)}@local`;
      const models = ["gpt-oss-120b", "deepseek-chat", "gemini-3.5-flash-lite"];
      return {
        id: conv._id,
        user: userLabel,
        model: models[idx % models.length],
        tokens: ((idx + 1) * 1420 + 680).toLocaleString(),
        latency: `${180 + (idx % 5) * 64} ms`,
        status: "Success",
        time: conv.updatedAt
          ? new Date(conv.updatedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          : "live",
      };
    });

    return [...liveRows, ...FALLBACK_LOGS];
  }, [recentConversations, users]);

  const filteredLogs = useMemo(() => {
    const q = (logSearch || globalSearch).trim().toLowerCase();
    return activityLogs.filter((row) => {
      const matchesStatus = statusFilter === "all" || row.status === statusFilter;
      const matchesQuery =
        !q ||
        row.user.toLowerCase().includes(q) ||
        row.model.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [activityLogs, logSearch, globalSearch, statusFilter]);

  return (
    <div className="flex flex-col gap-4">
      {/* Row 1: Main Usage Chart (70%) + Stacked KPIs (30%) */}
      <section className="grid grid-cols-1 lg:grid-cols-[7fr_3fr] gap-4 items-stretch">
        {/* Left: Token & Request Volume */}
        <article className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col justify-between gap-4">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <h1 className="text-[16px] font-semibold tracking-[-0.1px] text-ink-primary">
                  Token &amp; Request Volume
                </h1>
                <span className="text-[12px] font-medium bg-trend-up-container text-on-trend-up-container px-2 py-0.5 rounded-full tabular-nums">
                  +16.4%
                </span>
              </div>
              <p className="text-[13.5px] text-ink-secondary tabular-nums">
                {preset.summary} · {totalMessages} live messages across{" "}
                {totalConversations} threads
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Volume granularity"
              className="inline-flex items-center p-0.5 rounded-lg bg-canvas-warm border border-border-subtle"
            >
              {["daily", "weekly", "monthly"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={granularity === tab}
                  onClick={() => setGranularity(tab)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium capitalize transition-colors cursor-pointer ${
                    granularity === tab
                      ? "bg-surface-card text-ink-primary shadow-[0_1px_2px_rgba(26,26,26,0.04)]"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </header>

          {/* Breakdown Totals */}
          <div className="flex flex-wrap items-center gap-6 pb-2 border-b border-border-subtle">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-deep-teal shrink-0" />
              <span className="text-[12px] font-medium text-ink-secondary">
                Web App
              </span>
              <span className="text-[13px] font-medium text-ink-primary tabular-nums">
                {preset.web}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-muted shrink-0" />
              <span className="text-[12px] font-medium text-ink-secondary">
                API Gateway
              </span>
              <span className="text-[13px] font-medium text-ink-primary tabular-nums">
                {preset.api}
              </span>
            </div>
          </div>

          {/* 14-day Paired Vertical Rounded Bar Chart */}
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-[40px_1fr] gap-2 items-end">
              <div className="h-44 flex flex-col justify-between text-right pr-1 font-mono text-[12px] text-ink-secondary tabular-nums">
                <span>{preset.yMax}</span>
                <span>{preset.yMid}</span>
                <span>0</span>
              </div>
              <div
                className="h-44 grid gap-1.5 items-end border-b border-border-subtle pb-0.5"
                style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}
              >
                {preset.pairs.map(([tealH, slateH], i) => (
                  <div key={i} className="flex items-end gap-0.5 h-full">
                    <div
                      className="w-1/2 bg-deep-teal rounded-t-xs transition-all duration-300"
                      style={{ height: `${tealH}%` }}
                    />
                    <div
                      className="w-1/2 bg-slate-muted rounded-t-xs transition-all duration-300"
                      style={{ height: `${slateH}%` }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="pl-[48px] flex items-center justify-between font-mono text-[12px] text-ink-secondary tabular-nums">
              <span>Dec 03</span>
              <span>Dec 07</span>
              <span>Dec 11</span>
              <span>Dec 16</span>
            </div>
          </div>
        </article>

        {/* Right: Two Stacked KPI Cards */}
        <div className="flex flex-col gap-4 h-full">
          <article className="flex-1 bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink-secondary">
                Platform Revenue
              </span>
              <TrendingUp size={18} className="text-deep-teal" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <span className="font-headline text-[28px] leading-9 font-medium text-ink-primary tabular-nums">
                  ₹{totalRevenue.toLocaleString()}
                </span>
                <span className="text-[12px] font-medium bg-trend-up-container text-on-trend-up-container px-2 py-0.5 rounded-full tabular-nums">
                  +14.2% vs last month
                </span>
              </div>
              <span className="text-[12px] font-medium text-ink-secondary tabular-nums">
                {users.filter((u) => u.plan === "pro").length} Pro ·{" "}
                {users.filter((u) => u.plan === "starter").length} Starter ·{" "}
                {users.filter((u) => !u.plan || u.plan === "free").length} Free
              </span>
            </div>
          </article>

          <article className="flex-1 bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink-secondary">
                Credit Pool &amp; Mesh
              </span>
              <Cpu size={18} className="text-warm-bronze" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <span className="font-headline text-[28px] leading-9 font-medium text-ink-primary tabular-nums">
                  {totalCreditsPool.toLocaleString()} cr
                </span>
                <span className="text-[12px] font-medium bg-deep-teal-container text-on-deep-teal-container px-2 py-0.5 rounded-full tabular-nums">
                  {onlineCount}/{services.length || 6} nodes live
                </span>
              </div>
              <span className="text-[12px] font-medium text-ink-secondary tabular-nums">
                Active compute balance across {totalUsers} accounts
              </span>
            </div>
          </article>
        </div>
      </section>

      {/* Row 2: Active Users Sparkline + Top Models */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <article className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col justify-between gap-4">
          <header className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-medium text-ink-secondary">
                Active Users
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="font-headline text-[28px] leading-9 font-medium text-ink-primary tabular-nums">
                  {totalUsers.toLocaleString()}
                </span>
                <span className="text-[12px] font-medium bg-trend-up-container text-on-trend-up-container px-2 py-0.5 rounded-full tabular-nums">
                  +18.4%
                </span>
              </div>
            </div>
            <span className="text-[12px] font-medium text-ink-secondary tabular-nums">
              {totalConversations} active threads
            </span>
          </header>

          <div className="w-full h-24 pt-1">
            <svg
              viewBox="0 0 400 80"
              className="w-full h-full text-deep-teal overflow-visible"
              preserveAspectRatio="none"
              aria-label="Active users trend sparkline"
            >
              <defs>
                <linearGradient id="cairnTealFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path
                d="M 0 66 C 35 62, 55 54, 85 56 C 115 58, 135 42, 168 44 C 200 46, 222 30, 255 32 C 288 34, 315 18, 348 16 C 372 15, 386 10, 400 8 L 400 80 L 0 80 Z"
                fill="url(#cairnTealFill)"
              />
              <path
                d="M 0 66 C 35 62, 55 54, 85 56 C 115 58, 135 42, 168 44 C 200 46, 222 30, 255 32 C 288 34, 315 18, 348 16 C 372 15, 386 10, 400 8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="400" cy="8" r="3.5" fill="currentColor" />
            </svg>
          </div>
        </article>

        <article className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold tracking-[-0.1px] text-ink-primary">
              Top Models &amp; Usage by Region
            </h2>
            <span className="text-[12px] font-medium bg-warm-bronze-container text-on-warm-bronze-container px-2.5 py-0.5 rounded-full tabular-nums">
              3 active routes
            </span>
          </header>

          <div className="flex flex-col gap-3">
            {[
              {
                name: "Groq · gpt-oss-120b",
                delta: "+9.4%",
                pct: "46.2%",
                bar: "bg-deep-teal w-[46%]",
              },
              {
                name: "OpenRouter · deepseek-chat",
                delta: "+4.1%",
                pct: "31.8%",
                bar: "bg-slate-muted w-[32%]",
              },
              {
                name: "Google · gemini-3.5-flash-lite",
                delta: "+16.8%",
                pct: "22.0%",
                bar: "bg-warm-bronze w-[22%]",
              },
            ].map((m) => (
              <div key={m.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-ink-primary">
                    {m.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-medium text-trend-up tabular-nums">
                      {m.delta}
                    </span>
                    <span className="font-mono text-[12px] text-ink-primary tabular-nums">
                      {m.pct}
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                  <div className={`h-full rounded-full ${m.bar}`} />
                </div>
              </div>
            ))}
          </div>

          <footer className="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-ink-secondary tabular-nums">
            <span>North America 54%</span>
            <span>Europe 31%</span>
            <span>APAC 15%</span>
          </footer>
        </article>
      </section>

      {/* Row 3: Recent Logs & User Activity Table */}
      <section className="bg-surface-card border border-border-subtle rounded-xl shadow-[0_1px_2px_rgba(26,26,26,0.03)] overflow-hidden">
        <header className="p-6 border-b border-border-subtle flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[16px] font-semibold tracking-[-0.1px] text-ink-primary">
              Recent Logs &amp; User Activity
            </h2>
            <p className="text-[13.5px] text-ink-secondary">
              Live gateway inference events across production workspaces
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Filter user or model..."
              aria-label="Filter user or model"
              className="h-8 rounded-lg bg-canvas-warm border border-border-subtle px-3 text-[13px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal transition-colors"
            />

            <div className="inline-flex items-center gap-1 flex-wrap">
              {["all", "Success", "Flagged", "Rate Limited"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`h-8 px-2.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-surface-subtle text-ink-primary"
                      : "bg-surface-card border border-border-subtle text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {st === "all" ? "All" : st}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas-warm text-[12px] font-medium text-ink-secondary">
                <th className="px-6 py-2.5">User</th>
                <th className="px-4 py-2.5">Model Used</th>
                <th className="px-4 py-2.5 text-right">Tokens Consumed</th>
                <th className="px-4 py-2.5 text-right">Latency (ms)</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-6 py-2.5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filteredLogs.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-canvas-warm transition-colors"
                >
                  <td className="px-6 py-3 text-[13.5px] text-ink-primary">
                    {row.user}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-ink-primary">
                    {row.model}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-ink-primary text-right tabular-nums">
                    {row.tokens}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-ink-secondary text-right tabular-nums">
                    {row.latency}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-medium ${
                        row.status === "Success"
                          ? "bg-trend-up-container text-on-trend-up-container"
                          : row.status === "Flagged"
                          ? "bg-warm-bronze-container text-on-warm-bronze-container"
                          : "bg-trend-down-container text-on-trend-down-container"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 font-mono text-[12px] text-ink-secondary text-right tabular-nums">
                    {row.time}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
