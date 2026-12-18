import mongoose from "mongoose";

const backgroundJobSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, default: "default", index: true },
    type: {
      type: String,
      enum: ["kb_index", "web_crawl", "faq_import"],
      required: true,
    },
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"],
      default: "queued",
      index: true,
    },
    targetId: { type: String, default: "" },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    result: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: "" },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

backgroundJobSchema.index({ tenantId: 1, status: 1 });

const BackgroundJob = mongoose.model("BackgroundJob", backgroundJobSchema);
export default BackgroundJob;
