import path from "node:path";
import KnowledgeBase, { makeCollectionName } from "../models/knowledgeBase.model.js";
import KnowledgeDocument from "../models/knowledgeDocument.model.js";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";
import BackgroundJob from "../models/backgroundJob.model.js";
import { searchKnowledgeBases } from "../config/vectorDb.js";
import { enqueueBackgroundJob, refreshKnowledgeBaseStats } from "../utils/jobQueue.js";

function inferDocType(filename = "", mimetype = "") {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".pdf" || mimetype === "application/pdf") return "pdf";
  if (
    ext === ".docx" ||
    mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  return "txt";
}

export async function ensureSeedKnowledgeBases(tenantId = "default") {
  const count = await KnowledgeBase.countDocuments({ tenantId: String(tenantId) });
  if (count > 0) return;

  await KnowledgeBase.create({
    tenantId: String(tenantId),
    name: "General Knowledge Base",
    description: "General company info",
    visibility: "internal",
    embeddingProviderKey: "ollama",
    embeddingModel: "nomic-embed-text",
    topK: 6,
    minScore: 0.25,
    state: "empty",
    qdrantCollection: makeCollectionName(tenantId, "general-knowledge-base"),
  });
}

export const listKnowledgeBases = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    await ensureSeedKnowledgeBases(tenantId);
    const list = await KnowledgeBase.find({ tenantId }).sort({ createdAt: -1 }).lean();
    return res.status(200).json(list);
  } catch (error) {
    return res.status(500).json({ message: `list knowledge bases error: ${error.message}` });
  }
};

export const createKnowledgeBase = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const {
      name,
      description,
      visibility,
      embeddingProviderKey,
      embeddingModel,
      topK,
      minScore,
    } = req.body || {};

    const trimmedName = String(name || "").trim();
    if (!trimmedName) {
      return res.status(400).json({ message: "Knowledge base name is required" });
    }

    const kb = await KnowledgeBase.create({
      tenantId,
      name: trimmedName,
      description: String(description || "").trim(),
      visibility: visibility === "public" ? "public" : "internal",
      embeddingProviderKey: String(embeddingProviderKey || "ollama").trim().toLowerCase(),
      embeddingModel: String(embeddingModel || "nomic-embed-text").trim(),
      topK: Number(topK || 6),
      minScore: Number(minScore ?? 0.25),
      qdrantCollection: makeCollectionName(tenantId, trimmedName),
      createdBy: userId,
    });

    return res.status(201).json(kb);
  } catch (error) {
    return res.status(500).json({ message: `create knowledge base error: ${error.message}` });
  }
};

export const getKnowledgeBase = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const kb = await KnowledgeBase.findOne({ _id: req.params.id, tenantId }).lean();
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }
    const documents = await KnowledgeDocument.find({ kbId: kb._id, tenantId })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ ...kb, documents });
  } catch (error) {
    return res.status(500).json({ message: `get knowledge base error: ${error.message}` });
  }
};

export const updateKnowledgeBase = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const kb = await KnowledgeBase.findOne({ _id: req.params.id, tenantId });
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }

    const { name, description, visibility, embeddingProviderKey, embeddingModel, topK, minScore } =
      req.body || {};

    if (name !== undefined && String(name).trim()) kb.name = String(name).trim();
    if (description !== undefined) kb.description = String(description).trim();
    if (visibility === "internal" || visibility === "public") kb.visibility = visibility;
    if (embeddingProviderKey !== undefined) {
      kb.embeddingProviderKey = String(embeddingProviderKey).trim().toLowerCase();
    }
    if (embeddingModel !== undefined) kb.embeddingModel = String(embeddingModel).trim();
    if (topK !== undefined) kb.topK = Math.min(50, Math.max(1, Number(topK)));
    if (minScore !== undefined) kb.minScore = Math.min(1, Math.max(0, Number(minScore)));

    await kb.save();
    return res.status(200).json(kb);
  } catch (error) {
    return res.status(500).json({ message: `update knowledge base error: ${error.message}` });
  }
};

