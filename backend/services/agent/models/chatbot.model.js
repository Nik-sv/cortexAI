import mongoose from "mongoose";

const chatbotSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    audience: { type: String, enum: ["internal", "public"], default: "internal" },
    templateKey: { type: String, default: "" },
    providerKey: { type: String, default: "", trim: true },
    model: { type: String, default: "", trim: true },
    systemPrompt: {
      type: String,
      default:
        "You are a helpful conversational assistant. Answer questions accurately from the attached knowledge bases.",
    },
    kbIds: { type: [String], default: [] },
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

chatbotSchema.index({ tenantId: 1, createdAt: -1 });

const Chatbot = mongoose.model("Chatbot", chatbotSchema);
export default Chatbot;
