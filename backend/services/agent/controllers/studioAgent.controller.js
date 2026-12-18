import StudioAgent from "../models/studioAgent.model.js";
import Template from "../models/template.model.js";
import Version from "../models/version.model.js";
import { executeStudioEntity, publishEntityVersion } from "../utils/studioRuntime.js";

function serializeAgent(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    knowledgeCount: Array.isArray(obj.kbIds) ? obj.kbIds.length : 0,
    toolCount: Array.isArray(obj.toolKeys) ? obj.toolKeys.length : 0,
    versionLabel: obj.currentVersionNumber > 0 ? `v${obj.currentVersionNumber}` : "draft",
  };
}

export const listStudioAgents = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const list = await StudioAgent.find({ tenantId }).sort({ createdAt: -1 }).lean();
    return res.status(200).json(list.map(serializeAgent));
  } catch (error) {
    return res.status(500).json({ message: `list agents error: ${error.message}` });
  }
};

export const createStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const {
      name,
      description,
      purpose,
      templateKey,
      providerKey,
      model,
      systemPrompt,
      kbIds,
      toolKeys,
    } = req.body || {};

    let template = null;
    if (templateKey) {
      template = await Template.findOne({ tenantId, key: String(templateKey).toLowerCase() }).lean();
    }

    const finalName = String(name || template?.name || "").trim();
    if (!finalName) {
      return res.status(400).json({ message: "Agent name is required" });
    }

    const created = await StudioAgent.create({
      tenantId,
      name: finalName,
      description: String(description ?? template?.subtitle ?? "").trim(),
      purpose: String(purpose ?? template?.purpose ?? "").trim(),
      templateKey: template?.key || String(templateKey || ""),
      providerKey: String(providerKey ?? template?.providerKey ?? "").trim().toLowerCase(),
      model: String(model ?? template?.model ?? "").trim(),
      systemPrompt: systemPrompt || template?.systemPrompt,
      kbIds: Array.isArray(kbIds) ? kbIds : [],
      toolKeys: Array.isArray(toolKeys) ? toolKeys : template?.toolKeys || [],
      createdBy: userId,
    });

    return res.status(201).json(serializeAgent(created));
  } catch (error) {
    return res.status(500).json({ message: `create agent error: ${error.message}` });
  }
};

export const getStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const agent = await StudioAgent.findOne({ _id: req.params.id, tenantId }).lean();
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    return res.status(200).json(serializeAgent(agent));
  } catch (error) {
    return res.status(500).json({ message: `get agent error: ${error.message}` });
  }
};

export const updateStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const agent = await StudioAgent.findOne({ _id: req.params.id, tenantId });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    for (const f of ["name", "description", "purpose", "providerKey", "model", "systemPrompt", "kbIds", "toolKeys", "status"]) {
      if (req.body?.[f] !== undefined) {
        agent[f] = req.body[f];
      }
    }
    await agent.save();
    return res.status(200).json(serializeAgent(agent));
  } catch (error) {
    return res.status(500).json({ message: `update agent error: ${error.message}` });
  }
};

export const archiveStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const agent = await StudioAgent.findOneAndUpdate(
      { _id: req.params.id, tenantId },
      { status: "archived" },
      { new: true }
    );
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    return res.status(200).json(serializeAgent(agent));
  } catch (error) {
    return res.status(500).json({ message: `archive agent error: ${error.message}` });
  }
};

export const deleteStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const deleted = await StudioAgent.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!deleted) {
      return res.status(404).json({ message: "Agent not found" });
    }
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete agent error: ${error.message}` });
  }
};

export const publishStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const agent = await StudioAgent.findOne({ _id: req.params.id, tenantId });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const version = await publishEntityVersion({
      tenantId,
      entityType: "agent",
      entity: agent,
      note: req.body?.note || "",
      userId,
    });

    return res.status(201).json({
      agent: serializeAgent(agent),
      version,
    });
  } catch (error) {
    return res.status(500).json({ message: `publish agent error: ${error.message}` });
  }
};

export const testStudioAgent = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const agent = await StudioAgent.findOne({ _id: req.params.id, tenantId }).lean();
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    let config = agent;
    let versionNumber = agent.currentVersionNumber || 0;
    if (req.body?.useServedVersion && agent.activeVersionId) {
      const ver = await Version.findOne({ _id: agent.activeVersionId, tenantId, isServed: true }).lean();
      if (ver?.snapshot) {
        config = ver.snapshot;
        versionNumber = ver.versionNumber;
      }
    }

    const result = await executeStudioEntity({
      tenantId,
      userId,
      entityType: "agent",
      entityId: String(agent._id),
      entityName: agent.name,
      config,
      prompt: req.body?.prompt || req.body?.message,
      history: req.body?.history || [],
    });

    return res.status(200).json({
      agentId: String(agent._id),
      version: versionNumber > 0 ? `v${versionNumber}` : "draft",
      ...result,
    });
  } catch (error) {
    return res.status(500).json({ message: `test agent error: ${error.message}` });
  }
};
