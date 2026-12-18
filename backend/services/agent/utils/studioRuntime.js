import axios from "axios";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { resolveModel } from "../config/llmModels.js";
import { searchKnowledgeBases } from "../config/vectorDb.js";
import { searchTool } from "../config/tavily.js";
import Tool from "../models/tool.model.js";
import Version from "../models/version.model.js";
import { estimateCostFromProvider, extractTokenUsage, recordUsage } from "./usageTracker.js";

export async function publishEntityVersion({
  tenantId = "default",
  entityType,
  entity,
  note = "",
  userId = null,
}) {
  const nextVersionNumber = Number(entity.currentVersionNumber || 0) + 1;

  await Version.updateMany(
    { tenantId: String(tenantId), entityType, entityId: String(entity._id) },
    { isLatest: false, isServed: false }
  );

  const snapshot = {
    name: entity.name,
    description: entity.description || "",
    purpose: entity.purpose || "",
    audience: entity.audience || "internal",
    templateKey: entity.templateKey || "",
    providerKey: entity.providerKey || "",
    model: entity.model || "",
    systemPrompt: entity.systemPrompt || "",
    kbIds: Array.isArray(entity.kbIds) ? [...entity.kbIds] : [],
    toolKeys: Array.isArray(entity.toolKeys) ? [...entity.toolKeys] : [],
  };

  const version = await Version.create({
    tenantId: String(tenantId),
    entityType,
    entityId: String(entity._id),
    entityName: entity.name,
    versionNumber: nextVersionNumber,
    snapshot,
    note: String(note || "").trim(),
    isLatest: true,
    isServed: true,
    publishedAt: new Date(),
    publishedBy: userId ? String(userId) : null,
  });

  entity.currentVersionNumber = nextVersionNumber;
  entity.activeVersionId = String(version._id);
  entity.status = "published";
  await entity.save();

  return version;
}

async function runConfiguredTools({ tenantId, toolKeys = [], prompt }) {
  if (!Array.isArray(toolKeys) || toolKeys.length === 0) {
    return { toolOutputs: [], toolContext: "" };
  }

  const tools = await Tool.find({
    tenantId: String(tenantId),
    key: { $in: toolKeys },
    enabled: true,
  }).lean();

  const toolOutputs = [];
  for (const tool of tools) {
    try {
      if (tool.type === "web_search") {
        const raw = await searchTool.invoke({ query: prompt });
        const results = Array.isArray(raw?.results) ? raw.results : Array.isArray(raw) ? raw : [];
        const summary = results
          .slice(0, 4)
          .map((r, i) => `${i + 1}. ${r.title || r.url}: ${r.content || ""}`)
          .join("\n");
        if (summary) {
          toolOutputs.push({ key: tool.key, type: tool.type, output: summary });
        }
      } else if (tool.type === "http_request" && tool.config?.url) {
        const url = String(tool.config.url);
        if (/^https?:\/\//i.test(url)) {
          const resp = await axios({
            method: String(tool.config.method || "GET").toUpperCase(),
            url,
            timeout: 8000,
          });
          const bodyText =
            typeof resp.data === "string" ? resp.data : JSON.stringify(resp.data);
          toolOutputs.push({
            key: tool.key,
            type: tool.type,
            output: bodyText.slice(0, 2000),
          });
        }
      }
    } catch (err) {
      toolOutputs.push({
        key: tool.key,
        type: tool.type,
        error: err?.message || "Tool execution failed",
      });
    }
  }

  const toolContext = toolOutputs
    .filter((t) => t.output)
    .map((t) => `[Tool: ${t.key}]\n${t.output}`)
    .join("\n\n");

  return { toolOutputs, toolContext };
}

export async function executeStudioEntity({
  tenantId = "default",
  userId = null,
  entityType = "chatbot",
  entityId = "",
  entityName = "",
  config = {},
  prompt = "",
  history = [],
}) {
  const startedAt = Date.now();
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) {
    throw new Error("prompt is required");
  }

  let resolvedProviderKey = config.providerKey || "";
  let resolvedModelName = config.model || "";

  try {
    const kbIds = Array.isArray(config.kbIds) ? config.kbIds.filter(Boolean) : [];
    const sources = kbIds.length
      ? await searchKnowledgeBases({ tenantId, kbIds, query: cleanPrompt })
      : [];

    const kbContext = sources.length
      ? sources.map((s, i) => `[${i + 1}] (${s.kbName}) ${s.content}`).join("\n\n")
      : "";

    const { toolOutputs, toolContext } = await runConfiguredTools({
      tenantId,
      toolKeys: config.toolKeys || [],
      prompt: cleanPrompt,
    });

    const { llm, provider, modelName } = await resolveModel({
      tenantId,
      providerKey: config.providerKey,
      modelName: config.model,
      fallbackAgent: "chat",
    });

    resolvedProviderKey = provider?.key || config.providerKey || "default";
    resolvedModelName = modelName || config.model || "default";

    const systemParts = [
      config.systemPrompt ||
        "You are a helpful AI assistant. Answer accurately using the provided context.",
    ];
    if (kbContext) {
      systemParts.push(`Knowledge Base Context:\n${kbContext}`);
    }
    if (toolContext) {
      systemParts.push(`Tool Context:\n${toolContext}`);
    }

    const messages = [new SystemMessage(systemParts.join("\n\n"))];
    for (const msg of Array.isArray(history) ? history.slice(-10) : []) {
      if (msg?.role === "assistant") {
        messages.push(new AIMessage(String(msg.content || "")));
      } else if (msg?.role === "user") {
        messages.push(new HumanMessage(String(msg.content || "")));
      }
    }
    messages.push(new HumanMessage(cleanPrompt));

    const response = await llm.invoke(messages);
    const tokens = extractTokenUsage(response);
    const pricing = estimateCostFromProvider(provider, resolvedModelName, tokens);
    const durationMs = Date.now() - startedAt;

    await recordUsage({
      tenantId,
      userId,
      targetType: entityType,
      targetId: String(entityId),
      targetName: entityName || config.name || entityType,
      providerKey: resolvedProviderKey,
      model: resolvedModelName,
      ...tokens,
      ...pricing,
      durationMs,
      status: "success",
    });

    const answer =
      typeof response?.content === "string"
        ? response.content
        : JSON.stringify(response?.content || "");

    return {
      answer,
      sources,
      toolOutputs,
      providerKey: resolvedProviderKey,
      model: resolvedModelName,
      usage: { ...tokens, ...pricing, durationMs },
    };
  } catch (error) {
    await recordUsage({
      tenantId,
      userId,
      targetType: entityType,
      targetId: String(entityId),
      targetName: entityName || config.name || entityType,
      providerKey: resolvedProviderKey,
      model: resolvedModelName,
      durationMs: Date.now() - startedAt,
      status: "failed",
      error: error?.message || String(error),
    });
    throw error;
  }
}
