import path from "node:path";
import axios from "axios";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { resolveModel } from "../config/llmModels.js";
import { searchTool } from "../config/tavily.js";
import { estimateCostFromProvider, extractTokenUsage, recordUsage } from "./usageTracker.js";
import KnowledgeBase, { makeCollectionName } from "../models/knowledgeBase.model.js";
import KnowledgeDocument from "../models/knowledgeDocument.model.js";
import { searchKnowledgeBases } from "../config/vectorDb.js";
import { enqueueBackgroundJob, refreshKnowledgeBaseStats } from "./jobQueue.js";

const TEMP_UPLOAD_DIR = path.resolve("./temp");

function resolveSafeTempPath(filePath) {
  if (!filePath) return null;
  const resolved = path.resolve(String(filePath));
  if (!resolved.startsWith(TEMP_UPLOAD_DIR)) {
    throw new Error("Invalid file path outside upload directory");
  }
  return resolved;
}

function lookupPath(obj, dotPath) {
  if (!obj || !dotPath) return undefined;
  return dotPath.split(".").reduce((acc, part) => {
    if (acc === null || acc === undefined) return undefined;
    return acc[part];
  }, obj);
}

export function resolveTemplate(value, context) {
  if (typeof value !== "string") return value;
  const exactMatch = value.match(/^\{\{\s*([^}]+)\s*\}\}$/);
  if (exactMatch) {
    const resolved = lookupPath(context, exactMatch[1].trim());
    if (resolved !== undefined) return resolved;
  }
  return value.replace(/\{\{\s*([^}]+)\s*\}\}/g, (full, expr) => {
    const resolved = lookupPath(context, expr.trim());
    if (resolved === undefined) return full;
    if (typeof resolved === "object") return JSON.stringify(resolved);
    return String(resolved);
  });
}

function resolveDeep(input, context) {
  if (typeof input === "string") return resolveTemplate(input, context);
  if (Array.isArray(input)) return input.map((item) => resolveDeep(item, context));
  if (input && typeof input === "object") {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      out[k] = resolveDeep(v, context);
    }
    return out;
  }
  return input;
}

function orderNodesDag(nodes = [], edges = []) {
  if (!edges || edges.length === 0) return nodes;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const inDegree = new Map(nodes.map((n) => [n.id, 0]));
  const adj = new Map(nodes.map((n) => [n.id, []]));

  for (const edge of edges) {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) continue;
    adj.get(edge.source).push(edge.target);
    inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
  }

  const queue = [];
  for (const n of nodes) {
    if ((inDegree.get(n.id) || 0) === 0) queue.push(n.id);
  }

  const ordered = [];
  while (queue.length > 0) {
    const id = queue.shift();
    ordered.push(nodeMap.get(id));
    for (const nextId of adj.get(id) || []) {
      const deg = (inDegree.get(nextId) || 0) - 1;
      inDegree.set(nextId, deg);
      if (deg === 0) queue.push(nextId);
    }
  }

  if (ordered.length !== nodes.length) {
    throw new Error("Workflow graph contains a cycle.");
  }
  return ordered;
}

