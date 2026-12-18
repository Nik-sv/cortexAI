import mongoose from "mongoose";

const studioAgentSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    purpose: { type: String, default: "", trim: true },
    templateKey: { type: String, default: "" },
    providerKey: { type: String, default: "", trim: true },
    model: { type: String, default: "", trim: true },
    systemPrompt: {
      type: String,
      default: "You are an autonomous AI Studio agent. Complete tasks accurately using tools and knowledge.",
    },
    kbIds: { type: [String], default: [] },
    toolKeys: { type: [String], default: [] },
    currentVersionNumber: { type: Number, default: 0 },
    activeVersionId: { type: String, default: "" },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

studioAgentSchema.index({ tenantId: 1, createdAt: -1 });

const StudioAgent = mongoose.model("StudioAgent", studioAgentSchema);
export default StudioAgent;
