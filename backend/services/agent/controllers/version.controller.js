import Version from "../models/version.model.js";
import Chatbot from "../models/chatbot.model.js";
import StudioAgent from "../models/studioAgent.model.js";
import { executeStudioEntity } from "../utils/studioRuntime.js";

export const listVersions = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const filter = { tenantId };
    if (req.query?.entityType) filter.entityType = req.query.entityType;
    if (req.query?.entityId) filter.entityId = String(req.query.entityId);

    const list = await Version.find(filter).sort({ publishedAt: -1, versionNumber: -1 }).lean();
    return res.status(200).json(list);
  } catch (error) {
    return res.status(500).json({ message: `list versions error: ${error.message}` });
  }
};

export const getVersionDetails = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const ver = await Version.findOne({ _id: req.params.id, tenantId }).lean();
    if (!ver) {
      return res.status(404).json({ message: "Version not found" });
    }
    return res.status(200).json(ver);
  } catch (error) {
    return res.status(500).json({ message: `get version error: ${error.message}` });
  }
};

export const updateVersionNote = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const ver = await Version.findOneAndUpdate(
      { _id: req.params.id, tenantId },
      { note: String(req.body?.note || "").trim() },
      { new: true }
    );
    if (!ver) {
      return res.status(404).json({ message: "Version not found" });
    }
    return res.status(200).json(ver);
  } catch (error) {
    return res.status(500).json({ message: `update version note error: ${error.message}` });
  }
};

export const deactivateVersion = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const ver = await Version.findOne({ _id: req.params.id, tenantId });
    if (!ver) {
      return res.status(404).json({ message: "Version not found" });
    }
    ver.isServed = false;
    await ver.save();

    if (ver.entityType === "chatbot") {
      await Chatbot.findOneAndUpdate(
        { _id: ver.entityId, tenantId, activeVersionId: String(ver._id) },
        { activeVersionId: "", status: "draft" }
      );
    } else if (ver.entityType === "agent") {
      await StudioAgent.findOneAndUpdate(
        { _id: ver.entityId, tenantId, activeVersionId: String(ver._id) },
        { activeVersionId: "", status: "draft" }
      );
    }

    return res.status(200).json(ver);
  } catch (error) {
    return res.status(500).json({ message: `deactivate version error: ${error.message}` });
  }
};

export const activateVersion = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const ver = await Version.findOne({ _id: req.params.id, tenantId });
    if (!ver) {
      return res.status(404).json({ message: "Version not found" });
    }

    await Version.updateMany(
      { tenantId, entityType: ver.entityType, entityId: ver.entityId },
      { isServed: false }
    );
    ver.isServed = true;
    await ver.save();

    if (ver.entityType === "chatbot") {
      await Chatbot.findOneAndUpdate(
        { _id: ver.entityId, tenantId },
        { activeVersionId: String(ver._id), status: "published" }
      );
    } else if (ver.entityType === "agent") {
      await StudioAgent.findOneAndUpdate(
        { _id: ver.entityId, tenantId },
        { activeVersionId: String(ver._id), status: "published" }
      );
    }

    return res.status(200).json(ver);
  } catch (error) {
    return res.status(500).json({ message: `activate version error: ${error.message}` });
  }
};

export const runVersion = async (req, res) => {
  try {
    const tenantId = String(req.headers["x-tenant-id"] || "default");
    const userId = req.headers["x-user-id"] || null;
    const ver = await Version.findOne({ _id: req.params.id, tenantId }).lean();
    if (!ver) {
      return res.status(404).json({ message: "Version not found" });
    }
    if (!ver.isServed) {
      return res.status(400).json({ message: "This version is deactivated" });
    }

    const result = await executeStudioEntity({
      tenantId,
      userId,
      entityType: ver.entityType,
      entityId: ver.entityId,
      entityName: ver.entityName,
      config: ver.snapshot || {},
      prompt: req.body?.prompt || req.body?.message,
      history: req.body?.history || [],
    });

    return res.status(200).json({
      versionId: String(ver._id),
      version: `v${ver.versionNumber}`,
      ...result,
    });
  } catch (error) {
    return res.status(500).json({ message: `run version error: ${error.message}` });
  }
};