async function executeNode(node, context, triggerInput, meta = {}) {
  const cfg = resolveDeep(node.config || {}, context);

  switch (node.type) {
    case "trigger": {
      const text =
        typeof triggerInput === "string"
          ? triggerInput
          : triggerInput?.prompt || triggerInput?.text || JSON.stringify(triggerInput || "");
      return {
        text,
        input: text,
        prompt: text,
        payload: triggerInput,
        event: cfg.event || "manual.run",
        timestamp: new Date().toISOString(),
      };
    }

    case "llm": {
      const modelKey = cfg.model || "groq";
      const providerKey = cfg.providerKey || (["groq", "google", "openrouter", "ollama", "openai"].includes(modelKey) ? modelKey : undefined);
      const { llm, provider, modelName } = await resolveModel({
        tenantId: meta.tenantId || "default",
        providerKey,
        modelName: cfg.modelName || (!providerKey ? modelKey : undefined),
        fallbackAgent: modelKey,
      });
      const userPrompt = String(cfg.prompt || context.prev?.text || context.trigger?.text || "Hello");
      const messages = [];
      if (cfg.systemPrompt) {
        messages.push(new SystemMessage(String(cfg.systemPrompt)));
      }
      messages.push(new HumanMessage(userPrompt));
      const llmStart = Date.now();
      const response = await llm.invoke(messages);
      const tokens = extractTokenUsage(response);
      const pricing = estimateCostFromProvider(provider, modelName, tokens);
      await recordUsage({
        tenantId: meta.tenantId || "default",
        userId: meta.userId,
        targetType: "workflow",
        targetId: meta.workflowId || "",
        targetName: meta.workflowName || node.title || "Workflow LLM",
        providerKey: provider?.key || modelKey,
        model: modelName || modelKey,
        ...tokens,
        ...pricing,
        durationMs: Date.now() - llmStart,
        status: "success",
      });
      const text =
        typeof response?.content === "string"
          ? response.content
          : JSON.stringify(response?.content || "");

      let parsedJson = null;
      try {
        const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
          parsedJson = JSON.parse(cleaned);
        }
      } catch {
        parsedJson = null;
      }

      return {
        model: modelKey,
        prompt: userPrompt,
        text,
        output: text,
        ...(parsedJson ? { json: parsedJson } : {}),
      };
    }

    case "search": {
      const query = String(cfg.query || context.prev?.text || context.trigger?.text || "").trim();
      if (!query) {
        throw new Error("Search node requires a query.");
      }
      const raw = await searchTool.invoke({ query });
      const results = Array.isArray(raw?.results) ? raw.results : Array.isArray(raw) ? raw : [];
      const summary = results
        .slice(0, 5)
        .map((r, i) => `${i + 1}. ${r.title || r.url}: ${r.content || ""}`)
        .join("\n");
      return {
        query,
        count: results.length,
        results,
        images: raw?.images || [],
        text: summary || JSON.stringify(raw),
        output: summary || JSON.stringify(raw),
      };
    }

    case "http": {
      const url = String(cfg.url || "").trim();
      if (!/^https?:\/\//i.test(url)) {
        throw new Error("HTTP URL must start with http:// or https://");
      }
      const method = String(cfg.method || "GET").toUpperCase();
      let parsedHeaders = {};
      if (cfg.headers && typeof cfg.headers === "string") {
        try {
          parsedHeaders = JSON.parse(cfg.headers);
        } catch {
          parsedHeaders = {};
        }
      } else if (cfg.headers && typeof cfg.headers === "object") {
        parsedHeaders = cfg.headers;
      }

      let bodyData = cfg.body;
      if (typeof bodyData === "string" && bodyData.trim()) {
        try {
          bodyData = JSON.parse(bodyData);
        } catch {
          // Keep as raw string
        }
      }

      const res = await axios({
        method,
        url,
        headers: parsedHeaders,
        data: method === "GET" || method === "HEAD" ? undefined : bodyData,
        timeout: 10000,
      });

      const text = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
      return {
        status: res.status,
        data: res.data,
        text,
        output: text,
      };
    }

    case "condition": {
      const leftRaw = cfg.left ?? context.prev?.text ?? "";
      const left = typeof leftRaw === "string" ? leftRaw : JSON.stringify(leftRaw);
      const right = String(cfg.right ?? "");
      const op = cfg.operator || "contains";

      let matched = false;
      if (op === "contains") matched = left.toLowerCase().includes(right.toLowerCase());
      else if (op === "equals") matched = left.trim() === right.trim();
      else if (op === "not_empty") matched = left.trim().length > 0;
      else if (op === "gt") matched = Number(left) > Number(right);
      else if (op === "lt") matched = Number(left) < Number(right);

      return {
        matched,
        branch: matched ? "true" : "false",
        left,
        right,
        text: left,
        output: matched ? left : `Condition not met (${op} "${right}")`,
      };
    }

    case "output": {
      const template = cfg.template ? String(cfg.template) : "{{prev.text}}";
      const resolved = resolveTemplate(template, context);
      const text = typeof resolved === "string" ? resolved : JSON.stringify(resolved, null, 2);
      return {
        text,
        output: resolved,
      };
    }

    case "kb_create": {
      const tenantId = String(meta.tenantId || "default");
      const kbName = String(cfg.name || "Workflow Knowledge Base").trim();
      const kb = await KnowledgeBase.create({
        tenantId,
        name: kbName,
        description: String(cfg.description || "").trim(),
        visibility: cfg.visibility === "public" ? "public" : "internal",
        embeddingProviderKey: String(cfg.embeddingProviderKey || "ollama").toLowerCase(),
        embeddingModel: String(cfg.embeddingModel || "nomic-embed-text"),
        qdrantCollection: makeCollectionName(tenantId, kbName),
        createdBy: meta.userId || null,
      });
      context.kb = { id: String(kb._id), name: kb.name, visibility: kb.visibility };
      return {
        kbId: String(kb._id),
        name: kb.name,
        visibility: kb.visibility,
        text: `Created knowledge base "${kb.name}" (${kb._id})`,
        output: context.kb,
      };
    }

    case "kb_select": {
      const tenantId = String(meta.tenantId || "default");
      const kb = cfg.kbId
        ? await KnowledgeBase.findOne({ _id: cfg.kbId, tenantId }).lean()
        : cfg.name
        ? await KnowledgeBase.findOne({ name: cfg.name, tenantId }).lean()
        : null;
      if (!kb) {
        throw new Error("Knowledge base not found for kb_select step");
      }
      context.kb = { id: String(kb._id), name: kb.name, visibility: kb.visibility };
      return {
        kbId: String(kb._id),
        name: kb.name,
        visibility: kb.visibility,
        text: `Selected knowledge base "${kb.name}" (${kb._id})`,
        output: context.kb,
      };
    }

    case "upload_doc": {
      const tenantId = String(meta.tenantId || "default");
      const targetKbId = cfg.kbId || context.kb?.id;
      if (!targetKbId) {
        throw new Error("upload_doc requires a selected or created knowledge base");
      }
      const safePath = cfg.filePath ? resolveSafeTempPath(cfg.filePath) : null;
      const rawText = cfg.text ? String(cfg.text) : "";
      if (!safePath && !rawText) {
        throw new Error("upload_doc requires an uploaded file or text content");
      }
      const title = String(cfg.title || cfg.filename || "Workflow Document").trim();
      const doc = await KnowledgeDocument.create({
        tenantId,
        kbId: targetKbId,
        title,
        filename: String(cfg.filename || ""),
        sourceType: cfg.sourceType || "txt",
        status: "queued",
        createdBy: meta.userId || null,
      });
      await refreshKnowledgeBaseStats(targetKbId);
      const job = await enqueueBackgroundJob({
        tenantId,
        type: "kb_index",
        targetId: String(targetKbId),
        createdBy: meta.userId || null,
        runImmediately: true,
        payload: {
          kbId: String(targetKbId),
          documentId: String(doc._id),
          filePath: safePath,
          originalname: cfg.filename || title,
          mimetype: cfg.mimetype || "",
          rawText,
        },
      });
      if (job?.status === "failed") {
        throw new Error(job.error || "Document indexing failed");
      }
      return {
        kbId: String(targetKbId),
        documentId: String(doc._id),
        chunkCount: job?.result?.chunkCount || 0,
        text: `Indexed "${title}" (${job?.result?.chunkCount || 0} chunks)`,
        output: job?.result || {},
      };
    }

    case "web_crawler": {
      const tenantId = String(meta.tenantId || "default");
      const url = String(cfg.url || "").trim();
      if (!/^https?:\/\//i.test(url)) {
        throw new Error("web_crawler requires a valid http:// or https:// URL");
      }
      const targetKbId = cfg.kbId || context.kb?.id;
      const maxPages = Math.min(5, Math.max(1, Number(cfg.maxPages || 1)));

      if (targetKbId) {
        const job = await enqueueBackgroundJob({
          tenantId,
          type: "web_crawl",
          targetId: String(targetKbId),
          createdBy: meta.userId || null,
          runImmediately: true,
          payload: { kbId: String(targetKbId), url, maxPages },
        });
        if (job?.status === "failed") {
          throw new Error(job.error || "Web crawl failed");
        }
        return {
          kbId: String(targetKbId),
          url,
          pagesCrawled: job?.result?.pagesCrawled || 0,
          text: `Crawled ${job?.result?.pagesCrawled || 0} page(s) from ${url}`,
          output: job?.result || {},
        };
      }

      const { crawlWebPage } = await import("./docExtractor.js");
      const pages = await crawlWebPage(url, { maxPages });
      const combined = pages.map((p) => `# ${p.title}\n${p.text}`).join("\n\n");
      return {
        url,
        pagesCrawled: pages.length,
        pages,
        text: combined,
        output: combined,
      };
    }

    case "import_faqs": {
      const tenantId = String(meta.tenantId || "default");
      const targetKbId = cfg.kbId || context.kb?.id;
      if (!targetKbId) {
        throw new Error("import_faqs requires a selected or created knowledge base");
      }
      const faqs = cfg.faqs;
      if (!faqs || (Array.isArray(faqs) && faqs.length === 0)) {
        throw new Error("import_faqs requires FAQ pairs or text");
      }
      const title = String(cfg.title || "Workflow FAQs").trim();
      const doc = await KnowledgeDocument.create({
        tenantId,
        kbId: targetKbId,
        title,
        sourceType: "faq",
        status: "queued",
        createdBy: meta.userId || null,
      });
      await refreshKnowledgeBaseStats(targetKbId);
      const job = await enqueueBackgroundJob({
        tenantId,
        type: "faq_import",
        targetId: String(targetKbId),
        createdBy: meta.userId || null,
        runImmediately: true,
        payload: { kbId: String(targetKbId), documentId: String(doc._id), faqs },
      });
      if (job?.status === "failed") {
        throw new Error(job.error || "FAQ import failed");
      }
      return {
        kbId: String(targetKbId),
        documentId: String(doc._id),
        chunkCount: job?.result?.chunkCount || 0,
        text: `Imported FAQs into KB (${job?.result?.chunkCount || 0} chunks)`,
        output: job?.result || {},
      };
    }

    case "agent": {
      const tenantId = String(meta.tenantId || "default");
      const query = String(cfg.prompt || context.prev?.text || context.trigger?.text || "").trim();
      const kbId = cfg.kbId || context.kb?.id;
      let kbContext = "";
      let retrieved = [];
      if (kbId && query) {
        retrieved = await searchKnowledgeBases({
          tenantId,
          kbIds: [kbId],
          query,
          topK: Number(cfg.topK || 6),
          minScore: Number(cfg.minScore ?? 0.25),
        });
        if (retrieved.length > 0) {
          kbContext = retrieved.map((r, i) => `[${i + 1}] ${r.content}`).join("\n\n");
        }
      }

      const { llm, provider, modelName } = await resolveModel({
        tenantId,
        providerKey: cfg.providerKey,
        modelName: cfg.model,
        fallbackAgent: cfg.model || "chat",
      });
      const systemPrompt = String(
        cfg.systemPrompt ||
          "You are a helpful AI Studio workflow agent. Use retrieved knowledge base context when provided."
      );
      const userContent = kbContext
        ? `Knowledge Base Context:\n${kbContext}\n\nTask:\n${query}`
        : query || "Summarize previous step output.";
      const llmStart = Date.now();
      const response = await llm.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(userContent),
      ]);
      const tokens = extractTokenUsage(response);
      const pricing = estimateCostFromProvider(provider, modelName, tokens);
      await recordUsage({
        tenantId,
        userId: meta.userId,
        targetType: "workflow",
        targetId: meta.workflowId || "",
        targetName: node.title || cfg.agentName || "Workflow Agent",
        providerKey: provider?.key || cfg.providerKey || "default",
        model: modelName || cfg.model || "default",
        ...tokens,
        ...pricing,
        durationMs: Date.now() - llmStart,
        status: "success",
      });
      const text =
        typeof response?.content === "string"
          ? response.content
          : JSON.stringify(response?.content || "");
      return {
        text,
        output: text,
        retrievedCount: retrieved.length,
        kbId: kbId || null,
      };
    }

    case "notify": {
      const message = String(cfg.message || context.prev?.text || "Workflow completed.");
      const channel = String(cfg.channel || "in_app");
      let webhookStatus = null;
      if (cfg.webhookUrl && /^https?:\/\//i.test(String(cfg.webhookUrl))) {
        const res = await axios.post(
          String(cfg.webhookUrl),
          { message, channel, workflowId: meta.workflowId, timestamp: new Date().toISOString() },
          { timeout: 8000 }
        );
        webhookStatus = res.status;
      }
      return {
        channel,
        message,
        delivered: true,
        webhookStatus,
        text: message,
        output: { channel, message, delivered: true, webhookStatus },
      };
    }

    default:
      throw new Error(`Unsupported node type: ${node.type}`);
  }
}

