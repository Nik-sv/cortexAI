import Provider, { computeProviderStatus } from "../models/provider.model.js";
import UsageLog from "../models/usageLog.model.js";
import { ensureSeedProviders } from "./provider.controller.js";
import { getBackgroundJobCounts } from "../utils/jobQueue.js";

function getUtcStartOfDay() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export const getStudioDashboard = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"] || "default";
    await ensureSeedProviders(tenantId);

    const providers = await Provider.find({ tenantId }).lean();
    const usableProviders = providers.filter((p) => computeProviderStatus(p) === "usable").length;
    const registeredModels = providers.reduce(
      (sum, p) => sum + (Array.isArray(p.models) ? p.models.length : 0),
      0
    );

    const backgroundJobs = await getBackgroundJobCounts(tenantId);

    const startOfToday = getUtcStartOfDay();
    const [todayAgg] = await UsageLog.aggregate([
      { $match: { tenantId: String(tenantId), createdAt: { $gte: startOfToday } } },
      {
        $group: {
          _id: null,
          tokens: { $sum: "$totalTokens" },
          calls: { $sum: 1 },
          cost: { $sum: "$estimatedCost" },
          unpricedCount: {
            $sum: { $cond: [{ $eq: ["$hasPricing", false] }, 1, 0] },
          },
        },
      },
    ]);

    let permissions = [];
    try {
      const rawPerms = req.headers["x-user-permissions"];
      if (rawPerms) permissions = JSON.parse(rawPerms);
    } catch {
      permissions = [];
    }

    return res.status(200).json({
      tenantId,
      providers: {
        usable: usableProviders,
        configured: providers.length,
      },
      models: {
        registered: registeredModels,
      },
      backgroundJobs,
      usageTodayUtc: {
        tokens: todayAgg?.tokens || 0,
        calls: todayAgg?.calls || 0,
        estimatedCost: Number((todayAgg?.cost || 0).toFixed(4)),
        hasUnpricedCalls: (todayAgg?.unpricedCount || 0) > 0,
      },
      permissions,
    });
  } catch (error) {
    return res.status(500).json({ message: `studio dashboard error: ${error.message}` });
  }
};

export const getStudioAnalytics = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [allTimeAgg, last30Agg, topAgents] = await Promise.all([
      UsageLog.aggregate([
        { $match: { tenantId } },
        {
          $group: {
            _id: null,
            totalCalls: { $sum: 1 },
            totalTokens: { $sum: "$totalTokens" },
            estimatedCost: { $sum: "$estimatedCost" },
            failedCalls: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
          },
        },
      ]),
      UsageLog.aggregate([
        { $match: { tenantId, createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: null,
            totalCalls: { $sum: 1 },
            totalTokens: { $sum: "$totalTokens" },
            estimatedCost: { $sum: "$estimatedCost" },
            failedCalls: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
          },
        },
      ]),
      UsageLog.aggregate([
        { $match: { tenantId } },
        {
          $group: {
            _id: { targetType: "$targetType", targetName: "$targetName" },
            calls: { $sum: 1 },
            tokens: { $sum: "$totalTokens" },
            cost: { $sum: "$estimatedCost" },
            failedCalls: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
            avgDurationMs: { $avg: "$durationMs" },
          },
        },
        { $sort: { calls: -1, tokens: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const all = allTimeAgg[0] || { totalCalls: 0, totalTokens: 0, estimatedCost: 0, failedCalls: 0 };
    const recent = last30Agg[0] || { totalCalls: 0, totalTokens: 0, estimatedCost: 0, failedCalls: 0 };
    const failureRate =
      all.totalCalls > 0 ? Number(((all.failedCalls / all.totalCalls) * 100).toFixed(1)) : 0;

    return res.status(200).json({
      totalCalls: all.totalCalls,
      callsLast30Days: recent.totalCalls,
      totalTokens: all.totalTokens,
      tokensLast30Days: recent.totalTokens,
      estimatedCost: Number((all.estimatedCost || 0).toFixed(2)),
      costLast30Days: Number((recent.estimatedCost || 0).toFixed(2)),
      failedCalls: all.failedCalls,
      failureRate,
      topAgentsByUsage: topAgents.map((item) => ({
        targetType: item._id.targetType || "agent",
        targetName: item._id.targetName || "default",
        calls: item.calls,
        tokens: item.tokens,
        cost: Number((item.cost || 0).toFixed(4)),
        failedCalls: item.failedCalls,
        avgDurationMs: Math.round(item.avgDurationMs || 0),
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: `studio analytics error: ${error.message}` });
  }
};

export const listUsageLogs = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const limit = Math.min(200, Math.max(1, Number(req.query?.limit || 50)));
    const logs = await UsageLog.find({ tenantId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return res.status(200).json(logs);
  } catch (error) {
    return res.status(500).json({ message: `list usage logs error: ${error.message}` });
  }
};
