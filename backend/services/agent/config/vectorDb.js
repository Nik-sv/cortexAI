import { QdrantVectorStore } from "@langchain/qdrant";
import { Document } from "@langchain/core/documents";
import dotenv from "dotenv";
import { getDefaultEmbeddings } from "./embeddings.js";
import { instantiateEmbeddingFromProvider } from "./llmModels.js";
import Provider from "../models/provider.model.js";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";
import KnowledgeBase from "../models/knowledgeBase.model.js";

dotenv.config();

const isPlaceholder = (val) => !val || /^add\b/i.test(String(val).trim());

export const vectorStore = async (docs, collectionName) => {
  return await QdrantVectorStore.fromDocuments(docs, getDefaultEmbeddings(), {
    url: process.env.QDRANT_URL,
    collectionName,
  });
};

export async function resolveKbEmbeddings({
  tenantId = "default",
  providerKey,
  modelName,
} = {}) {
  if (providerKey) {
    const provider = await Provider.findOne({
      tenantId,
      key: String(providerKey).toLowerCase(),
    }).lean();
    if (provider) {
      try {
        return instantiateEmbeddingFromProvider(provider, modelName);
      } catch {
        // fall through
      }
    }
  }

  if (!isPlaceholder(process.env.GOOGLE_API_KEY)) {
    return getDefaultEmbeddings();
  }

  return null;
}

export function cosineSimilarity(a = [], b = []) {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export function lexicalSimilarity(query = "", content = "") {
  const tokenize = (str) =>
    String(str)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 1);

  const qTokens = [...new Set(tokenize(query))];
  if (qTokens.length === 0) return 0;
  const cSet = new Set(tokenize(content));
  let hits = 0;
  for (const tok of qTokens) {
    if (cSet.has(tok)) hits += 1;
  }
  return hits / qTokens.length;
}

export async function upsertKbChunks({ tenantId, kb, documentId, chunks = [], source = "" }) {
  if (!chunks.length) return { chunkCount: 0, usedQdrant: false };

  let embedder = null;
  let vectors = [];
  try {
    embedder = await resolveKbEmbeddings({
      tenantId,
      providerKey: kb.embeddingProviderKey,
      modelName: kb.embeddingModel,
    });
    if (embedder) {
      vectors = await embedder.embedDocuments(chunks);
    }
  } catch (err) {
    console.warn("Embedding fallback to lexical chunks:", err?.message || err);
    vectors = [];
  }

  const chunkDocs = chunks.map((content, idx) => ({
    tenantId: String(tenantId || "default"),
    kbId: kb._id,
    documentId,
    chunkIndex: idx,
    content,
    embedding: Array.isArray(vectors[idx]) ? vectors[idx] : [],
    metadata: { source, kbName: kb.name },
  }));

  await KnowledgeChunk.insertMany(chunkDocs);

  let usedQdrant = false;
  if (embedder && vectors.length === chunks.length && !isPlaceholder(process.env.QDRANT_URL)) {
    try {
      const lcDocs = chunks.map(
        (pageContent, idx) =>
          new Document({
            pageContent,
            metadata: {
              kbId: String(kb._id),
              documentId: String(documentId),
              tenantId: String(tenantId || "default"),
              chunkIndex: idx,
              source,
            },
          })
      );
      await QdrantVectorStore.fromDocuments(lcDocs, embedder, {
        url: process.env.QDRANT_URL,
        collectionName: kb.qdrantCollection,
      });
      usedQdrant = true;
    } catch (err) {
      console.warn("Qdrant upsert skipped, using Mongo chunk store:", err?.message || err);
    }
  }

  return { chunkCount: chunkDocs.length, usedQdrant };
}

export async function searchKnowledgeBases({
  tenantId = "default",
  kbIds = [],
  query,
  topK,
  minScore,
}) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery || !Array.isArray(kbIds) || kbIds.length === 0) {
    return [];
  }

  const kbs = await KnowledgeBase.find({
    _id: { $in: kbIds },
    tenantId: String(tenantId),
  }).lean();

  if (kbs.length === 0) return [];

  const limit = Number(topK || kbs[0]?.topK || 6);
  const threshold = Number(minScore ?? kbs[0]?.minScore ?? 0.25);
  const scoredResults = [];

  for (const kb of kbs) {
    let matchedInQdrant = false;
    const embedder = await resolveKbEmbeddings({
      tenantId,
      providerKey: kb.embeddingProviderKey,
      modelName: kb.embeddingModel,
    });

    if (embedder && !isPlaceholder(process.env.QDRANT_URL)) {
      try {
        const store = await QdrantVectorStore.fromExistingCollection(embedder, {
          url: process.env.QDRANT_URL,
          collectionName: kb.qdrantCollection,
        });
        const hits = await store.similaritySearchWithScore(cleanQuery, limit);
        for (const [doc, score] of hits) {
          if (score >= threshold) {
            scoredResults.push({
              kbId: String(kb._id),
              kbName: kb.name,
              content: doc.pageContent,
              score: Number(score.toFixed(4)),
              metadata: doc.metadata || {},
            });
          }
        }
        matchedInQdrant = true;
      } catch {
        matchedInQdrant = false;
      }
    }

    if (!matchedInQdrant) {
      const dbChunks = await KnowledgeChunk.find({ kbId: kb._id }).lean();
      let queryVector = null;
      if (embedder && dbChunks.some((c) => Array.isArray(c.embedding) && c.embedding.length > 0)) {
        try {
          queryVector = await embedder.embedQuery(cleanQuery);
        } catch {
          queryVector = null;
        }
      }

      for (const chunk of dbChunks) {
        const score =
          queryVector && Array.isArray(chunk.embedding) && chunk.embedding.length === queryVector.length
            ? cosineSimilarity(queryVector, chunk.embedding)
            : lexicalSimilarity(cleanQuery, chunk.content);

        if (score >= threshold) {
          scoredResults.push({
            kbId: String(kb._id),
            kbName: kb.name,
            content: chunk.content,
            score: Number(score.toFixed(4)),
            metadata: chunk.metadata || {},
          });
        }
      }
    }
  }

  return scoredResults.sort((a, b) => b.score - a.score).slice(0, limit);
}
