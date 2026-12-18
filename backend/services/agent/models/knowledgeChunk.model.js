import mongoose from "mongoose";

const knowledgeChunkSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    kbId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeBase", required: true, index: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeDocument", required: true, index: true },
    chunkIndex: { type: Number, default: 0 },
    content: { type: String, required: true },
    embedding: { type: [Number], default: [] },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

knowledgeChunkSchema.index({ kbId: 1, chunkIndex: 1 });

const KnowledgeChunk = mongoose.model("KnowledgeChunk", knowledgeChunkSchema);
export default KnowledgeChunk;
