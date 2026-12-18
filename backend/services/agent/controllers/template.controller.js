import Template from "../models/template.model.js";

export async function ensureSeedTemplates(tenantId = "default") {
  const count = await Template.countDocuments({ tenantId: String(tenantId) });
  if (count > 0) return;

  await Template.insertMany(
    [
      {
        tenantId: String(tenantId),
        key: "customer-support",
        name: "Customer Support Agent",
        subtitle: "Support from KB",
        purpose: "Answers from KB",
        targetType: "both",
        active: true,
        order: 1,
        systemPrompt:
          "You are a helpful Customer Support Assistant. Answer product and policy questions strictly from the attached knowledge bases. If the answer is missing, say so clearly.",
        toolKeys: ["kb_retrieval"],
      },
      {
        tenantId: String(tenantId),
        key: "research-assistant",
        name: "Research Assistant",
        subtitle: "Research helper",
        purpose: "Research summaries",
        targetType: "both",
        active: true,
        order: 2,
        systemPrompt:
          "You are a concise Research Assistant. Synthesize retrieved documents and live search findings into structured executive summaries.",
        toolKeys: ["web_search", "kb_retrieval"],
      },
    ],
    { ordered: false }
  ).catch(() => {});
}

export const listTemplates = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    await ensureSeedTemplates(tenantId);
    const list = await Template.find({ tenantId }).sort({ order: 1, createdAt: 1 }).lean();
    return res.status(200).json(list);
  } catch (error) {
    return res.status(500).json({ message: `list templates error: ${error.message}` });
  }
};

export const createTemplate = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const { key, name, subtitle, purpose, targetType, active, order, providerKey, model, systemPrompt, toolKeys } =
      req.body || {};

    if (!key || !name) {
      return res.status(400).json({ message: "key and name are required" });
    }

    const normalizedKey = String(key).trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    const created = await Template.create({
      tenantId,
      key: normalizedKey,
      name: String(name).trim(),
      subtitle: String(subtitle || "").trim(),
      purpose: String(purpose || "").trim(),
      targetType: targetType || "both",
      active: active !== false,
      order: Number(order || 1),
      providerKey: String(providerKey || "").trim().toLowerCase(),
      model: String(model || "").trim(),
      systemPrompt: systemPrompt || undefined,
      toolKeys: Array.isArray(toolKeys) ? toolKeys : [],
      createdBy: userId,
    });

    return res.status(201).json(created);
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Template key already exists" });
    }
    return res.status(500).json({ message: `create template error: ${error.message}` });
  }
};

export const updateTemplate = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const tpl = await Template.findOne({ _id: req.params.id, tenantId });
    if (!tpl) {
      return res.status(404).json({ message: "Template not found" });
    }

    const fields = ["name", "subtitle", "purpose", "targetType", "active", "order", "providerKey", "model", "systemPrompt", "toolKeys"];
    for (const f of fields) {
      if (req.body?.[f] !== undefined) {
        tpl[f] = req.body[f];
      }
    }
    await tpl.save();
    return res.status(200).json(tpl);
  } catch (error) {
    return res.status(500).json({ message: `update template error: ${error.message}` });
  }
};

export const deleteTemplate = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const deleted = await Template.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!deleted) {
      return res.status(404).json({ message: "Template not found" });
    }
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete template error: ${error.message}` });
  }
};
