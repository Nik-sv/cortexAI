import mongoose from "mongoose";

const workflowNodeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "trigger",
        "llm",
        "search",
        "http",
        "condition",
        "output",
        "kb_create",
        "kb_select",
        "upload_doc",
        "web_crawler",
        "import_faqs",
        "agent",
        "notify",
      ],
      required: true,
    },
    title: { type: String, required: true },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const workflowEdgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    source: { type: String, required: true },
    target: { type: String, required: true },
  },
  { _id: false }
);

const workflowSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, default: "Untitled Workflow" },
    description: { type: String, default: "" },
    nodes: { type: [workflowNodeSchema], default: [] },
    edges: { type: [workflowEdgeSchema], default: [] },
    lastRun: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const Workflow = mongoose.model("Workflow", workflowSchema);
export default Workflow;
