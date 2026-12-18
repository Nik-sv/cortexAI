import mongoose from "mongoose";

const usageLogSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    userId: { type: String, default: null, index: true },
    targetType: {
      type: String,
      enum: ["chat", "agent", "chatbot", "workflow", "knowledge"],
      default: "agent",
    },
    targetId: { type: String, default: "" },
    targetName: { type: String, default: "" },
    providerKey: { type: String, default: "" },
    model: { type: String, default: "" },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    estimatedCost: { type: Number, default: 0 },
    hasPricing: { type: Boolean, default: false },
    durationMs: { type: Number, default: 0 },
    status: { type: String, enum: ["success", "failed"], default: "success" },
    error: { type: String, default: "" },
  },
  { timestamps: true }
);

usageLogSchema.index({ tenantId: 1, createdAt: -1 });

const UsageLog = mongoose.model("UsageLog", usageLogSchema);
export default UsageLog;
