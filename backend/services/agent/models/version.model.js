import mongoose from "mongoose";

const versionSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    entityType: { type: String, enum: ["chatbot", "agent"], required: true },
    entityId: { type: String, required: true, index: true },
    entityName: { type: String, required: true, trim: true },
    versionNumber: { type: Number, required: true },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    note: { type: String, default: "" },
    isLatest: { type: Boolean, default: true },
    isServed: { type: Boolean, default: true },
    publishedAt: { type: Date, default: Date.now },
    publishedBy: { type: String, default: null },
  },
  { timestamps: true }
);

versionSchema.index({ tenantId: 1, entityType: 1, entityId: 1, versionNumber: -1 });

const Version = mongoose.model("Version", versionSchema);
export default Version;
