import mongoose from "mongoose";

const registeredModelSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["chat", "embedding"], default: "chat" },
    contextWindow: { type: Number, default: 32768 },
    inputCostPer1k: { type: Number, default: 0 },
    outputCostPer1k: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const providerSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    name: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true, lowercase: true },
    protocol: {
      type: String,
      enum: ["ollama", "openai", "groq", "google", "openrouter"],
      required: true,
    },
    baseUrl: { type: String, default: "", trim: true },
    apiKeyEncrypted: { type: String, default: "" },
    isDefault: { type: Boolean, default: false },
    models: { type: [registeredModelSchema], default: [] },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

providerSchema.index({ tenantId: 1, key: 1 }, { unique: true });

export function computeProviderStatus(provider) {
  const hasKey = Boolean(provider.apiKeyEncrypted);
  const hasModels = Array.isArray(provider.models) && provider.models.some((m) => m.enabled !== false);
  // Ollama local can run without an API key if baseUrl is configured, though UI may mark key missing unless provided
  if (provider.protocol === "ollama") {
    return provider.baseUrl && hasModels ? (hasKey ? "usable" : "incomplete") : "incomplete";
  }
  return hasKey && hasModels ? "usable" : "incomplete";
}

const Provider = mongoose.model("Provider", providerSchema);
export default Provider;
