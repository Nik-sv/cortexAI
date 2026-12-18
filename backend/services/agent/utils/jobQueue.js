import fs from "node:fs/promises";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import BackgroundJob from "../models/backgroundJob.model.js";
import KnowledgeBase from "../models/knowledgeBase.model.js";
import KnowledgeDocument from "../models/knowledgeDocument.model.js";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";
import { upsertKbChunks } from "../config/vectorDb.js";
import { crawlWebPage, extractTextFromFile, formatFaqsAsText } from "./docExtractor.js";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

export async function refreshKnowledgeBaseStats(kbId) {
  const kb = await KnowledgeBase.findById(kbId);
  if (!kb) return null;

  const [docCount, indexedDocCount, indexingCount, chunkCount] = await Promise.all([
    KnowledgeDocument.countDocuments({ kbId }),
    KnowledgeDocument.countDocuments({ kbId, status: "indexed" }),
    KnowledgeDocument.countDocuments({ kbId, status: { $in: ["queued", "indexing"] } }),
    KnowledgeChunk.countDocuments({ kbId }),
  ]);

  kb.docCount = docCount;
  kb.indexedDocCount = indexedDocCount;
  kb.chunkCount = chunkCount;
  kb.state =
    indexingCount > 0
      ? "indexing"
      : indexedDocCount > 0 && chunkCount > 0
      ? "answering"
      : "empty";

  await kb.save();
  return kb;
}

async function indexTextIntoDocument({ tenantId, kb, doc, rawText, source }) {
  doc.status = "indexing";
  await doc.save();
  await refreshKnowledgeBaseStats(kb._id);

  const text = String(rawText || "").trim();
  if (!text) {
    throw new Error("No extractable text found in source");
  }

  const splitDocs = await splitter.createDocuments([text]);
  const chunks = splitDocs.map((d) => d.pageContent).filter(Boolean);

  await KnowledgeChunk.deleteMany({ documentId: doc._id });
  const { chunkCount, usedQdrant } = await upsertKbChunks({
    tenantId,
    kb,
    documentId: doc._id,
    chunks,
    source,
  });

  doc.charCount = text.length;
  doc.chunkCount = chunkCount;
  doc.status = "indexed";
  doc.error = "";
  await doc.save();
  await refreshKnowledgeBaseStats(kb._id);

  return { documentId: String(doc._id), chunkCount, charCount: text.length, usedQdrant };
}

export async function processBackgroundJob(jobId) {
  const job = await BackgroundJob.findById(jobId);
  if (!job) return null;

  job.status = "running";
  job.startedAt = new Date();
  await job.save();

  const { kbId, documentId, filePath, originalname, mimetype, rawText, url, maxPages, faqs } =
    job.payload || {};

  try {
    const kb = await KnowledgeBase.findById(kbId);
    if (!kb) throw new Error("Knowledge base not found");

    let result = null;

    if (job.type === "kb_index") {
      const doc = await KnowledgeDocument.findById(documentId);
      if (!doc) throw new Error("Knowledge document not found");
      try {
        const text =
          rawText ||
          (await extractTextFromFile({
            filePath,
            originalname: originalname || doc.filename,
            mimetype,
          }));
        result = await indexTextIntoDocument({
          tenantId: job.tenantId,
          kb,
          doc,
          rawText: text,
          source: originalname || doc.title,
        });
      } finally {
        if (filePath) {
          await fs.unlink(filePath).catch(() => {});
        }
      }
    } else if (job.type === "web_crawl") {
      const pages = await crawlWebPage(url, { maxPages });
      const createdDocs = [];
      for (const page of pages) {
        const doc = await KnowledgeDocument.create({
          tenantId: job.tenantId,
          kbId: kb._id,
          title: page.title || page.url,
          sourceType: "web",
          sourceUrl: page.url,
          status: "queued",
          createdBy: job.createdBy,
        });
        const indexed = await indexTextIntoDocument({
          tenantId: job.tenantId,
          kb,
          doc,
          rawText: page.text,
          source: page.url,
        });
        createdDocs.push(indexed);
      }
      result = { pagesCrawled: pages.length, documents: createdDocs };
    } else if (job.type === "faq_import") {
      const doc = await KnowledgeDocument.findById(documentId);
      if (!doc) throw new Error("FAQ document not found");
      const text = formatFaqsAsText(faqs);
      result = await indexTextIntoDocument({
        tenantId: job.tenantId,
        kb,
        doc,
        rawText: text,
        source: doc.title,
      });
    } else {
      throw new Error(`Unsupported job type: ${job.type}`);
    }

    job.status = "completed";
    job.result = result;
    job.finishedAt = new Date();
    await job.save();
    return job;
  } catch (error) {
    if (documentId) {
      await KnowledgeDocument.findByIdAndUpdate(documentId, {
        status: "failed",
        error: error?.message || String(error),
      }).catch(() => {});
      if (kbId) await refreshKnowledgeBaseStats(kbId).catch(() => {});
    }
    job.status = "failed";
    job.error = error?.message || String(error);
    job.finishedAt = new Date();
    await job.save();
    return job;
  }
}

export async function enqueueBackgroundJob({
  tenantId = "default",
  type,
  targetId = "",
  payload = {},
  createdBy = null,
  runImmediately = false,
}) {
  const job = await BackgroundJob.create({
    tenantId: String(tenantId),
    type,
    status: "queued",
    targetId: String(targetId || ""),
    payload,
    createdBy,
  });

  if (runImmediately) {
    return await processBackgroundJob(job._id);
  }

  setImmediate(() => {
    processBackgroundJob(job._id).catch((err) => {
      console.error("Background job execution error:", err?.message || err);
    });
  });

  return job;
}

export async function getBackgroundJobCounts(tenantId = "default") {
  const [queued, running] = await Promise.all([
    BackgroundJob.countDocuments({ tenantId: String(tenantId), status: "queued" }),
    BackgroundJob.countDocuments({ tenantId: String(tenantId), status: "running" }),
  ]);
  return { queued, running };
}
