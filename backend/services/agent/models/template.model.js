import mongoose from "mongoose";

const templateSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    key: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "", trim: true },
    purpose: { type: String, default: "", trim: true },
    targetType: { type: String, enum: ["chatbot", "agent", "both"], default: "both" },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 1 },
    providerKey: { type: String, default: "", trim: true },
    model: { type: String, default: "", trim: true },
    systemPrompt: {
      type: String,
      default: "You are a helpful AI assistant. Answer accurately using the provided context.",
    },
    toolKeys: { type: [String], default: [] },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

templateSchema.index({ tenantId: 1, key: 1 }, { unique: true });

const Template = mongoose.model("Template", templateSchema);
export default Template;
