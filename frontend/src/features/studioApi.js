import api from "../../utils/axios";

// Dashboard & Analytics
export const fetchStudioDashboard = async () => {
  const { data } = await api.get("/api/studio/dashboard");
  return data;
};

export const fetchStudioAnalytics = async () => {
  const { data } = await api.get("/api/studio/analytics");
  return data;
};

export const fetchUsageLogs = async (limit = 50) => {
  const { data } = await api.get(`/api/studio/usage-logs?limit=${limit}`);
  return data;
};

// Tenant & Allowed Domains
export const fetchCurrentTenant = async () => {
  const { data } = await api.get("/api/studio/tenant/current");
  return data;
};

export const updateTenantNameApi = async (name) => {
  const { data } = await api.patch("/api/studio/tenant/current", { name });
  return data;
};

export const addAllowedDomainApi = async (payload) => {
  const { data } = await api.post("/api/studio/tenant/domains", payload);
  return data;
};

export const updateAllowedDomainApi = async (domainId, payload) => {
  const { data } = await api.patch(`/api/studio/tenant/domains/${domainId}`, payload);
  return data;
};

export const deleteAllowedDomainApi = async (domainId) => {
  const { data } = await api.delete(`/api/studio/tenant/domains/${domainId}`);
  return data;
};

// Accounts
export const fetchAccounts = async () => {
  const { data } = await api.get("/api/studio/accounts");
  return data;
};

export const updateAccountRoleApi = async (id, payload) => {
  const { data } = await api.patch(`/api/studio/accounts/${id}/role`, payload);
  return data;
};

// Providers
export const fetchProviders = async () => {
  const { data } = await api.get("/api/studio/providers");
  return data;
};

export const createProviderApi = async (payload) => {
  const { data } = await api.post("/api/studio/providers", payload);
  return data;
};

export const updateProviderApi = async (id, payload) => {
  const { data } = await api.put(`/api/studio/providers/${id}`, payload);
  return data;
};

export const deleteProviderApi = async (id) => {
  const { data } = await api.delete(`/api/studio/providers/${id}`);
  return data;
};

export const testProviderApi = async (id) => {
  const { data } = await api.post(`/api/studio/providers/${id}/test`);
  return data;
};

// Knowledge Bases & Jobs
export const fetchKnowledgeBases = async () => {
  const { data } = await api.get("/api/studio/knowledge-bases");
  return data;
};

export const fetchKnowledgeBaseDetails = async (id) => {
  const { data } = await api.get(`/api/studio/knowledge-bases/${id}`);
  return data;
};

export const createKnowledgeBaseApi = async (payload) => {
  const { data } = await api.post("/api/studio/knowledge-bases", payload);
  return data;
};

export const updateKnowledgeBaseApi = async (id, payload) => {
  const { data } = await api.put(`/api/studio/knowledge-bases/${id}`, payload);
  return data;
};

export const deleteKnowledgeBaseApi = async (id) => {
  const { data } = await api.delete(`/api/studio/knowledge-bases/${id}`);
  return data;
};

