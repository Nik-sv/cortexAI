import redis from "../../shared/redis/redis.js";

async function probeService(name, baseUrl, port, path = "/") {
  const started = Date.now();
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      signal: AbortSignal.timeout(2500),
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return { name, port, status: "degraded", latencyMs, data: null };
    }
    const data = await res.json();
    return { name, port, status: "online", latencyMs, data };
  } catch {
    return {
      name,
      port,
      status: "offline",
      latencyMs: Date.now() - started,
      data: null,
    };
  }
}

export const getAdminOverview = async (req, res) => {
  try {
    const redisStart = Date.now();
    let redisStatus = "offline";
    let redisLatencyMs = 0;
    try {
      if (redis.status === "ready") {
        const pong = await Promise.race([
          redis.ping(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 500)),
        ]);
        redisStatus = pong === "PONG" ? "online" : "degraded";
      }
      redisLatencyMs = Date.now() - redisStart;
    } catch {
      redisLatencyMs = Date.now() - redisStart;
    }

    const [authRes, chatRes, agentRes, billingRes] = await Promise.all([
      probeService("Auth Service", process.env.AUTH_SERVICE, 8001, "/admin/users"),
      probeService("Chat Service", process.env.CHAT_SERVICE, 8002, "/admin/stats"),
      probeService("Agent Engine", process.env.AGENT_SERVICE, 8003, "/admin/config"),
      probeService("Billing Service", process.env.BILLING_SERVICE, 8004, "/admin/stats"),
    ]);

    const services = [
      { name: "API Gateway", port: Number(process.env.PORT || 8000), status: "online", latencyMs: 1 },
      { name: authRes.name, port: authRes.port, status: authRes.status, latencyMs: authRes.latencyMs },
      { name: chatRes.name, port: chatRes.port, status: chatRes.status, latencyMs: chatRes.latencyMs },
      { name: agentRes.name, port: agentRes.port, status: agentRes.status, latencyMs: agentRes.latencyMs },
      { name: billingRes.name, port: billingRes.port, status: billingRes.status, latencyMs: billingRes.latencyMs },
      { name: "Redis Cache", port: 6379, status: redisStatus, latencyMs: redisLatencyMs },
    ];

    return res.status(200).json({
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      services,
      auth: authRes.data || { totalUsers: 0, planBreakdown: {}, users: [] },
      chat: chatRes.data || { totalConversations: 0, totalMessages: 0, artifactMessages: 0, recentConversations: [], dailyCounts: [] },
      agent: agentRes.data || { integrations: {}, agents: [] },
      billing: billingRes.data || { plans: [], payments: [], totalPayments: 0, completedPayments: 0, totalRevenue: 0, razorpayConfigured: false },
    });
  } catch (error) {
    return res.status(500).json({ message: `admin overview error ${error}` });
  }
};
