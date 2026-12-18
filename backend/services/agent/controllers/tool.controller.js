import Tool from "../models/tool.model.js";

export async function ensureSeedTools(tenantId = "default") {
  const count = await Tool.countDocuments({ tenantId: String(tenantId) });
  if (count > 0) return;

  await Tool.insertMany(
    [
      {
        tenantId: String(tenantId),
        key: "kb_retrieval",
        name: "Knowledge Base Retrieval",
        description: "Retrieves top relevant document chunks from attached knowledge bases.",
        type: "kb_retrieval",
        enabled: true,
      },
      {
        tenantId: String(tenantId),
        key: "web_search",
        name: "Tavily Web Search",
        description: "Queries live web results via Tavily when internet lookup is required.",
        type: "web_search",
        enabled: true,
      },
      {
        tenantId: String(tenantId),
        key: "http_fetch",
        name: "HTTP Endpoint Fetch",
        description: "Calls a configured external REST endpoint to enrich agent context.",
        type: "http_request",
        config: { method: "GET", url: "" },
        enabled: true,
      },
    ],
    { ordered: false }
  ).catch(() => {});
}

export const listTools = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    await ensureSeedTools(tenantId);
    const list = await Tool.find({ tenantId }).sort({ createdAt: 1 }).lean();
    return res.status(200).json(list);
  } catch (error) {
    return res.status(500).json({ message: `list tools error: ${error.message}` });
  }
};

export const createTool = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const { key, name, description, type, config, enabled } = req.body || {};

    if (!key || !name || !type) {
      return res.status(400).json({ message: "key, name, and type are required" });
    }

    const normalizedKey = String(key).trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    const tool = await Tool.create({
      tenantId,
      key: normalizedKey,
      name: String(name).trim(),
      description: String(description || "").trim(),
      type,
      config: config && typeof config === "object" ? config : {},
      enabled: enabled !== false,
      createdBy: userId,
    });
    return res.status(201).json(tool);
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Tool key already exists" });
    }
    return res.status(500).json({ message: `create tool error: ${error.message}` });
  }
};

export const updateTool = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const tool = await Tool.findOne({ _id: req.params.id, tenantId });
    if (!tool) {
      return res.status(404).json({ message: "Tool not found" });
    }
    for (const f of ["name", "description", "type", "config", "enabled"]) {
      if (req.body?.[f] !== undefined) {
        tool[f] = req.body[f];
      }
    }
    await tool.save();
    return res.status(200).json(tool);
  } catch (error) {
    return res.status(500).json({ message: `update tool error: ${error.message}` });
  }
};

export const deleteTool = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const deleted = await Tool.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!deleted) {
      return res.status(404).json({ message: "Tool not found" });
    }
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete tool error: ${error.message}` });
  }
};