export const uploadKbDocumentApi = async (kbId, { file, text, title, sync = true }) => {
  const formData = new FormData();
  if (file) formData.append("file", file);
  if (text) formData.append("text", text);
  if (title) formData.append("title", title);
  formData.append("sync", String(sync));
  const { data } = await api.post(`/api/studio/knowledge-bases/${kbId}/documents`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const crawlKbUrlApi = async (kbId, payload) => {
  const { data } = await api.post(`/api/studio/knowledge-bases/${kbId}/crawl`, payload);
  return data;
};

export const importKbFaqsApi = async (kbId, payload) => {
  const { data } = await api.post(`/api/studio/knowledge-bases/${kbId}/faqs`, payload);
  return data;
};

export const deleteKbDocumentApi = async (kbId, docId) => {
  const { data } = await api.delete(`/api/studio/knowledge-bases/${kbId}/documents/${docId}`);
  return data;
};

export const queryKnowledgeBaseApi = async (kbId, query) => {
  const { data } = await api.post(`/api/studio/knowledge-bases/${kbId}/query`, { query });
  return data;
};

export const fetchBackgroundJobs = async () => {
  const { data } = await api.get("/api/studio/jobs");
  return data;
};

// Templates
export const fetchTemplates = async () => {
  const { data } = await api.get("/api/studio/templates");
  return data;
};

export const createTemplateApi = async (payload) => {
  const { data } = await api.post("/api/studio/templates", payload);
  return data;
};

export const updateTemplateApi = async (id, payload) => {
  const { data } = await api.put(`/api/studio/templates/${id}`, payload);
  return data;
};

export const deleteTemplateApi = async (id) => {
  const { data } = await api.delete(`/api/studio/templates/${id}`);
  return data;
};

// Tools
export const fetchTools = async () => {
  const { data } = await api.get("/api/studio/tools");
  return data;
};

export const createToolApi = async (payload) => {
  const { data } = await api.post("/api/studio/tools", payload);
  return data;
};

export const updateToolApi = async (id, payload) => {
  const { data } = await api.put(`/api/studio/tools/${id}`, payload);
  return data;
};

export const deleteToolApi = async (id) => {
  const { data } = await api.delete(`/api/studio/tools/${id}`);
  return data;
};

// Chatbots
export const fetchChatbots = async () => {
  const { data } = await api.get("/api/studio/chatbots");
  return data;
};

export const createChatbotApi = async (payload) => {
  const { data } = await api.post("/api/studio/chatbots", payload);
  return data;
};

export const updateChatbotApi = async (id, payload) => {
  const { data } = await api.put(`/api/studio/chatbots/${id}`, payload);
  return data;
};

export const archiveChatbotApi = async (id) => {
  const { data } = await api.post(`/api/studio/chatbots/${id}/archive`);
  return data;
};

export const deleteChatbotApi = async (id) => {
  const { data } = await api.delete(`/api/studio/chatbots/${id}`);
  return data;
};

export const publishChatbotApi = async (id, note = "") => {
  const { data } = await api.post(`/api/studio/chatbots/${id}/publish`, { note });
  return data;
};

export const testChatbotApi = async (id, payload) => {
  const { data } = await api.post(`/api/studio/chatbots/${id}/test`, payload);
  return data;
};

// Agents
export const fetchStudioAgents = async () => {
  const { data } = await api.get("/api/studio/agents");
  return data;
};

export const createStudioAgentApi = async (payload) => {
  const { data } = await api.post("/api/studio/agents", payload);
  return data;
};

export const updateStudioAgentApi = async (id, payload) => {
  const { data } = await api.put(`/api/studio/agents/${id}`, payload);
  return data;
};

export const archiveStudioAgentApi = async (id) => {
  const { data } = await api.post(`/api/studio/agents/${id}/archive`);
  return data;
};

export const deleteStudioAgentApi = async (id) => {
  const { data } = await api.delete(`/api/studio/agents/${id}`);
  return data;
};

export const publishStudioAgentApi = async (id, note = "") => {
  const { data } = await api.post(`/api/studio/agents/${id}/publish`, { note });
  return data;
};

export const testStudioAgentApi = async (id, payload) => {
  const { data } = await api.post(`/api/studio/agents/${id}/test`, payload);
  return data;
};

// Versions
export const fetchVersions = async (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  const { data } = await api.get(`/api/studio/versions${qs ? `?${qs}` : ""}`);
  return data;
};

export const updateVersionNoteApi = async (id, note) => {
  const { data } = await api.patch(`/api/studio/versions/${id}/note`, { note });
  return data;
};

export const deactivateVersionApi = async (id) => {
  const { data } = await api.post(`/api/studio/versions/${id}/deactivate`);
  return data;
};

export const activateVersionApi = async (id) => {
  const { data } = await api.post(`/api/studio/versions/${id}/activate`);
  return data;
};

export const runVersionApi = async (id, payload) => {
  const { data } = await api.post(`/api/studio/versions/${id}/run`, payload);
  return data;
};
