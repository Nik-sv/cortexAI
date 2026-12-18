import mongoose from "mongoose";

const knowledgeDocumentSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    kbId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeBase", required: true, index: true },
    title: { type: String, required: true, trim: true },
    filename: { type: String, default: "" },
    sourceType: {
      type: String,
      enum: ["pdf", "txt", "docx", "web", "faq"],
      required: true,
    },
    sourceUrl: { type: String, default: "" },
    charCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["queued", "indexing", "indexed", "failed"],
      default: "queued",
    },
    error: { type: String, default: "" },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

const KnowledgeDocument = mongoose.model("KnowledgeDocument", knowledgeDocumentSchema);
export default KnowledgeDocument;
