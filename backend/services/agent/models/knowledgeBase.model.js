import mongoose from "mongoose";

const knowledgeBaseSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    visibility: { type: String, enum: ["internal", "public"], default: "internal" },
    embeddingProviderKey: { type: String, default: "ollama", trim: true },
    embeddingModel: { type: String, default: "nomic-embed-text", trim: true },
    topK: { type: Number, default: 6, min: 1, max: 50 },
    minScore: { type: Number, default: 0.25, min: 0, max: 1 },
    docCount: { type: Number, default: 0 },
    indexedDocCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    state: {
      type: String,
      enum: ["empty", "indexing", "answering", "error"],
      default: "empty",
    },
    qdrantCollection: { type: String, required: true, unique: true },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

knowledgeBaseSchema.index({ tenantId: 1, name: 1 });

export function makeCollectionName(tenantId, name) {
  const safeSlug = String(name || "kb")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24) || "kb";
  const tenantPart = String(tenantId || "default")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(-8) || "default";
  const rand = Math.random().toString(36).slice(2, 8);
  return `kb-${tenantPart}-${safeSlug}-${rand}`;
}

const KnowledgeBase = mongoose.model("KnowledgeBase", knowledgeBaseSchema);
export default KnowledgeBase;
