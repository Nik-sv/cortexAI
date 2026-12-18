import express from "express";
import { agent } from "../controllers/agent.controller.js";
import {
  createWorkflow,
  deleteWorkflow,
  executeInlineWorkflow,
  executeSavedWorkflow,
  listWorkflows,
  updateWorkflow,
  uploadWorkflowFile,
} from "../controllers/workflow.controller.js";
import {
  createProvider,
  deleteProvider,
  listProviders,
  testProvider,
  updateProvider,
} from "../controllers/provider.controller.js";
import {
  getStudioAnalytics,
  getStudioDashboard,
  listUsageLogs,
} from "../controllers/studio.controller.js";
import {
  crawlKbUrl,
  createKnowledgeBase,
  deleteKbDocument,
  deleteKnowledgeBase,
  getKnowledgeBase,
  importKbFaqs,
  listBackgroundJobs,
  listKnowledgeBases,
  queryKnowledgeBase,
  updateKnowledgeBase,
  uploadKbDocument,
} from "../controllers/knowledgeBase.controller.js";
import {
  createTemplate,
  deleteTemplate,
  listTemplates,
  updateTemplate,
} from "../controllers/template.controller.js";
import {
  createTool,
  deleteTool,
  listTools,
  updateTool,
} from "../controllers/tool.controller.js";
import {
  archiveChatbot,
  createChatbot,
  deleteChatbot,
  getChatbot,
  listChatbots,
  publishChatbot,
  testChatbot,
  updateChatbot,
} from "../controllers/chatbot.controller.js";
import {
  archiveStudioAgent,
  createStudioAgent,
  deleteStudioAgent,
  getStudioAgent,
  listStudioAgents,
  publishStudioAgent,
  testStudioAgent,
  updateStudioAgent,
} from "../controllers/studioAgent.controller.js";
import {
  activateVersion,
  deactivateVersion,
  getVersionDetails,
  listVersions,
  runVersion,
  updateVersionNote,
} from "../controllers/version.controller.js";
import multer, { kbUpload } from "../config/multer.js";

const router = express.Router();

router.post("/chat", multer.single("file"), agent);
router.get("/workflows", listWorkflows);
router.post("/workflows", createWorkflow);
router.post("/workflows/run-inline", executeInlineWorkflow);
router.post("/workflows/upload", kbUpload.single("file"), uploadWorkflowFile);
router.put("/workflows/:id", updateWorkflow);
router.delete("/workflows/:id", deleteWorkflow);
router.post("/workflows/:id/run", executeSavedWorkflow);

router.get("/studio/providers", listProviders);
router.post("/studio/providers", createProvider);
router.put("/studio/providers/:id", updateProvider);
router.delete("/studio/providers/:id", deleteProvider);
router.post("/studio/providers/:id/test", testProvider);
router.get("/studio/dashboard", getStudioDashboard);
router.get("/studio/analytics", getStudioAnalytics);
router.get("/studio/usage-logs", listUsageLogs);

router.get("/studio/knowledge-bases", listKnowledgeBases);
router.post("/studio/knowledge-bases", createKnowledgeBase);
router.get("/studio/knowledge-bases/:id", getKnowledgeBase);
router.put("/studio/knowledge-bases/:id", updateKnowledgeBase);
router.delete("/studio/knowledge-bases/:id", deleteKnowledgeBase);
router.post("/studio/knowledge-bases/:id/documents", kbUpload.single("file"), uploadKbDocument);
router.delete("/studio/knowledge-bases/:id/documents/:docId", deleteKbDocument);
router.post("/studio/knowledge-bases/:id/crawl", crawlKbUrl);
router.post("/studio/knowledge-bases/:id/faqs", importKbFaqs);
router.post("/studio/knowledge-bases/:id/query", queryKnowledgeBase);
router.get("/studio/jobs", listBackgroundJobs);

router.get("/studio/templates", listTemplates);
router.post("/studio/templates", createTemplate);
router.put("/studio/templates/:id", updateTemplate);
router.delete("/studio/templates/:id", deleteTemplate);

router.get("/studio/tools", listTools);
router.post("/studio/tools", createTool);
router.put("/studio/tools/:id", updateTool);
router.delete("/studio/tools/:id", deleteTool);

router.get("/studio/chatbots", listChatbots);
router.post("/studio/chatbots", createChatbot);
router.get("/studio/chatbots/:id", getChatbot);
router.put("/studio/chatbots/:id", updateChatbot);
router.post("/studio/chatbots/:id/archive", archiveChatbot);
router.delete("/studio/chatbots/:id", deleteChatbot);
router.post("/studio/chatbots/:id/publish", publishChatbot);
router.post("/studio/chatbots/:id/test", testChatbot);

router.get("/studio/agents", listStudioAgents);
router.post("/studio/agents", createStudioAgent);
router.get("/studio/agents/:id", getStudioAgent);
router.put("/studio/agents/:id", updateStudioAgent);
router.post("/studio/agents/:id/archive", archiveStudioAgent);
router.delete("/studio/agents/:id", deleteStudioAgent);
router.post("/studio/agents/:id/publish", publishStudioAgent);
router.post("/studio/agents/:id/test", testStudioAgent);

router.get("/studio/versions", listVersions);
router.get("/studio/versions/:id", getVersionDetails);
router.patch("/studio/versions/:id/note", updateVersionNote);
router.post("/studio/versions/:id/deactivate", deactivateVersion);
router.post("/studio/versions/:id/activate", activateVersion);
router.post("/studio/versions/:id/run", runVersion);

export default router;