export async function runWorkflow({
  nodes = [],
  edges = [],
  triggerInput = "",
  tenantId = "default",
  userId = null,
  workflowId = "",
  workflowName = "Workflow",
}) {
  const startedAt = Date.now();
  const orderedNodes = orderNodesDag(nodes, edges);
  const context = {
    input: triggerInput,
    trigger: { text: typeof triggerInput === "string" ? triggerInput : JSON.stringify(triggerInput) },
    prev: null,
  };

  const steps = [];
  let finalOutput = null;
  let failed = false;

  for (const node of orderedNodes) {
    const nodeStart = Date.now();
    const resolvedConfig = resolveDeep(node.config || {}, context);
    try {
      const output = await executeNode(node, context, triggerInput, {
        tenantId,
        userId,
        workflowId,
        workflowName,
      });
      context[node.id] = output;
      if (node.type === "trigger") {
        context.trigger = output;
      }
      context.prev = output;
      finalOutput = output;

      steps.push({
        nodeId: node.id,
        title: node.title,
        type: node.type,
        status: "passed",
        durationMs: Date.now() - nodeStart,
        input: resolvedConfig,
        output,
      });
    } catch (error) {
      failed = true;
      steps.push({
        nodeId: node.id,
        title: node.title,
        type: node.type,
        status: "failed",
        durationMs: Date.now() - nodeStart,
        input: resolvedConfig,
        error: error?.response?.data?.message || error?.message || String(error),
      });
      break;
    }
  }

  return {
    status: failed ? "failed" : "passed",
    durationMs: Date.now() - startedAt,
    executedAt: new Date().toISOString(),
    steps,
    finalOutput,
  };
}
