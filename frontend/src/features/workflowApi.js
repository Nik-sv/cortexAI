import api from "../../utils/axios";

export async function fetchWorkflows() {
  const { data } = await api.get("/api/agent/workflows");
  return data;
}

export async function createWorkflowApi(payload) {
  const { data } = await api.post("/api/agent/workflows", payload);
  return data;
}

export async function updateWorkflowApi(id, payload) {
  const { data } = await api.put(`/api/agent/workflows/${id}`, payload);
  return data;
}

export async function deleteWorkflowApi(id) {
  const { data } = await api.delete(`/api/agent/workflows/${id}`);
  return data;
}

export async function runInlineWorkflowApi(payload) {
  const { data } = await api.post("/api/agent/workflows/run-inline", payload);
  return data;
}

export async function uploadWorkflowFileApi(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/api/agent/workflows/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
