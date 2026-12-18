import Chatbot from "../models/chatbot.model.js";
import Template from "../models/template.model.js";
import Version from "../models/version.model.js";
import { executeStudioEntity, publishEntityVersion } from "../utils/studioRuntime.js";

function serializeChatbot(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    knowledgeCount: Array.isArray(obj.kbIds) ? obj.kbIds.length : 0,
    versionLabel: obj.currentVersionNumber > 0 ? `v${obj.currentVersionNumber}` : "draft",
  };
}

export const listChatbots = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const count = await Chatbot.countDocuments({ tenantId });
    if (count === 0) {
      await Chatbot.create({
        tenantId,
        name: "Support Assistant",
        description: "Answers product questions from the handbook.",
        audience: "internal",
        status: "draft",
      });
    }
    const list = await Chatbot.find({ tenantId }).sort({ createdAt: -1 }).lean();
    return res.status(200).json(list.map(serializeChatbot));
  } catch (error) {
    return res.status(500).json({ message: `list chatbots error: ${error.message}` });
  }
};

export const createChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const { name, description, audience, templateKey, providerKey, model, systemPrompt, kbIds } =
      req.body || {};

    let template = null;
    if (templateKey) {
      template = await Template.findOne({ tenantId, key: String(templateKey).toLowerCase() }).lean();
    }

    const finalName = String(name || template?.name || "").trim();
    if (!finalName) {
      return res.status(400).json({ message: "Chatbot name is required" });
    }

    const bot = await Chatbot.create({
      tenantId,
      name: finalName,
      description: String(description ?? template?.subtitle ?? "").trim(),
      audience: audience === "public" ? "public" : "internal",
      templateKey: template?.key || String(templateKey || ""),
      providerKey: String(providerKey ?? template?.providerKey ?? "").trim().toLowerCase(),
      model: String(model ?? template?.model ?? "").trim(),
      systemPrompt: systemPrompt || template?.systemPrompt,
      kbIds: Array.isArray(kbIds) ? kbIds : [],
      createdBy: userId,
    });

    return res.status(201).json(serializeChatbot(bot));
  } catch (error) {
    return res.status(500).json({ message: `create chatbot error: ${error.message}` });
  }
};

export const getChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const bot = await Chatbot.findOne({ _id: req.params.id, tenantId }).lean();
    if (!bot) {
      return res.status(404).json({ message: "Chatbot not found" });
    }
    return res.status(200).json(serializeChatbot(bot));
  } catch (error) {
    return res.status(500).json({ message: `get chatbot error: ${error.message}` });
  }
};

export const updateChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const bot = await Chatbot.findOne({ _id: req.params.id, tenantId });
    if (!bot) {
      return res.status(404).json({ message: "Chatbot not found" });
    }

    for (const f of ["name", "description", "audience", "providerKey", "model", "systemPrompt", "kbIds", "status"]) {
      if (req.body?.[f] !== undefined) {
        bot[f] = req.body[f];
      }
    }
    await bot.save();
    return res.status(200).json(serializeChatbot(bot));
  } catch (error) {
    return res.status(500).json({ message: `update chatbot error: ${error.message}` });
  }
};

export const archiveChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const bot = await Chatbot.findOneAndUpdate(
      { _id: req.params.id, tenantId },
      { status: "archived" },
      { new: true }
    );
    if (!bot) {
      return res.status(404).json({ message: "Chatbot not found" });
    }
    return res.status(200).json(serializeChatbot(bot));
  } catch (error) {
    return res.status(500).json({ message: `archive chatbot error: ${error.message}` });
  }
};

export const deleteChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const deleted = await Chatbot.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!deleted) {
      return res.status(404).json({ message: "Chatbot not found" });
    }
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete chatbot error: ${error.message}` });
  }
};

export const publishChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const bot = await Chatbot.findOne({ _id: req.params.id, tenantId });
    if (!bot) {
      return res.status(404).json({ message: "Chatbot not found" });
    }

    const version = await publishEntityVersion({
      tenantId,
      entityType: "chatbot",
      entity: bot,
      note: req.body?.note || "",
      userId,
    });

    return res.status(201).json({
      chatbot: serializeChatbot(bot),
      version,
    });
  } catch (error) {
    return res.status(500).json({ message: `publish chatbot error: ${error.message}` });
  }
};

export const testChatbot = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const bot = await Chatbot.findOne({ _id: req.params.id, tenantId }).lean();
    if (!bot) {
      return res.status(404).json({ message: "Chatbot not found" });
    }

    let config = bot;
    let versionNumber = bot.currentVersionNumber || 0;
    if (req.body?.useServedVersion && bot.activeVersionId) {
      const ver = await Version.findOne({ _id: bot.activeVersionId, tenantId, isServed: true }).lean();
      if (ver?.snapshot) {
        config = ver.snapshot;
        versionNumber = ver.versionNumber;
      }
    }

    const result = await executeStudioEntity({
      tenantId,
      userId,
      entityType: "chatbot",
      entityId: String(bot._id),
      entityName: bot.name,
      config,
      prompt: req.body?.prompt || req.body?.message,
      history: req.body?.history || [],
    });

    return res.status(200).json({
      chatbotId: String(bot._id),
      version: versionNumber > 0 ? `v${versionNumber}` : "draft",
      ...result,
    });
  } catch (error) {
    return res.status(500).json({ message: `test chatbot error: ${error.message}` });
  }
};
