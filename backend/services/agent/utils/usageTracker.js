import UsageLog from "../models/usageLog.model.js";

export function extractTokenUsage(response) {
  if (!response || typeof response !== "object") {
    return { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
  }

  const meta = response.usage_metadata || response.response_metadata?.tokenUsage || response.response_metadata?.usage || {};
  const promptTokens = Number(
    meta.input_tokens ?? meta.prompt_tokens ?? meta.promptTokens ?? 0
  ) || 0;
  const completionTokens = Number(
    meta.output_tokens ?? meta.completion_tokens ?? meta.completionTokens ?? 0
  ) || 0;
  const totalTokens =
    Number(meta.total_tokens ?? meta.totalTokens ?? promptTokens + completionTokens) || 0;

  return { promptTokens, completionTokens, totalTokens };
}

export function estimateCostFromProvider(provider, modelName, { promptTokens = 0, completionTokens = 0 }) {
  if (!provider || !Array.isArray(provider.models)) {
    return { estimatedCost: 0, hasPricing: false };
  }
  const modelMeta = provider.models.find((m) => m.key === modelName || m.name === modelName);
  if (!modelMeta) {
    return { estimatedCost: 0, hasPricing: false };
  }
  const inRate = Number(modelMeta.inputCostPer1k || 0);
  const outRate = Number(modelMeta.outputCostPer1k || 0);
  const hasPricing = inRate > 0 || outRate > 0;
  const estimatedCost =
    (promptTokens / 1000) * inRate + (completionTokens / 1000) * outRate;
  return { estimatedCost: Number(estimatedCost.toFixed(6)), hasPricing };
}

export async function recordUsage({
  tenantId = "default",
  userId = null,
  targetType = "agent",
  targetId = "",
  targetName = "",
  providerKey = "",
  model = "",
  promptTokens = 0,
  completionTokens = 0,
  totalTokens = 0,
  estimatedCost = 0,
  hasPricing = false,
  durationMs = 0,
  status = "success",
  error = "",
}) {
  try {
    return await UsageLog.create({
      tenantId: String(tenantId || "default"),
      userId: userId ? String(userId) : null,
      targetType,
      targetId: String(targetId || ""),
      targetName: String(targetName || ""),
      providerKey: String(providerKey || ""),
      model: String(model || ""),
      promptTokens,
      completionTokens,
      totalTokens: totalTokens || promptTokens + completionTokens,
      estimatedCost,
      hasPricing,
      durationMs,
      status,
      error: error ? String(error).slice(0, 500) : "",
    });
  } catch (err) {
    console.error("recordUsage failed:", err?.message || err);
    return null;
  }
}
