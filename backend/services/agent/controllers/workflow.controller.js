import Workflow from "../models/workflow.model.js";
import { runWorkflow } from "../utils/workflowRunner.js";

export const listWorkflows = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const workflows = await Workflow.find({ userId }).sort({ updatedAt: -1 });
    return res.status(200).json(workflows);
  } catch (error) {
    return res.status(500).json({ message: `list workflows error: ${error.message}` });
  }
};

export const createWorkflow = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { name, description, nodes, edges } = req.body;
    const workflow = await Workflow.create({
      userId,
      name: (name || "Untitled Workflow").trim(),
      description: description || "",
      nodes: Array.isArray(nodes) ? nodes : [],
      edges: Array.isArray(edges) ? edges : [],
    });
    return res.status(201).json(workflow);
  } catch (error) {
    return res.status(500).json({ message: `create workflow error: ${error.message}` });
  }
};

export const updateWorkflow = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const { name, description, nodes, edges } = req.body;
    const workflow = await Workflow.findOneAndUpdate(
      { _id: req.params.id, userId },
      {
        ...(name !== undefined ? { name: String(name).trim() || "Untitled Workflow" } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(Array.isArray(nodes) ? { nodes } : {}),
        ...(Array.isArray(edges) ? { edges } : {}),
      },
      { new: true }
    );
    if (!workflow) {
      return res.status(404).json({ message: "Workflow not found" });
    }
    return res.status(200).json(workflow);
  } catch (error) {
    return res.status(500).json({ message: `update workflow error: ${error.message}` });
  }
};

export const deleteWorkflow = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const deleted = await Workflow.findOneAndDelete({ _id: req.params.id, userId });
    if (!deleted) {
      return res.status(404).json({ message: "Workflow not found" });
    }
    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    return res.status(500).json({ message: `delete workflow error: ${error.message}` });
  }
};

export const executeSavedWorkflow = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const tenantId = req.headers["x-tenant-id"] || "default";
    const workflow = await Workflow.findOne({ _id: req.params.id, userId });
    if (!workflow) {
      return res.status(404).json({ message: "Workflow not found" });
    }
    const triggerInput = req.body?.triggerInput ?? req.body?.input ?? "";
    const result = await runWorkflow({
      nodes: workflow.nodes,
      edges: workflow.edges,
      triggerInput,
      tenantId,
      userId,
      workflowId: String(workflow._id),
      workflowName: workflow.name,
    });
    workflow.lastRun = result;
    await workflow.save();
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ message: `run workflow error: ${error.message}` });
  }
};

export const executeInlineWorkflow = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    const tenantId = req.headers["x-tenant-id"] || "default";
    const { workflowId, nodes, edges, triggerInput } = req.body;
    if (!Array.isArray(nodes) || nodes.length === 0) {
      return res.status(400).json({ message: "Workflow must have at least one node." });
    }

    const result = await runWorkflow({
      nodes,
      edges: Array.isArray(edges) ? edges : [],
      triggerInput: triggerInput ?? "",
      tenantId,
      userId,
      workflowId: workflowId ? String(workflowId) : "inline",
      workflowName: "Inline Workflow",
    });

    if (workflowId) {
      await Workflow.findOneAndUpdate(
        { _id: workflowId, userId },
        { lastRun: result }
      );
    }

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ message: `run inline workflow error: ${error.message}` });
  }
};

export const uploadWorkflowFile = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    return res.status(201).json({
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      filePath: file.path,
    });
  } catch (error) {
    return res.status(500).json({ message: `upload workflow file error: ${error.message}` });
  }
};
