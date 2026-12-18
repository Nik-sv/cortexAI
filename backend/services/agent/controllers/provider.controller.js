import axios from "axios";
import Provider, { computeProviderStatus } from "../models/provider.model.js";
import { decryptSecret, encryptSecret, maskSecret } from "../utils/secretCrypto.js";

const isPlaceholderKey = (val) => !val || /^add\b/i.test(String(val).trim());

function serializeProvider(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const plainKey = decryptSecret(obj.apiKeyEncrypted);
  return {
    _id: obj._id,
    tenantId: obj.tenantId,
    name: obj.name,
    key: obj.key,
    protocol: obj.protocol,
    baseUrl: obj.baseUrl,
    hasApiKey: Boolean(plainKey),
    apiKeyMasked: plainKey ? maskSecret(plainKey) : "",
    isDefault: Boolean(obj.isDefault),
    models: obj.models || [],
    modelCount: (obj.models || []).length,
    status: computeProviderStatus(obj),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export async function ensureSeedProviders(tenantId = "default") {
  const existingCount = await Provider.countDocuments({ tenantId });
  if (existingCount > 0) return;

  const seeds = [
    {
      tenantId,
      name: "Ollama (local)",
      key: "ollama",
      protocol: "ollama",
      baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434/v1",
      apiKeyEncrypted: "",
      isDefault: isPlaceholderKey(process.env.GROQ_API_KEY),
      models: [
        { key: "llama3.1", name: "Llama 3.1 (local)", type: "chat", contextWindow: 8192, inputCostPer1k: 0, outputCostPer1k: 0, enabled: true },
        { key: "nomic-embed-text", name: "Nomic Embed Text (local)", type: "embedding", contextWindow: 8192, inputCostPer1k: 0, outputCostPer1k: 0, enabled: true },
      ],
    },
  ];

  if (!isPlaceholderKey(process.env.GROQ_API_KEY)) {
    seeds.push({
      tenantId,
      name: "Groq Cloud",
      key: "groq",
      protocol: "groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKeyEncrypted: encryptSecret(process.env.GROQ_API_KEY),
      isDefault: true,
      models: [
        { key: "openai/gpt-oss-120b", name: "GPT-OSS 120B (Groq)", type: "chat", contextWindow: 131072, inputCostPer1k: 0, outputCostPer1k: 0, enabled: true },
      ],
    });
  }

  if (!isPlaceholderKey(process.env.GOOGLE_API_KEY)) {
    seeds.push({
      tenantId,
      name: "Google Gemini",
      key: "google",
      protocol: "google",
      baseUrl: "https://generativelanguage.googleapis.com",
      apiKeyEncrypted: encryptSecret(process.env.GOOGLE_API_KEY),
      isDefault: false,
      models: [
        { key: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash Lite", type: "chat", contextWindow: 1000000, inputCostPer1k: 0, outputCostPer1k: 0, enabled: true },
        { key: "gemini-embedding-001", name: "Gemini Embedding 001", type: "embedding", contextWindow: 2048, inputCostPer1k: 0, outputCostPer1k: 0, enabled: true },
      ],
    });
  }

  if (!isPlaceholderKey(process.env.OPENROUTER_API_KEY)) {
    seeds.push({
      tenantId,
      name: "OpenRouter",
      key: "openrouter",
      protocol: "openrouter",
      baseUrl: "https://openrouter.ai/api/v1",
      apiKeyEncrypted: encryptSecret(process.env.OPENROUTER_API_KEY),
      isDefault: false,
      models: [
        { key: "deepseek/deepseek-chat", name: "DeepSeek Chat", type: "chat", contextWindow: 64000, inputCostPer1k: 0, outputCostPer1k: 0, enabled: true },
      ],
    });
  }

  await Provider.insertMany(seeds, { ordered: false }).catch(() => {});
}

export const listProviders = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"] || "default";
    await ensureSeedProviders(tenantId);
    const providers = await Provider.find({ tenantId }).sort({ isDefault: -1, createdAt: 1 });
    return res.status(200).json(providers.map(serializeProvider));
  } catch (error) {
    return res.status(500).json({ message: `list providers error: ${error.message}` });
  }
};

export const createProvider = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"] || "default";
    const userId = req.headers["x-user-id"] || null;
    const { name, key, protocol, baseUrl, apiKey, isDefault, models } = req.body || {};

    if (!name || !key || !protocol) {
      return res.status(400).json({ message: "name, key, and protocol are required" });
    }

    const normalizedKey = String(key).trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    if (isDefault) {
      await Provider.updateMany({ tenantId }, { isDefault: false });
    }

    const created = await Provider.create({
      tenantId,
      name: String(name).trim(),
      key: normalizedKey,
      protocol,
      baseUrl: String(baseUrl || "").trim(),
      apiKeyEncrypted: apiKey ? encryptSecret(apiKey) : "",
      isDefault: Boolean(isDefault),
      models: Array.isArray(models) ? models : [],
      createdBy: userId,
    });

    return res.status(201).json(serializeProvider(created));
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "A provider with this key already exists for your tenant" });
    }
    return res.status(500).json({ message: `create provider error: ${error.message}` });
  }
};

export const updateProvider = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"] || "default";
    const { id } = req.params;
    const provider = await Provider.findOne({ _id: id, tenantId });
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    const { name, protocol, baseUrl, apiKey, clearApiKey, isDefault, models } = req.body || {};
    if (name !== undefined) provider.name = String(name).trim();
    if (protocol !== undefined) provider.protocol = protocol;
    if (baseUrl !== undefined) provider.baseUrl = String(baseUrl).trim();
    if (clearApiKey) {
      provider.apiKeyEncrypted = "";
    } else if (typeof apiKey === "string" && apiKey.trim()) {
      provider.apiKeyEncrypted = encryptSecret(apiKey);
    }
    if (Array.isArray(models)) {
      provider.models = models;
    }
    if (isDefault === true) {
      await Provider.updateMany({ tenantId, _id: { $ne: provider._id } }, { isDefault: false });
      provider.isDefault = true;
    } else if (isDefault === false) {
      provider.isDefault = false;
    }

    await provider.save();
    return res.status(200).json(serializeProvider(provider));
  } catch (error) {
    return res.status(500).json({ message: `update provider error: ${error.message}` });
  }
};

export const deleteProvider = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"] || "default";
    const deleted = await Provider.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!deleted) {
      return res.status(404).json({ message: "Provider not found" });
    }
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete provider error: ${error.message}` });
  }
};

export const testProvider = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"] || "default";
    const provider = await Provider.findOne({ _id: req.params.id, tenantId }).lean();
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    const plainKey = decryptSecret(provider.apiKeyEncrypted);
    if (provider.protocol === "ollama" || provider.protocol === "openai") {
      const url = `${String(provider.baseUrl || "http://localhost:11434/v1").replace(/\/+$/, "")}/models`;
      const headers = plainKey ? { Authorization: `Bearer ${plainKey}` } : {};
      const started = Date.now();
      const resp = await axios.get(url, { headers, timeout: 5000 });
      return res.status(200).json({
        ok: true,
        latencyMs: Date.now() - started,
        discoveredModels: Array.isArray(resp.data?.data) ? resp.data.data.map((m) => m.id) : [],
      });
    }

    return res.status(200).json({
      ok: Boolean(plainKey),
      status: computeProviderStatus(provider),
      message: plainKey ? "Credentials configured" : "API key missing",
    });
  } catch (error) {
    return res.status(200).json({
      ok: false,
      message: error?.message || "Connection test failed",
    });
  }
};