export const deleteKnowledgeBase = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const kb = await KnowledgeBase.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }
    await Promise.all([
      KnowledgeDocument.deleteMany({ kbId: kb._id }),
      KnowledgeChunk.deleteMany({ kbId: kb._id }),
    ]);
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete knowledge base error: ${error.message}` });
  }
};

export const uploadKbDocument = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const kb = await KnowledgeBase.findOne({ _id: req.params.id, tenantId });
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }

    const file = req.file;
    const rawText = req.body?.text;
    const title = String(req.body?.title || file?.originalname || "Untitled Document").trim();

    if (!file && !rawText) {
      return res.status(400).json({ message: "Provide a file (PDF, TXT, DOCX) or text content" });
    }

    const sourceType = file ? inferDocType(file.originalname, file.mimetype) : "txt";
    const doc = await KnowledgeDocument.create({
      tenantId,
      kbId: kb._id,
      title,
      filename: file?.originalname || "",
      sourceType,
      status: "queued",
      createdBy: userId,
    });

    await refreshKnowledgeBaseStats(kb._id);
    const runImmediately = req.body?.sync === true || req.body?.sync === "true";

    const job = await enqueueBackgroundJob({
      tenantId,
      type: "kb_index",
      targetId: String(kb._id),
      createdBy: userId,
      runImmediately,
      payload: {
        kbId: String(kb._id),
        documentId: String(doc._id),
        filePath: file?.path,
        originalname: file?.originalname,
        mimetype: file?.mimetype,
        rawText: rawText || "",
      },
    });

    const updatedDoc = await KnowledgeDocument.findById(doc._id).lean();
    return res.status(runImmediately ? 201 : 202).json({
      document: updatedDoc,
      jobId: String(job._id),
      jobStatus: job.status,
    });
  } catch (error) {
    return res.status(500).json({ message: `upload kb document error: ${error.message}` });
  }
};

export const crawlKbUrl = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const kb = await KnowledgeBase.findOne({ _id: req.params.id, tenantId });
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }

    const url = String(req.body?.url || "").trim();
    const maxPages = Math.min(5, Math.max(1, Number(req.body?.maxPages || 1)));
    if (!/^https?:\/\//i.test(url)) {
      return res.status(400).json({ message: "Valid http:// or https:// URL is required" });
    }

    const runImmediately = req.body?.sync === true || req.body?.sync === "true";
    const job = await enqueueBackgroundJob({
      tenantId,
      type: "web_crawl",
      targetId: String(kb._id),
      createdBy: userId,
      runImmediately,
      payload: {
        kbId: String(kb._id),
        url,
        maxPages,
      },
    });

    return res.status(runImmediately ? 201 : 202).json({
      jobId: String(job._id),
      jobStatus: job.status,
      result: job.result || null,
    });
  } catch (error) {
    return res.status(500).json({ message: `crawl kb url error: ${error.message}` });
  }
};

export const importKbFaqs = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const kb = await KnowledgeBase.findOne({ _id: req.params.id, tenantId });
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }

    const faqs = req.body?.faqs;
    const title = String(req.body?.title || "Imported FAQs").trim();
    if (!faqs || (Array.isArray(faqs) && faqs.length === 0)) {
      return res.status(400).json({ message: "faqs array or text is required" });
    }

    const doc = await KnowledgeDocument.create({
      tenantId,
      kbId: kb._id,
      title,
      sourceType: "faq",
      status: "queued",
      createdBy: userId,
    });

    await refreshKnowledgeBaseStats(kb._id);
    const runImmediately = req.body?.sync === true || req.body?.sync === "true";

    const job = await enqueueBackgroundJob({
      tenantId,
      type: "faq_import",
      targetId: String(kb._id),
      createdBy: userId,
      runImmediately,
      payload: {
        kbId: String(kb._id),
        documentId: String(doc._id),
        faqs,
      },
    });

    const updatedDoc = await KnowledgeDocument.findById(doc._id).lean();
    return res.status(runImmediately ? 201 : 202).json({
      document: updatedDoc,
      jobId: String(job._id),
      jobStatus: job.status,
    });
  } catch (error) {
    return res.status(500).json({ message: `import kb faqs error: ${error.message}` });
  }
};

export const deleteKbDocument = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const { id, docId } = req.params;
    const deleted = await KnowledgeDocument.findOneAndDelete({
      _id: docId,
      kbId: id,
      tenantId,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Knowledge document not found" });
    }
    await KnowledgeChunk.deleteMany({ documentId: deleted._id });
    await refreshKnowledgeBaseStats(id);
    return res.status(200).json({ deleted: true, id: docId });
  } catch (error) {
    return res.status(500).json({ message: `delete kb document error: ${error.message}` });
  }
};

export const queryKnowledgeBase = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const kb = await KnowledgeBase.findOne({ _id: req.params.id, tenantId }).lean();
    if (!kb) {
      return res.status(404).json({ message: "Knowledge base not found" });
    }
    const query = String(req.body?.query || "").trim();
    if (!query) {
      return res.status(400).json({ message: "query is required" });
    }
    const results = await searchKnowledgeBases({
      tenantId,
      kbIds: [kb._id],
      query,
      topK: req.body?.topK || kb.topK,
      minScore: req.body?.minScore ?? kb.minScore,
    });
    return res.status(200).json({ kbId: String(kb._id), query, matches: results });
  } catch (error) {
    return res.status(500).json({ message: `query knowledge base error: ${error.message}` });
  }
};

export const listBackgroundJobs = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit || 30)));
    const jobs = await BackgroundJob.find({ tenantId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return res.status(200).json(jobs);
  } catch (error) {
    return res.status(500).json({ message: `list background jobs error: ${error.message}` });
  }
};
