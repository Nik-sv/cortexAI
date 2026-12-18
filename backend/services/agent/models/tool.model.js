import mongoose from "mongoose";

const toolSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    key: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    type: {
      type: String,
      enum: ["web_search", "kb_retrieval", "http_request", "custom"],
      required: true,
    },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    enabled: { type: Boolean, default: true },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

toolSchema.index({ tenantId: 1, key: 1 }, { unique: true });

const Tool = mongoose.model("Tool", toolSchema);
export default Tool;
